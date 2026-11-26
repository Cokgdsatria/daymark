package balance

import (
	"daymark-backend/internal/utils"
	"time"

	"gorm.io/gorm"
)

type taskAggRow struct {
	Category		string
	PlannedCount	int
	CompletedCount	int
}

type focusAggRow struct {
	Category		string
	SessionCount			int
	TotalFocusSeconds	int
}

type BalanceRepository interface {
	GetTaskAggregation(userID string, from, to time.Time)([]taskAggRow, error)
	GetFocusAggregation(userID string, from, to time.Time)([]focusAggRow, error)
}

type repository struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) BalanceRepository {
	return &repository{db: db}
}

func (r *repository) GetTaskAggregation(userID string, from, to time.Time) ([]taskAggRow, error) {
	userID = utils.CleanUUID(userID)
	var rows []taskAggRow
	err := r.db.Table("tasks").
		Select(`category, COUNT(*) AS planned_count, COUNT(*) FILTER (WHERE status = 'selesai') AS completed_count`).
		Where("user_id = ? AND planned_date >= ? AND planned_date <= ?", userID, from.Format("2006-01-02"), to.Format("2006-01-02")).
		Group("category").
		Scan(&rows).Error
	return rows, err
}

func (r *repository) GetFocusAggregation(userID string, from, to time.Time) ([]focusAggRow, error) {
	userID = utils.CleanUUID(userID)
	var rows []focusAggRow
	err := r.db.Table("focus_sessions fs").
		Select(`t.category AS category, COUNT(fs.id) AS session_count,COALESCE(SUM(fs.actual_seconds), 0) AS total_focus_seconds`).
		Joins("JOIN tasks t ON t.id = fs.task_id").
		Where("fs.user_id = ? AND fs.status IN(?, ?) AND t.planned_date >= ? AND t.planned_date <= ?", 
			userID, "selesai", "diakhiri lebih awal", 
			from.Format("2006-01-02"), to.Format("2006-01-02")).
		Group("t.category").
		Scan(&rows).Error
	return rows, err
}
