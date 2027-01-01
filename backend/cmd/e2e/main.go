package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"
)

const (
	testDate         = "2099-12-31"
	rescheduleTarget = "2099-12-30"
)

type apiClient struct {
	baseURL string
	http    *http.Client
}

type taskDTO struct {
	ID          string `json:"id"`
	UserID      string `json:"user_id"`
	Title       string `json:"title"`
	Role        string `json:"role"`
	PlannedDate string `json:"planned_date"`
	Status      string `json:"status"`
}

type focusSessionDTO struct {
	ID            string `json:"id"`
	Status        string `json:"status"`
	ActualSeconds int    `json:"actual_seconds"`
}

type reflectionDTO struct {
	ID             string  `json:"id"`
	WentWell       *string `json:"went_well"`
	FeltHeavy      *string `json:"felt_heavy"`
	AdjustTomorrow *string `json:"adjust_tomorrow"`
}

type suite struct {
	client     *apiClient
	tokenA     string
	tokenB     string
	createdIDs []string
	passed     int
	failed     int
}

func main() {
	baseURL := strings.TrimRight(envOrDefault("E2E_BASE_URL", "http://localhost:8080"), "/")
	client := &apiClient{
		baseURL: baseURL,
		http:    &http.Client{Timeout: 10 * time.Second},
	}

	tokenA := strings.TrimSpace(os.Getenv("E2E_TOKEN_A"))
	if tokenA == "" {
		tokenA = signInWithSupabase(client.http, os.Getenv("E2E_EMAIL_A"), os.Getenv("E2E_PASSWORD_A"))
	}
	if tokenA == "" {
		fmt.Println("ERROR: Isi E2E_TOKEN_A (atau E2E_SUPABASE_URL + E2E_SUPABASE_ANON_KEY + E2E_EMAIL_A + E2E_PASSWORD_A)")
		os.Exit(1)
	}

	tokenB := strings.TrimSpace(os.Getenv("E2E_TOKEN_B"))
	if tokenB == "" && os.Getenv("E2E_EMAIL_B") != "" {
		tokenB = signInWithSupabase(client.http, os.Getenv("E2E_EMAIL_B"), os.Getenv("E2E_PASSWORD_B"))
	}

	s := &suite{
		client: client,
		tokenA: tokenA,
		tokenB: tokenB,
	}
	defer s.cleanup()

	fmt.Printf("=== DAYMARK E2E & Concurrency Verifier ===\nTarget: %s\nTest Date: %s\n\n", baseURL, testDate)

	s.runCheck("1. Health check (/healthz)", s.testHealthz)
	s.runCheck("2. Auth guard menolak request tanpa token (401)", s.testAuthGuard)
	s.runCheck("3. Batas 3 prioritas + concurrent lock (pg_advisory_xact_lock)", s.testConcurrentThreePriorities)
	s.runCheck("4. Aktivitas Pendukung tetap boleh ditambah saat 3/3 penuh", s.testSupportingWhenFull)
	s.runCheck("5. Reschedule mempertahankan ID tanpa duplikat", s.testRescheduleNoDuplicate)
	s.runCheck("6. Siklus fokus Start -> Pause -> Resume -> Finish early (BR-06)", s.testFocusLifecycleAndEarlyExit)
	s.runCheck("7. Refleksi parsial & upsert tanpa duplikat", s.testPartialReflectionUpsert)
	s.runCheck("8. Profil (/me) & Ringkasan 4 Pilar (/summary/weekly)", s.testProfileAndWeeklyBalance)

	if s.tokenB != "" {
		s.runCheck("9. Isolasi data antar user (User A vs User B)", s.testUserIsolation)
	} else {
		fmt.Println("[SKIP] 9. Isolasi data antar user (isi E2E_TOKEN_B atau E2E_EMAIL_B untuk menjalankan)")
	}

	fmt.Printf("\n=== RINGKASAN: %d PASS, %d FAIL ===\n", s.passed, s.failed)
	if s.failed > 0 {
		os.Exit(1)
	}
}

func (s *suite) runCheck(name string, fn func() error) {
	if err := fn(); err != nil {
		s.failed++
		fmt.Printf("[FAIL] %s -> %v\n", name, err)
		return
	}
	s.passed++
	fmt.Printf("[PASS] %s\n", name)
}

func (s *suite) testHealthz() error {
	status, _, err := s.client.do("GET", "/healthz", "", nil)
	if err != nil {
		return err
	}
	if status != http.StatusOK {
		return fmt.Errorf("expected 200, got %d", status)
	}
	return nil
}

func (s *suite) testAuthGuard() error {
	status, _, err := s.client.do("GET", "/api/v1/tasks?date="+testDate, "", nil)
	if err != nil {
		return err
	}
	if status != http.StatusUnauthorized {
		return fmt.Errorf("expected 401 without token, got %d", status)
	}
	return nil
}

