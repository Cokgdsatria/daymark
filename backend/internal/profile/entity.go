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

type UpdateProfileInput struct {
	DisplayName          *string
	Timezone             *string
	Theme                *string
	DefaultFocusMinutes  *int
	NotificationsEnabled *bool
}

type ExportTask struct {
	ID             string    `json:"id"`
	Title          string    `json:"title"`
	Category       string    `json:"category"`
	Role           string    `json:"role"`
	PlannedDate    time.Time `json:"planned_date"`
	PlannedMinutes int       `json:"planned_minutes"`
	Status         string    `json:"status"`
	Position       int       `json:"position"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

type ExportFocusSession struct {
	ID            string     `json:"id"`
	TaskID        string     `json:"task_id"`
	StartedAt     time.Time  `json:"started_at"`
	EndedAt       *time.Time `json:"ended_at"`
	PausedSeconds int        `json:"paused_seconds"`
	ActualSeconds int        `json:"actual_seconds"`
	Status        string     `json:"status"`
	CreatedAt     time.Time  `json:"created_at"`
}

type ExportReflection struct {
	ID             string    `json:"id"`
	ReflectionDate time.Time `json:"reflection_date"`
	WentWell       *string   `json:"went_well"`
	FeltHeavy      *string   `json:"felt_heavy"`
	AdjustTomorrow *string   `json:"adjust_tomorrow"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

type UserDataExport struct {
	ExportedAt    time.Time            `json:"exported_at"`
	Profile       *Profile             `json:"profile"`
	Tasks         []ExportTask         `json:"tasks"`
	FocusSessions []ExportFocusSession `json:"focus_sessions"`
	Reflections   []ExportReflection   `json:"reflections"`
}

func (Profile) TableName() string {
	return "profiles"
}