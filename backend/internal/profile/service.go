package profile

import "time"

type ProfileService interface {
	GetMyProfile(userID string) (*Profile, error)
	GetUserToday(userID string) (time.Time, error)
}

type service struct {
	repo ProfileRepository
}

func NewService(repo ProfileRepository) ProfileService {
	return &service{repo: repo}
}

func (s *service) GetMyProfile(userID string) (*Profile, error) {
	return s.repo.GetOrCreate(userID)
}

func (s *service) GetUserToday(userID string) (time.Time, error) {
	p, err := s.repo.GetOrCreate(userID)
	if err != nil {
		return time.Time{}, err
	}
	return ResolveLocalDate(p.Timezone, time.Now()), nil
}

func ResolveLocalDate(tzName string, now time.Time) time.Time {
	loc, err := time.LoadLocation(tzName)
	if err != nil {
		loc = time.UTC
	}
	localNow := now.In(loc)
	return time.Date(localNow.Year(), localNow.Month(), localNow.Day(), 0, 0, 0, 0, time.UTC)
}

