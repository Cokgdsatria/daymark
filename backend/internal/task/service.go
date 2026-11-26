package task

import(
	"time"
	"errors"
	"strings"
)

const maxDateRangeDays = 31

type TaskService interface {
	CreateTask(task *Task) error
	GetTaskForToday(userID string, date time.Time) ([]Task, error)
	GetTaskByID(id string, userID string) (*Task, error)
	UpdateTask(id, userID string, input UpdateTaskInput) (*Task, error)
	DeleteTask(id string, userID string) error
	PromoteTask(id string, userID string, replaceTaskID *string) error
	GetTasksByDateRange(userID string, from, to time.Time) ([]Task, error)
	RescheduleTask(id, userID string, newDate time.Time) (*Task, error)
}

type UpdateTaskInput struct {
	Title          *string
	Category       *string
	Role           *string
	PlannedDate    *time.Time
	PlannedMinutes *int
	Status         *string
	Position       *int
}

type service struct {
	repository TaskRepository
}

var validCategories = map[string]bool{
	"Belajar": true,
	"Kesehatan": true,
	"Relasi": true,
	"Me-Time": true,
}

var validRoles = map[string]bool{
	"Prioritas Utama": true,
	"Aktivitas Pendukung": true,
}

var validStatuses = map[string]bool{
	"belum dimulai": true,
	"sedang dikerjakan": true,
	"selesai": true,
	"dijadwalkan ulang": true,
}

func validTaskInput(task *Task) error {
	if strings.TrimSpace(task.Title) == "" {
		return errors.New("judul tugas wajib diisi")
	}
	if strings.TrimSpace(task.UserID) == "" {
    return errors.New("user_id wajib diisi")
}
	if len(task.Title) > 255 {
		return errors.New("judul tugas maksimal 255 karakter")
	}
	if !validCategories[task.Category] {
		return errors.New("kategori tidak valid (harus Belajar, Kesehatan, Relasi, atau Me-Time)")
	}
	if task.Role == "" {
		task.Role = "Aktivitas Pendukung"
	} else if !validRoles[task.Role]{
		return errors.New("role tidak valid (harus Prioritas Utama atau Aktivitas Pendukung)")
	}
	if task.PlannedDate.IsZero() {
		return errors.New("tanggal rencana wajib diisi")
	}
	if task.PlannedMinutes <= 0 {
		return errors.New("durasi rencana minimal 1 menit")
	}
	if task.Status == "" {
		task.Status = "belum dimulai"
	} else if !validStatuses[task.Status]{
		return errors.New("status tugas tidak valid")
	}
	return nil
}

func NewService(repository TaskRepository) TaskService {
	return &service{repository}
}

func (s *service) CreateTask(task *Task) error {
	if err := validTaskInput(task); err != nil {
		return err
	}
	return s.repository.WithTransaction(func(txRepo TaskRepository)error {
		if task.Role == "Prioritas Utama" {
			if err := txRepo.LockUserDate(task.UserID, task.PlannedDate); err != nil {
				return err
			}
			count, err := txRepo.CountPriorityTasks(task.UserID, task.PlannedDate)
			if err != nil {
				return err
			}
			if count >= 3 {
				return errors.New("slot prioritas utama sudah penuh (maksimal 3 prioritas per hari)")
			}
		}
		return txRepo.Create(task)
	})
}

func (s *service) GetTaskForToday(userID string, date time.Time) ([]Task, error) {
	return s.repository.GetByDate(userID, date)
}

func (s *service) GetTaskByID(id string, userID string) (*Task, error) {
	task, err := s.repository.GetByID(id)
	if err != nil {
		return nil,
		errors.New("tugas tidak ditemukan")
	}
	if task.UserID != userID{
		return nil,
		errors.New("akses ditolak: bukan pemilik tugas")
	}
	return task, nil
}

func (s *service) UpdateTask(id, userID string, input UpdateTaskInput) (*Task, error) {
	var updated *Task
	err := s.repository.WithTransaction(func(txRepo TaskRepository) error {
		existing, err := txRepo.GetByID(id)
		if err != nil || existing.UserID != userID {
			return errors.New("tugas tidak ditemukan atau akses ditolak")
		}
		oldRole := existing.Role
		oldDateStr := existing.PlannedDate.Format("2006-01-02")
		applyTaskUpdates(existing, input)
		if err := validTaskInput(existing); err != nil {
			return err
		}
		newDateStr := existing.PlannedDate.Format("2006-01-02")
		needsSlotCheck := existing.Role == "Prioritas Utama" &&
			(oldRole != "Prioritas Utama" || oldDateStr != newDateStr)
		if needsSlotCheck {
			if err := ensurePrioritySlotAvailable(txRepo, userID, existing.PlannedDate); err != nil {
				return err
			}
		}
		if err := txRepo.Update(existing); err != nil {
			return err
		}
		updated = existing
		return nil
	})
	if err != nil {
		return nil, err
	}
	return updated, nil
}


