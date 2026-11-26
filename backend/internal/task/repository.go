package task

import (
	"time"
	"gorm.io/gorm"
	"daymark-backend/internal/utils"
)

type TaskRepository interface {
	Create(task *Task) error
	GetByDate(UserID string, date time.Time)([]Task, error)
	GetByID(id string) (*Task, error)
	Update(task *Task) error
	Delete(id string) error
	CountPriorityTasks(userID string, date time.Time) (int64, error)
	LockUserDate(userID string, date time.Time) error
	WithTransaction(fn func(txRepo TaskRepository) error) error
	GetByDateRange(userID string, from, to time.Time) ([]Task, error)
}

type repository struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) TaskRepository {
	return &repository{db}
}

func (r *repository) Create(task *Task) error {
	return r.db.Create(task).Error
}

func (r *repository) GetByDate(userID string, date time.Time) ([]Task, error) {
	userID = utils.CleanUUID(userID)
	var tasks []Task
	dateStr := date.Format("2006-01-02")
	err := r.db.Where("user_id = ? AND planned_date = ?", userID, dateStr).Order("position asc, created_at asc").Find(&tasks).Error
	return tasks, err
}

func (r *repository) GetByDateRange(userID string, from, to time.Time) ([]Task, error) {
	userID = utils.CleanUUID(userID)
	var tasks []Task
	fromStr := from.Format("2006-01-02")
	toStr := to.Format("2006-01-02")
	err := r.db.Where("user_id = ? AND planned_date >= ? AND planned_date <= ?", userID, fromStr, toStr).Order("planned_date asc, position asc, created_at asc").Find(&tasks).Error
	return tasks, err
}

func (r *repository) GetByID(id string) (*Task, error) {
	id = utils.CleanUUID(id)
	var task Task
	err := r.db.Where("id = ?", id).First(&task).Error
	if err != nil {
		return nil, err
	}
	return &task, nil
}

func (r *repository) Update(task *Task) error {
	task.ID = utils.CleanUUID(task.ID)
	task.UserID = utils.CleanUUID(task.UserID)
	return r.db.Save(task).Error
}

func (r *repository) Delete(id string) error {
	id = utils.CleanUUID(id)
	return r.db.Delete(&Task{}, "id = ?", id).Error
}

func (r *repository) CountPriorityTasks(userID string, date time.Time) (int64, error) {
	var count int64
	dateStr := date.Format("2006-01-02")
	err := r.db.Model(&Task{}).
		Where("user_id = ? AND planned_date = ? AND role = ?", userID, dateStr, "Prioritas Utama").Count(&count).Error
	if err != nil {
		return 0, err
	}
	return count, nil
}

func (r *repository) LockUserDate(userID string, date time.Time) error {
	dateStr := date.Format("2006-01-02")
	lockKey := userID + ":" + dateStr
	return r.db.Exec("SELECT pg_advisory_xact_lock(hashtext(?))", lockKey).Error	
}

func (r *repository) WithTransaction(fn func(txRepo TaskRepository) error) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		txRepo := &repository{db: tx}
		return fn(txRepo)
	})
}