func (s *suite) testConcurrentThreePriorities() error {
	// Bersihkan sisa task uji jika sebelumnya terhenti mendadak
	if err := s.deleteTasksOnDate(s.tokenA, testDate); err != nil {
		return err
	}
	if err := s.deleteTasksOnDate(s.tokenA, rescheduleTarget); err != nil {
		return err
	}

	// Isi 2 slot Prioritas Utama terlebih dahulu
	for i := 1; i <= 2; i++ {
		t, status, body, err := s.createTask(s.tokenA, fmt.Sprintf("[E2E] Prioritas %d", i), "Prioritas Utama", testDate)
		if err != nil {
			return err
		}
		if status != http.StatusCreated {
			return fmt.Errorf("slot %d gagal dibuat (%d): %s", i, status, body)
		}
		s.createdIDs = append(s.createdIDs, t.ID)
	}

	// Tembakkan 3 request Prioritas Utama secara bersamaan untuk memperebutkan slot ke-3
	const workers = 3
	var wg sync.WaitGroup
	results := make(chan struct {
		status int
		taskID string
		body   string
		err    error
	}, workers)

	startGate := make(chan struct{})
	for i := 1; i <= workers; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			<-startGate
			t, status, body, err := s.createTask(
				s.tokenA,
				fmt.Sprintf("[E2E] Race Slot %d", idx),
				"Prioritas Utama",
				testDate,
			)
			results <- struct {
				status int
				taskID string
				body   string
				err    error
			}{status: status, taskID: t.ID, body: body, err: err}
		}(i)
	}
	close(startGate)
	wg.Wait()
	close(results)

	createdCount, conflictCount := 0, 0
	for res := range results {
		if res.err != nil {
			return res.err
		}
		switch res.status {
		case http.StatusCreated:
			createdCount++
			if res.taskID != "" {
				s.createdIDs = append(s.createdIDs, res.taskID)
			}
		case http.StatusConflict:
			conflictCount++
		default:
			return fmt.Errorf("status tak terduga saat race test: %d (%s)", res.status, res.body)
		}
	}

	if createdCount != 1 || conflictCount != workers-1 {
		return fmt.Errorf("race lock gagal: created=%d, conflict=%d (seharusnya 1 created & %d conflict)", createdCount, conflictCount, workers-1)
	}
	return nil
}

func (s *suite) testSupportingWhenFull() error {
	t, status, body, err := s.createTask(s.tokenA, "[E2E] Pendukung Bebas Kuota", "Aktivitas Pendukung", testDate)
	if err != nil {
		return err
	}
	if status != http.StatusCreated {
		return fmt.Errorf("expected 201 for Aktivitas Pendukung, got %d: %s", status, body)
	}
	s.createdIDs = append(s.createdIDs, t.ID)
	return nil
}

func (s *suite) testRescheduleNoDuplicate() error {
	if len(s.createdIDs) == 0 {
		return fmt.Errorf("tidak ada task untuk di-reschedule")
	}
	targetID := s.createdIDs[0]

	status, body, err := s.client.do("POST", "/api/v1/tasks/"+targetID+"/reschedule", s.tokenA, map[string]string{
		"planned_date": rescheduleTarget,
	})
	if err != nil {
		return err
	}
	if status != http.StatusOK {
		return fmt.Errorf("reschedule gagal (%d): %s", status, body)
	}

	var resp struct {
		Data taskDTO `json:"data"`
	}
	if err := json.Unmarshal(body, &resp); err != nil {
		return err
	}
	if resp.Data.ID != targetID {
		return fmt.Errorf("ID berubah saat reschedule: before=%s after=%s", targetID, resp.Data.ID)
	}
	if !strings.HasPrefix(resp.Data.PlannedDate, rescheduleTarget) {
		return fmt.Errorf("planned_date belum pindah ke %s (dapat %s)", rescheduleTarget, resp.Data.PlannedDate)
	}

	listStatus, listBody, err := s.client.do("GET", "/api/v1/tasks?date="+rescheduleTarget, s.tokenA, nil)
	if err != nil || listStatus != http.StatusOK {
		return fmt.Errorf("gagal cek daftar tanggal target (%d)", listStatus)
	}
	var listResp struct {
		Data []taskDTO `json:"data"`
	}
	if err := json.Unmarshal(listBody, &listResp); err != nil {
		return err
	}
	matches := 0
	for _, item := range listResp.Data {
		if item.ID == targetID {
			matches++
		}
	}
	if matches != 1 {
		return fmt.Errorf("expected 1 task with ID %s on %s, got %d", targetID, rescheduleTarget, matches)
	}
	return nil
}

