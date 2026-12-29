package profile

import (
	"time"

	"daymark-backend/internal/utils"
	"gorm.io/gorm"
)

type ProfileRepository interface {
	GetOrCreate(userID string) (*Profile, error)
	Update(p *Profile) error
	ExportUserData(userID string) (*UserDataExport, error)
	DeleteUserData(userID string) error
}

type repository struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) ProfileRepository {
	return &repository{db: db}
}

func (r *repository) GetOrCreate(userID string) (*Profile, error) {
	userID = utils.CleanUUID(userID)
	var p Profile
	err := r.db.
		Where("id = ?", userID).
		Attrs(Profile{
			ID:                   userID,
			Timezone:             "Asia/Jakarta",
			Theme:                "calm",
			DefaultFocusMinutes:  25,
			NotificationsEnabled: true,
		}).
		FirstOrCreate(&p).Error
	if err != nil {
		return nil, err
	}
	return &p, nil
}

func (r *repository) Update(p *Profile) error {
	return r.db.Save(p).Error
}

func (r *repository) ExportUserData(userID string) (*UserDataExport, error) {
	userID = utils.CleanUUID(userID)
	prof, err := r.GetOrCreate(userID)
	if err != nil {
		return nil, err
	}

	tasks := make([]ExportTask, 0)
	if err := r.db.Table("tasks").
		Select("id, title, category, role, planned_date, planned_minutes, status, position, created_at, updated_at").
		Where("user_id = ?", userID).
		Order("planned_date desc, position asc").
		Scan(&tasks).Error; err != nil {
		return nil, err
	}

	sessions := make([]ExportFocusSession, 0)
	if err := r.db.Table("focus_sessions").
		Select("id, task_id, started_at, ended_at, paused_seconds, actual_seconds, status, created_at").
		Where("user_id = ?", userID).
		Order("started_at desc").
		Scan(&sessions).Error; err != nil {
		return nil, err
	}

	reflections := make([]ExportReflection, 0)
	if err := r.db.Table("reflections").
		Select("id, reflection_date, went_well, felt_heavy, adjust_tomorrow, created_at, updated_at").
		Where("user_id = ?", userID).
		Order("reflection_date desc").
		Scan(&reflections).Error; err != nil {
		return nil, err
	}

	return &UserDataExport{
		ExportedAt:    time.Now().UTC(),
		Profile:       prof,
		Tasks:         tasks,
		FocusSessions: sessions,
		Reflections:   reflections,
	}, nil
}

func (r *repository) DeleteUserData(userID string) error {
	userID = utils.CleanUUID(userID)
	return r.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Table("focus_sessions").Where("user_id = ?", userID).Delete(nil).Error; err != nil {
			return err
		}
		if err := tx.Table("reflections").Where("user_id = ?", userID).Delete(nil).Error; err != nil {
			return err
		}
		if err := tx.Table("tasks").Where("user_id = ?", userID).Delete(nil).Error; err != nil {
			return err
		}
		if err := tx.Table("profiles").Where("id = ?", userID).Delete(nil).Error; err != nil {
			return err
		}
		return nil
	})
}