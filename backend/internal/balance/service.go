package balance

import (
	"daymark-backend/internal/profile"
	"time"
)

type BalanceService interface {
	GetWeeklySummary(userID string, weekStart *time.Time) (*WeeklySummary, error)
}

type service struct {
	balanceRepo		BalanceRepository
	profileService	profile.ProfileService
}

func NewService(balanceRepo BalanceRepository, profileService profile.ProfileService) BalanceService {
	return &service{
		balanceRepo:    balanceRepo,
		profileService: profileService,
	}
}

func (s *service) GetWeeklySummary(userID string, weekStart *time.Time) (*WeeklySummary, error) {
	var start time.Time
	if weekStart != nil {
		start = *weekStart
	} else {
		// Jika week_start tidak dikirim, hitung hari Senin minggu ini berdasarkan timezone profil (BR-11).
		today, err := s.profileService.GetUserToday(userID)
		if err != nil {
			return nil, err
		}
		offset := (int(today.Weekday()) + 6) % 7
		start = today.AddDate(0, 0, -offset)
	}
	end := start.AddDate(0, 0, 6)

	taskRows, err := s.balanceRepo.GetTaskAggregation(userID, start, end)
	if err != nil {
		return nil, err
	}
	focusRows, err := s.balanceRepo.GetFocusAggregation(userID, start, end)
	if err != nil {
		return nil, err
	}

	pillarMap := make(map[string]*PillarSummary, len(defaultPillars))
	for _, cat := range defaultPillars {
		pillarMap[cat] = &PillarSummary{
			Category: cat,
			Note: "Belum ada aktivitas tercatat pada minggu ini",
		}
	}

	for _, row := range taskRows {
		if p, ok := pillarMap[row.Category]; ok {
			p.PlannedCount = row.PlannedCount
			p.CompletedCount = row.CompletedCount
		}
	}

	for _, row := range focusRows {
		if p, ok := pillarMap[row.Category]; ok {
			p.SessionCount = row.SessionCount
			p.TotalFocusSeconds = row.TotalFocusSeconds
			p.TotalFocusMinutes = row.TotalFocusSeconds / 60
		}
	}

	summary := &WeeklySummary{
		WeekStart: start.Format("2006-01-02"),
		WeekEnd: end.Format("2006-01-02"),
		Pillars: make([]PillarSummary, 0, len(defaultPillars)),
	}

	for _, cat := range defaultPillars {
		p := pillarMap[cat]
		if p.PlannedCount > 0 || p.TotalFocusSeconds > 0 {
			p.Note = "Aktivitas tercatat"
		}
		summary.TotalPlanned += p.PlannedCount
		summary.TotalCompleted += p.CompletedCount
		summary.TotalFocusMinutes += p.TotalFocusMinutes
		summary.Pillars = append(summary.Pillars, *p)
	}

	return summary, nil
}