package profile

import (
	"daymark-backend/internal/utils"

	"gorm.io/gorm"
)

type ProfileRepository interface {
	GetOrCreate(userID string) (*Profile, error)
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
			ID:				userID,
			Timezone: 		"Asia/Jakarta",
			Theme:			"system",
			DefaultFocusMinutes: 25,
			NotificationsEnabled: true,
		}).
		FirstOrCreate(&p).Error
		if err != nil {
			return nil, err
		}
		return &p, nil
}