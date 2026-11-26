package balance

type PillarSummary struct {
	Category		string	`json:"category"`
	PlannedCount	int		`json:"planned_count"`
	CompletedCount	int		`json:"completed_count"`
	SessionCount	int		`json:"session_count"`
	TotalFocusSeconds int	`json:"total_focus_seconds"`
	TotalFocusMinutes int	`json:"total_focus_minutes"`
	Note			string	`json:"note"`
}

type WeeklySummary struct {
	WeekStart		string	`json:"week_start"`
	WeekEnd			string	`json:"week_end"`
	TotalPlanned	int		`json:"total_planned"`
	TotalCompleted	int		`json:"total_completed"`
	TotalFocusMinutes int	`json:"total_focus_minutes"`
	Pillars			[]PillarSummary	`json:"pillars"`
}

var defaultPillars = []string{"Belajar", "Kesehatan", "Relasi", "Me-Time"}