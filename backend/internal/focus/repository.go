package focus

import (
	"gorm.io/gorm"
	"daymark-backend/internal/utils"
)

type FocusRepository interface {
	Create(session *FocusSession) error
	Update(session *FocusSession) error
	GetSessionByID(id string, userID string) (*FocusSession, error)
	GetActiveSession(userID string) (*FocusSession, error)
	GetSessionByTaskID(taskID string, userID string) ([]FocusSession, error)
}

type repository struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) FocusRepository {
	return &repository{db}
}

func (r *repository) Create(session *FocusSession) error {
	session.ID = utils.CleanUUID(session.ID)
	session.UserID = utils.CleanUUID(session.UserID)
	session.TaskID = utils.CleanUUID(session.TaskID)
	return r.db.Create(session).Error
}

func (r *repository) Update(session *FocusSession) error {
	session.ID = utils.CleanUUID(session.ID)
	session.UserID = utils.CleanUUID(session.UserID)
	session.TaskID = utils.CleanUUID(session.TaskID)
	return r.db.Save(session).Error
}

func (r *repository) GetSessionByID(id string, userID string) (*FocusSession, error) {
	id = utils.CleanUUID(id)
	userID = utils.CleanUUID(userID)
	var session FocusSession
	err := r.db.Where("id = ? AND user_id = ?", id, userID).First(&session).Error
	if err != nil {
		return nil, err
	}
	return &session, nil
}

func (r *repository) GetActiveSession(userID string) (*FocusSession, error){
	userID = utils.CleanUUID(userID)
	var session FocusSession
	err := r.db.Where("user_id = ? AND status IN (?, ?)", userID, StatusRunning, StatusPaused).First(&session).Error
	if err != nil {
		return nil, err
	}
	return &session, nil
}

func (r *repository) GetSessionByTaskID(taskID string, userID string) ([]FocusSession, error) {
	taskID = utils.CleanUUID(taskID)
	userID = utils.CleanUUID(userID)
	var sessions []FocusSession
	err := r.db.Where("task_id = ? AND user_id = ?", taskID, userID).Order("created_at desc").Find(&sessions).Error
	return sessions, err
}