func (s *suite) testFocusLifecycleAndEarlyExit() error {
	// Pakai Aktivitas Pendukung terakhir agar slot prioritas tidak terganggu
	taskID := s.createdIDs[len(s.createdIDs)-1]

	// 1. Start
	status, body, err := s.client.do("POST", "/api/v1/focus-sessions", s.tokenA, map[string]string{
		"task_id": taskID,
	})
	if err != nil || status != http.StatusCreated {
		return fmt.Errorf("start focus gagal (%d): %s %v", status, body, err)
	}
	var startResp struct {
		Data focusSessionDTO `json:"data"`
	}
	if err := json.Unmarshal(body, &startResp); err != nil {
		return err
	}
	sessionID := startResp.Data.ID

	time.Sleep(1500 * time.Millisecond)

	// 2. Pause
	status, body, err = s.client.do("POST", "/api/v1/focus-sessions/"+sessionID+"/pause", s.tokenA, nil)
	if err != nil || status != http.StatusOK {
		return fmt.Errorf("pause gagal (%d): %s %v", status, body, err)
	}

	// 3. Resume
	status, body, err = s.client.do("POST", "/api/v1/focus-sessions/"+sessionID+"/resume", s.tokenA, nil)
	if err != nil || status != http.StatusOK {
		return fmt.Errorf("resume gagal (%d): %s %v", status, body, err)
	}

	time.Sleep(1 * time.Second)

	// 4. Finish Early (tidak menyelesaikan task)
	status, body, err = s.client.do("POST", "/api/v1/focus-sessions/"+sessionID+"/finish", s.tokenA, map[string]bool{
		"mark_task_completed": false,
		"finish_early":        true,
	})
	if err != nil || status != http.StatusOK {
		return fmt.Errorf("finish early gagal (%d): %s %v", status, body, err)
	}
	var finishResp struct {
		Data focusSessionDTO `json:"data"`
	}
	if err := json.Unmarshal(body, &finishResp); err != nil {
		return err
	}
	if finishResp.Data.ActualSeconds < 1 {
		return fmt.Errorf("actual_seconds tidak tercatat (%d)", finishResp.Data.ActualSeconds)
	}

	// Verifikasi BR-06: status task tidak otomatis menjadi 'selesai'
	tStatus, tBody, err := s.client.do("GET", "/api/v1/tasks/"+taskID, s.tokenA, nil)
	if err != nil || tStatus != http.StatusOK {
		return fmt.Errorf("gagal membaca task setelah early exit (%d)", tStatus)
	}
	var taskResp struct {
		Data taskDTO `json:"data"`
	}
	if err := json.Unmarshal(tBody, &taskResp); err != nil {
		return err
	}
	if taskResp.Data.Status == "selesai" {
		return fmt.Errorf("BR-06 dilanggar: early exit mengubah task menjadi selesai")
	}
	return nil
}

func (s *suite) testPartialReflectionUpsert() error {
	// Simpan parsial: hanya went_well
	status, body, err := s.client.do("PUT", "/api/v1/reflections/"+testDate, s.tokenA, map[string]string{
		"went_well": "[E2E] Fokus terjaga 1 sesi",
	})
	if err != nil || status != http.StatusOK {
		return fmt.Errorf("simpan refleksi parsial gagal (%d): %s %v", status, body, err)
	}

	// Edit ulang: tambah adjust_tomorrow
	status, body, err = s.client.do("PUT", "/api/v1/reflections/"+testDate, s.tokenA, map[string]string{
		"went_well":       "[E2E] Fokus terjaga 1 sesi",
		"adjust_tomorrow": "[E2E] Tidur lebih awal",
	})
	if err != nil || status != http.StatusOK {
		return fmt.Errorf("edit refleksi gagal (%d): %s %v", status, body, err)
	}

	status, body, err = s.client.do("GET", "/api/v1/reflections/"+testDate, s.tokenA, nil)
	if err != nil || status != http.StatusOK {
		return fmt.Errorf("GET refleksi gagal (%d): %s %v", status, body, err)
	}
	var getResp struct {
		Data reflectionDTO `json:"data"`
	}
	if err := json.Unmarshal(body, &getResp); err != nil {
		return err
	}
	if getResp.Data.AdjustTomorrow == nil || !strings.Contains(*getResp.Data.AdjustTomorrow, "Tidur lebih awal") {
		return fmt.Errorf("hasil GET refleksi tidak sesuai update terbaru")
	}
	return nil
}

func (s *suite) testProfileAndWeeklyBalance() error {
	status, body, err := s.client.do("GET", "/api/v1/me", s.tokenA, nil)
	if err != nil || status != http.StatusOK {
		return fmt.Errorf("GET /me gagal (%d): %s %v", status, body, err)
	}
	status, body, err = s.client.do("GET", "/api/v1/summary/weekly?week_start=2099-12-28", s.tokenA, nil)
	if err != nil || status != http.StatusOK {
		return fmt.Errorf("GET /summary/weekly gagal (%d): %s %v", status, body, err)
	}
	return nil
}

