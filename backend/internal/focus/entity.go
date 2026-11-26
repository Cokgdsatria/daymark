package focus

import (
	"time"
)

const (
	StatusRunning   = "sedang berjalan"
	StatusPaused    = "dijeda"
	StatusFinished  = "selesai"
	StatusCancelled = "diakhiri lebih awal"
)

type FocusSession struct {
	ID				string		`json:"id" gorm:"type:uuid;default:gen_random_uuid();primaryKey"`
	UserID  		string		`json:"user_id" gorm:"type:uuid;not null;index"`
	TaskID  		string      `json:"task_id" gorm:"type:uuid;not null;index"`
	StartedAt 		time.Time   `json:"started_at" gorm:"not null"`
	EndedAt 		*time.Time  `json:"ended_at"`
	PausedSeconds 	int         `json:"paused_seconds" gorm:"default:0"`
	ActualSeconds   int         `json:"actual_seconds" gorm:"default:0"`
	LastPausedAt    *time.Time  `json:"last_paused_at"`
	Status			string      `json:"status" gorm:"type:varchar(50);default:'sedang berjalan'"`
	CreatedAt		time.Time   `json:"created_at" gorm:"autoCreateTime"`
	UpdatedAt		time.Time   `json:"updated_at" gorm:"autoUpdateTime"`
}

func (FocusSession) TableName() string {
	return "focus_sessions"
}