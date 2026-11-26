package reflection

import(
	"time"
	"errors"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type ReflectionRepository interface{
	GetByDate(UserID string, date time.Time) (*Reflection, error)
	Upsert(reflection *Reflection) error
}

type repository struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) ReflectionRepository {
	return &repository{db}
}

func (r *repository) GetByDate(userID string, date time.Time) (*Reflection, error){
	var reflection Reflection
	
	dateStr := date.Format("2006-01-02")
	err := r.db.Where("user_id = ? AND DATE(reflection_date) = ?", userID, dateStr).First(&reflection).Error
	if err != nil{
		if errors.Is(err, gorm.ErrRecordNotFound){
			return nil, nil
		}
		return nil, err
	}
	return &reflection, nil
}

func (r *repository) Upsert(reflection *Reflection) error {
	return r.db.Clauses(clause.OnConflict{
		Columns: []clause.Column{{Name: "user_id"}, {Name:"reflection_date"}},
		DoUpdates: clause.AssignmentColumns(([]string{"went_well", "felt_heavy", "adjust_tomorrow", "updated_at"})),
	}).Create(reflection).Error
}