func (s *suite) testUserIsolation() error {
	if len(s.createdIDs) == 0 {
		return fmt.Errorf("tidak ada task User A untuk uji isolasi")
	}
	taskUserA := s.createdIDs[0]

	status, _, err := s.client.do("GET", "/api/v1/tasks/"+taskUserA, s.tokenB, nil)
	if err != nil {
		return err
	}
	if status != http.StatusNotFound && status != http.StatusForbidden {
		return fmt.Errorf("User B bisa membaca task User A! status=%d", status)
	}

	status, _, err = s.client.do("DELETE", "/api/v1/tasks/"+taskUserA, s.tokenB, nil)
	if err != nil {
		return err
	}
	if status != http.StatusNotFound && status != http.StatusForbidden {
		return fmt.Errorf("User B bisa menghapus task User A! status=%d", status)
	}

	status, body, err := s.client.do("GET", "/api/v1/tasks?date="+testDate, s.tokenB, nil)
	if err != nil || status != http.StatusOK {
		return fmt.Errorf("User B gagal list tasks (%d)", status)
	}
	var resp struct {
		Data []taskDTO `json:"data"`
	}
	if err := json.Unmarshal(body, &resp); err == nil {
		for _, t := range resp.Data {
			for _, idA := range s.createdIDs {
				if t.ID == idA {
					return fmt.Errorf("data task User A bocor di list User B (%s)", t.ID)
				}
			}
		}
	}
	return nil
}

func (s *suite) createTask(token, title, role, ymd string) (taskDTO, int, string, error) {
	status, body, err := s.client.do("POST", "/api/v1/tasks", token, map[string]any{
		"title":           title,
		"category":        "Belajar",
		"role":            role,
		"planned_date":    ymd + "T00:00:00Z",
		"planned_minutes": 25,
	})
	if err != nil {
		return taskDTO{}, 0, "", err
	}
	var resp struct {
		Data taskDTO `json:"data"`
	}
	_ = json.Unmarshal(body, &resp)
	return resp.Data, status, string(body), nil
}

func (s *suite) deleteTasksOnDate(token, ymd string) error {
	status, body, err := s.client.do("GET", "/api/v1/tasks?date="+ymd, token, nil)
	if err != nil || status != http.StatusOK {
		return err
	}
	var resp struct {
		Data []taskDTO `json:"data"`
	}
	if err := json.Unmarshal(body, &resp); err != nil {
		return err
	}
	for _, t := range resp.Data {
		_, _, _ = s.client.do("DELETE", "/api/v1/tasks/"+t.ID, token, nil)
	}
	return nil
}

func (s *suite) cleanup() {
	for _, id := range s.createdIDs {
		_, _, _ = s.client.do("DELETE", "/api/v1/tasks/"+id, s.tokenA, nil)
	}
}

func (c *apiClient) do(method, path, token string, payload any) (int, []byte, error) {
	var bodyReader io.Reader
	if payload != nil {
		raw, err := json.Marshal(payload)
		if err != nil {
			return 0, nil, err
		}
		bodyReader = bytes.NewReader(raw)
	}
	req, err := http.NewRequest(method, c.baseURL+path, bodyReader)
	if err != nil {
		return 0, nil, err
	}
	if payload != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	resp, err := c.http.Do(req)
	if err != nil {
		return 0, nil, err
	}
	defer resp.Body.Close()
	data, err := io.ReadAll(resp.Body)
	return resp.StatusCode, data, err
}

func signInWithSupabase(httpClient *http.Client, email, password string) string {
	supaURL := strings.TrimRight(os.Getenv("E2E_SUPABASE_URL"), "/")
	anonKey := strings.TrimSpace(os.Getenv("E2E_SUPABASE_ANON_KEY"))
	if supaURL == "" || anonKey == "" || strings.TrimSpace(email) == "" || password == "" {
		return ""
	}
	raw, _ := json.Marshal(map[string]string{
		"email":    strings.TrimSpace(email),
		"password": password,
	})
	req, err := http.NewRequest("POST", supaURL+"/auth/v1/token?grant_type=password", bytes.NewReader(raw))
	if err != nil {
		return ""
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("apikey", anonKey)
	resp, err := httpClient.Do(req)
	if err != nil {
		return ""
	}
	defer resp.Body.Close()
	var parsed struct {
		AccessToken string `json:"access_token"`
	}
	_ = json.NewDecoder(resp.Body).Decode(&parsed)
	if resp.StatusCode != http.StatusOK {
		return ""
	}
	return parsed.AccessToken
}

func envOrDefault(key, fallback string) string {
	val := strings.TrimSpace(os.Getenv(key))
	if val == "" {
		return fallback
	}
	return val
}
