package profile

import (
	"time"
	"strings"
	"errors"
)

type ProfileService interface {
	GetMyProfile(userID string) (*Profile, error)
	GetUserToday(userID string) (time.Time, error)
	UpdateProfile(userID string, input UpdateProfileInput) (*Profile, error)
	ExportMyData(userID string) (*UserDataExport, error)
	DeleteMyData(userID string) error
}

type service struct {
	repo ProfileRepository
}

var validThemes = map[string]bool{
	"calm":				true,
	"light":			true,
	"system":			true,
	"high_contrast":	true,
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

func (s *service) UpdateProfile(userID string, input UpdateProfileInput) (*Profile, error) {
	p, err := s.repo.GetOrCreate(userID)
	if err != nil {
		return nil, err
	}

	if input.DisplayName != nil {
			clean := strings.TrimSpace(*input.DisplayName)
		if len(clean) > 100 {
			return nil, errors.New("nama panggilan maksimal 100 karakter")
		}
		p.DisplayName = clean
	}

	if input.Timezone != nil {
		tz := strings.TrimSpace(*input.Timezone)
		if _, err := time.LoadLocation(tz); err != nil {
			return nil, errors.New("zona waktu tidak valid (contoh: Asia/Jakarta)")
		}
		p.Timezone = tz
	}
	if input.Theme != nil {
		theme := strings.TrimSpace(*input.Theme)
		if !validThemes[theme] {
			return nil, errors.New("tema tidak valid")
		}
		p.Theme = theme
	}

	if input.DefaultFocusMinutes != nil {
		mins := *input.DefaultFocusMinutes
		if mins < 1 || mins > 100 {
			return nil, errors.New("durasi fokus default harus antara 1 sampai 180 menit")
		}
		p.DefaultFocusMinutes = mins
	}

	if input.NotificationsEnabled != nil {
		p.NotificationsEnabled = *input.NotificationsEnabled
	}

	if err := s.repo.Update(p); err != nil {
		return nil, err
	}
	return p, nil
}

func (s *service) ExportMyData(userID string) (*UserDataExport, error) {
	return s.repo.ExportUserData(userID)
}

func (s *service) DeleteMyData(userID string) error {
	return s.repo.DeleteUserData(userID)
}

func ResolveLocalDate(tzName string, now time.Time) time.Time {
	loc, err := time.LoadLocation(tzName)
	if err != nil {
		loc = time.UTC
	}
	localNow := now.In(loc)
	return time.Date(localNow.Year(), localNow.Month(), localNow.Day(), 0, 0, 0, 0, time.UTC)
}