func (s *service) DeleteTask(id string, userID string) error {
	existing, err := s.repository.GetByID(id)
	if err != nil {
		return errors.New("tugas tidak ditemukan untuk dihapus")
	}
	if existing.UserID != userID {
		return errors.New("akses ditolak: bukan pemilik tugas")
	}
	return s.repository.Delete(id)
}

func (s *service) PromoteTask(id string, userID string, replaceTaskID *string) error {
	return s.repository.WithTransaction(func(txRepo TaskRepository) error {
		task, err := txRepo.GetByID(id)
		if err != nil || task.UserID != userID {
			return errors.New("tugas tidak ditemukan")
		}
		if task.Role == "Prioritas Utama" {
			return errors.New("tugas ini merupakan prioritas utama")
		}
		if err := txRepo.LockUserDate(userID, task.PlannedDate); err != nil{
			return err
		}
		count, err := txRepo.CountPriorityTasks(userID, task.PlannedDate)
		if err != nil{
			return err
		}
		if count >= 3 {
			if replaceTaskID == nil || *replaceTaskID == "" {
				return errors.New("slot prioritas penuh, pilih tugas prioritas yang ingin digantikan")
			}
			replaceTask, err := txRepo.GetByID(*replaceTaskID)
			if err != nil || replaceTask.UserID != userID {
				return errors.New("tugas prioritas pengganti tidak ditemukan")
			}
			if replaceTask.Role != "Prioritas Utama" {
				return errors.New("tugas yang dipilih untuk digantikan bukan prioritas utama")
			}
			if replaceTask.PlannedDate.Format("2006-01-02") != task.PlannedDate.Format("2006-01-02") {
				return errors.New("tugas prioritas pengganti harus berada pada tanggal yang sama")
			}
			replaceTask.Role = "Aktivitas Pendukung"
			if err := txRepo.Update(replaceTask); err != nil {
				return err
			}
		}
		task.Role = "Prioritas Utama"
		return txRepo.Update(task)
	})
}

func (s *service) GetTasksByDateRange(userID string, from, to time.Time) ([]Task, error) {
	if to.Before(from) {
		return nil, errors.New("tanggal akhir (to) tidak boleh lebih awal dari tanggal mulai (from)")
	}
	if int(to.Sub(from).Hours()/24) > maxDateRangeDays {
		return nil, errors.New("rentang tanggal maksimal 31 hari")
	}
	return s.repository.GetByDateRange(userID, from, to)
}

func (s *service) RescheduleTask(id, userID string, newDate time.Time) (*Task, error) {
	if newDate.IsZero() {
		return nil, errors.New("tanggal rencana baru wajib diisi")
	}
	var updated *Task
	err := s.repository.WithTransaction(func(txRepo TaskRepository) error {
		existing, err := txRepo.GetByID(id)
		if err != nil || existing.UserID != userID {
			return errors.New("tugas tidak ditemukan atau akses ditolak")
		}
		// Early return: jika tanggal sama, tidak perlu lock atau write ke DB (O(1) read-only).
		if existing.PlannedDate.Format("2006-01-02") == newDate.Format("2006-01-02") {
			updated = existing
			return nil
		}
		if existing.Role == "Prioritas Utama" {
			if err := ensurePrioritySlotAvailable(txRepo, userID, newDate); err != nil {
				return err
			}
		}
		existing.PlannedDate = newDate
		if err := txRepo.Update(existing); err != nil {
			return err
		}
		updated = existing
		return nil
	})
	if err != nil {
		return nil, err
	}
	return updated, nil
}

func applyTaskUpdates(t *Task, input UpdateTaskInput) {
	if input.Title != nil {
		t.Title = *input.Title
	}
	if input.Category != nil {
		t.Category = *input.Category
	}
	if input.Role != nil {
		t.Role = *input.Role
	}
	if input.PlannedDate != nil {
		t.PlannedDate = *input.PlannedDate
	}
	if input.PlannedMinutes != nil {
		t.PlannedMinutes = *input.PlannedMinutes
	}
	if input.Status != nil {
		t.Status = *input.Status
	}
	if input.Position != nil {
		t.Position = *input.Position
	}
}
func ensurePrioritySlotAvailable(txRepo TaskRepository, userID string, date time.Time) error {
	if err := txRepo.LockUserDate(userID, date); err != nil {
		return err
	}
	count, err := txRepo.CountPriorityTasks(userID, date)
	if err != nil {
		return err
	}
	if count >= 3 {
		return errors.New("slot prioritas utama pada tanggal tersebut sudah penuh (maksimal 3 prioritas per hari)")
	}
	return nil
}