package task

import(
	"time"
)

type Task struct{
	ID				string		`gorm:"type:uuid;default:gen_random_uuid();primaryKey" json:"id"`
	UserID			string		`gorm:"type:uuid;not null;index:idx_tasks_user_date,priority:1" json:"user_id"`
	Title			string		`gorm:"type:varchar(255);not null" json:"title"`
	Category		string		`gorm:"type:varchar(50);not null" json:"category"`
	Role			string		`gorm:"type:varchar(50);not null" json:"role"`
	PlannedDate		time.Time 	`gorm:"type:date;not null;index:idx_tasks_user_date,priority:2" json:"planned_date"`
	PlannedMinutes	int			`gorm:"not null" json:"planned_minutes"`
	Status			string		`gorm:"type:varchar(50);default:'belum dimulai'" json:"status"`
	Position		int			`json:"position"`
	CreatedAt		time.Time	`gorm:"autoCreateTime" json:"created_at"`
	UpdatedAt		time.Time	`gorm:"autoUpdateTime" json:"updated_at"`
}