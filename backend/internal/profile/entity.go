package profile

import "time"

type Profile struct {
	ID				string	`json:"id" gorm:"type:uuid;primaryKey"`
	DisplayName		string	`json:"display_name" gorm:"type:varchar(100);default:''"`
	Timezone		string	`json:"timezone" gorm:"type:varchar(64);not null;default:'Asia/Jakarta'"`
	Theme			string	`json:"theme" gorm:"type:varchar(20);not null;default:'system'"`
	DefaultFocusMinutes	int	`json:"default_focus_minutes" gorm:"not null;default:25"`
	NotificationsEnabled bool `json:"notifications_enabled" gorm:"not null;default:true"`
	CreatedAt		time.Time `json:"created_at" gorm:"autoCreateTime"`
	UpdatedAt		time.Time `json:"updated_at" gorm:"autoUpdateTime"`
}

func (Profile) TableName() string {
	return "profiles"
}