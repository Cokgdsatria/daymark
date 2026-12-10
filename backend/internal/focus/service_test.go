package focus

import (
	"errors"
	"fmt"
	"testing"
	"time"

	"daymark-backend/internal/task"
)

type mockFocusRepo struct {
	sessions map[string]*FocusSession
	nextID   int
}


func newMockFocusRepo() *mockFocusRepo {
	return &mockFocusRepo{sessions: make(map[string]*FocusSession)}
}

func (m *mockFocusRepo) Create(s *FocusSession) error {
	m.nextID++
	s.ID = fmt.Sprintf("session-%d",m.nextID)
	copyS := *s
	m.sessions[s.ID] = &copyS
	return nil
}

func (m *mockFocusRepo) Update(s *FocusSession) error {
	if _, ok := m.sessions[s.ID]; !ok {
		return errors.New("not found")
	}
	copyS := *s
	m.sessions[s.ID] = &copyS
	return nil
}

func (m *mockFocusRepo) GetSessionByID(id, userID string) (*FocusSession, error) {
	s, ok := m.sessions[id]
	if !ok || s.UserID != userID {
		return nil, errors.New("not found")
	}
	copyS := *s
	return &copyS, nil
}

func (m *mockFocusRepo) GetActiveSession(userID string) (*FocusSession, error) {
	for _, s := range m.sessions {
		if s.UserID == userID && (s.Status == StatusRunning || s.Status == StatusPaused) {
			copyS := *s
			return &copyS, nil
		}
	}
	return nil, errors.New("no active session")
}

func (m *mockFocusRepo) GetSessionByTaskID(taskID, userID string) ([]FocusSession, error) {
	return nil, nil
}

// stubTaskRepo memenuhi interface task.TaskRepository hanya untuk method yang dipakai focus.
type stubTaskRepo struct {
	tasks map[string]*task.Task
}

func (s *stubTaskRepo) Create(t *task.Task) error { return nil }

func (s *stubTaskRepo) GetByDate(u string, d time.Time) ([]task.Task, error) { return nil, nil }

func (s *stubTaskRepo) GetByDateRange(u string, f, t time.Time) ([]task.Task, error) { return nil, nil }

func (s *stubTaskRepo) Delete(id string) error { return nil }

func (s *stubTaskRepo) CountPriorityTasks(u string, d time.Time) (int64, error) { return 0, nil }

func (s *stubTaskRepo) LockUserDate(u string, d time.Time) error { return nil }

func (s *stubTaskRepo) WithTransaction(fn func(txRepo task.TaskRepository) error) error { return fn(s) }

func (s *stubTaskRepo) GetByID(id string) (*task.Task, error) {
	t, ok := s.tasks[id]
	if !ok {
		return nil, errors.New("not found")
	}
	copyT := *t
	return &copyT, nil
}

func (s *stubTaskRepo) Update(t *task.Task) error {
	copyT := *t
	s.tasks[t.ID] = &copyT
	return nil
}

func TestFocusLifecycle_DurationWithPauseAndFinishEarly(t *testing.T) {
	focusRepo := newMockFocusRepo()
	taskRepo := &stubTaskRepo{
		tasks: map[string]*task.Task{
			"task-1": {ID: "task-1", UserID: "user-1", Status: "belum dimulai"},
		},
	}
	svc := NewService(focusRepo, taskRepo)

	//1. Start session
	session, err := svc.StartSession("user-1", "task-1")
	if err != nil {
		t.Fatalf("gagal start sessions: %v", err)
	}
	if taskRepo.tasks["task-1"].Status != "sedang dikerjakan" {
		t.Fatalf("status task seharusnya 'sedang dikerjakan', dapat %q", taskRepo.tasks["task-1"].Status)
	}

	//2. Tolak sesi ganda saat masih aktif
	if _, err := svc.StartSession("user-1", "task-1"); err == nil {
		t.Fatal("seharusnya menolak sesi ganda saat masih ada sesi aktif")
	}

	//3.  Simulasikan sesi berjalan 10 menit lalu dijeda selama 4 menit (tanpa time.Sleep!)
	now := time.Now().UTC()
	focusRepo.sessions[session.ID].StartedAt = now.Add(-10 * time.Minute)
	pausedAt := now.Add(-4 * time.Minute)
	focusRepo.sessions[session.ID].Status = StatusPaused
	focusRepo.sessions[session.ID].LastPausedAt = &pausedAt

	//4. Tolak kombinasi finish_early + mark_task_completed (BR-06)
	if _, err := svc.FinishSession(session.ID, "user-1", true, true); err == nil {
		t.Fatal("seharusnya menolak finish_early=true bersama mark_task_completed=true")
	}

	//5. Akhiri lebih awal secara valid
	finished, err := svc.FinishSession(session.ID, "user-1", false, true)
	if err != nil {
		t.Fatalf("gagal finish early: %v", err)
	}
	if finished.Status != StatusCancelled {
		t.Fatalf("status seharusnya %q, dapat %q", StatusCancelled, finished.Status)
	}
	if finished.ActualSeconds < 358 || finished.ActualSeconds > 362 {
		t.Fatalf("actual_seconds diharapkan ~360, dapat %d", finished.ActualSeconds)
	}
	if taskRepo.tasks["task-1"].Status == "selesai" {
		t.Fatal("BR-06: tugas tidak boleh otomatis selesai saat finish_early")
	}
}
