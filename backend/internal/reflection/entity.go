package reflection

import (
	"time"
)

type Reflection struct {
	ID             string    `json:"id" gorm:"type:uuid;default:gen_random_uuid();primaryKey"`
	UserID         string    `json:"user_id" gorm:"type:uuid;not null;uniqueIndex:idx_user_date"`
	ReflectionDate time.Time `json:"reflection_date" gorm:"type:date;not null;uniqueIndex:idx_user_date"`
	WentWell       *string   `json:"went_well" gorm:"type:text"`
	FeltHeavy      *string   `json:"felt_heavy" gorm:"type:text"`
	AdjustTomorrow *string   `json:"adjust_tomorrow" gorm:"type:text"`
	CreatedAt      time.Time `json:"created_at" gorm:"autoCreateTime"`
	UpdatedAt      time.Time `json:"updated_at" gorm:"autoUpdateTime"`
}

func (Reflection) TableName() string {
	return "reflections"
}
