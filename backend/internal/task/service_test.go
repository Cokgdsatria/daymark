package task

import (
	"errors"
	"fmt"
	"sync"
	"testing"
	"time"
)

// mockTaskRepo = penyimpanan in-memory O(1) yang thread-safe untuk pengujian unit
type mockTaskRepo struct {
	mu     sync.Mutex
	tasks  map[string]*Task
	nextID int
}

func newMockTaskRepo() *mockTaskRepo {
	return &mockTaskRepo{
		tasks: make(map[string]*Task),
	}
}

func (m *mockTaskRepo) Create(t *Task) error {
	if t.ID == "" {
		m.nextID++
		t.ID = fmt.Sprintf("task-%d", m.nextID)
	}
	copyTask := *t
	m.tasks[t.ID] = &copyTask
	return nil
}

func (m *mockTaskRepo) GetByDate(userID string, date time.Time) ([]Task, error) {
	target := date.Format("2006-01-02")
	var res []Task
	for _, t := range m.tasks {
		if t.UserID == userID && t.PlannedDate.Format("2006-01-02") == target {
			res = append(res, *t)
		}
	}

	return res, nil
}

func (m *mockTaskRepo) GetByDateRange(userID string, from, to time.Time) ([]Task, error) {
	fromStr, toStr := from.Format("2006-01-02"), to.Format("2006-01-02")
	var res []Task
	for _, t := range m.tasks {
		d := t.PlannedDate.Format("2006-01-02")
		if t.UserID == userID && d >= fromStr && d <= toStr {
			res = append(res, *t)
		}
	}
	return res, nil
}

func (m *mockTaskRepo) GetByID(id string) (*Task, error) {
	t, ok := m.tasks[id]
	if !ok {
		return nil, errors.New("not found")
	}
	copyTask := *t
	return &copyTask, nil
}

func (m *mockTaskRepo) Update(t *Task) error {
	if _, ok := m.tasks[t.ID]; !ok {
		return errors.New("not found")
	}
	copyTask := *t
	m.tasks[t.ID] = &copyTask
	return nil
}

func (m *mockTaskRepo) Delete(id string) error {
	delete(m.tasks, id)
	return nil
}

func (m *mockTaskRepo) CountPriorityTasks(userID string, date time.Time) (int64, error) {
	target := date.Format("2006-01-02")
	var count int64
	for _, t := range m.tasks {
		if t.UserID == userID && t.PlannedDate.Format("2006-01-02") == target && t.Role == "Prioritas Utama" {
			count++
		}
	}
	return count, nil
}

func (m *mockTaskRepo) LockUserDate(userID string, date time.Time) error {
	return nil // Lock sudah ditangani oleh mutex di WithTranscation
}

func (m *mockTaskRepo) WithTransaction(fn func(txRepo TaskRepository) error) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	return fn(m)
}

func TestCreateTask_MaxThreePrioritiesAndConcurrency(t *testing.T) {
	repo := newMockTaskRepo()
	svc := NewService(repo)
	today := time.Date(2026, 11, 27, 0, 0, 0, 0, time.UTC)

	const totalGoroutines = 5
	var wg sync.WaitGroup
	errs := make(chan error, totalGoroutines)

	for i := 0; i < totalGoroutines; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			err := svc.CreateTask(&Task{
				UserID:         "user-1",
				Title:          fmt.Sprintf("Prioritas %d", idx),
				Category:       "Belajar",
				Role:           "Prioritas Utama",
				PlannedDate:    today,
				PlannedMinutes: 25,
			})
			errs <- err
		}(i)
	}
	wg.Wait()
	close(errs)

	successCount, failCount := 0, 0
	for err := range errs {
		if err == nil {
			successCount++
		} else {
			failCount++
		}
	}

	if successCount != 3 || failCount != 2 {
		t.Fatalf("diharapkan 3 sukses & 2 gagal, tetapi dapat %d sukses & %d gagal", successCount, failCount)
	}
}

func TestTaskOwnership_Isolation(t *testing.T) {
	repo := newMockTaskRepo()
	svc := NewService(repo)
	today := time.Date(2026, 11, 27, 0, 0, 0, 0, time.UTC)

	task := &Task{
		UserID:			"user-1",
		Title:			"Tugas Rahasia",
		Category: 		"Belajar",
		Role:			"Prioritas Utama",
		PlannedDate: 	today,
		PlannedMinutes: 25,	
	}
	if err := svc.CreateTask(task); err != nil {
		t.Fatalf("gagal membuat task: %v", err)
	}

	if _, err := svc.GetTaskByID(task.ID, "user-2"); err == nil {
		t.Fatal("user-2 seharusnya ditolak mengakses tugas milik user-1")
	}
	if err := svc.DeleteTask(task.ID, "user-2"); err == nil {
		t.Fatal("user-2 seharusnya ditolak menghapus tugas milik user-1")
	}
}

func TestRescheduleTask_SameIDAndSlotValidation(t *testing.T) {
	repo := newMockTaskRepo()
	svc := NewService(repo)
	day1 := time.Date(2026, 11, 27, 0, 0, 0, 0, time.UTC)
	day2 := time.Date(2026, 11, 28, 0, 0, 0, 0, time.UTC)

	for i := 0; i < 3; i++ {
		_ = svc.CreateTask(&Task{
			UserID: "user-1", Title: fmt.Sprintf("P%d", i), Category: "Kesehatan",
			Role: "Prioritas Utama", PlannedDate: day2, PlannedMinutes: 15,
		})
	}

	target := &Task{
		UserID: "user-1", Title: "Pindah ke besok", Category: "Belajar",
		Role: "Prioritas Utama", PlannedDate: day1, PlannedMinutes: 25,
	}
	_ = svc.CreateTask(target)

	// Harus ditolak karena day2 sudah penuh 3 prioritas
	if _, err := svc.RescheduleTask(target.ID, "user-1", day2); err == nil {
		t.Fatal("reschedule ke tanggal penuh seharusnya ditolak")
	}

	// Pindah ke day3 yang kosong harus mempertahankan ID yang sama (BR-04)
	day3 := time.Date(2026, 11, 29, 0, 0, 0, 0, time.UTC)
	moved, err := svc.RescheduleTask(target.ID, "user-1", day3)
	if err != nil {
		t.Fatalf("reschedule ke day3 seharusnya berhasil: %v", err)
	}
	if moved.ID != target.ID || moved.PlannedDate.Format("2006-01-02") != "2026-11-29" {
		t.Fatalf("ID berubah atau tanggal tidak sesuai: id=%s date=%s", moved.ID, moved.PlannedDate)
	}
}
