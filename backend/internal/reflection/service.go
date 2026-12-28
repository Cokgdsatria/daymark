package reflection

import(
	"errors"
	"time"
)

const maxDateRangeDays = 31

type ReflectionService interface {
	GetReflectionByDate(userID string, date time.Time) (*Reflection, error)
	GetReflectionsByDateRange(userID string, from, to time.Time) ([]Reflection, error)
	SaveReflection(userID string, date time.Time, wentWell, feltHeavy, adjustTomorrow *string) (*Reflection, error)
}

func (s *service) GetReflectionsByDateRange(userID string, from, to time.Time) ([]Reflection, error) {
	fromUTC := time.Date(from.Year(), from.Month(), from.Day(), 0, 0, 0, 0, time.UTC)
	toUTC := time.Date(to.Year(), to.Month(), to.Day(), 0, 0, 0, 0, time.UTC)

	if toUTC.Before(fromUTC) {
		return nil, errors.New("tanggal akhir (to) tidak boleh lebih awal dari tanggal mulai (from)")
	}
	if int(toUTC.Sub(fromUTC).Hours()/24) > maxDateRangeDays {
		return nil, errors.New("rentang tanggal maksimal 31 hari")
	}
	return s.reflectionRepo.GetByDateRange(userID, fromUTC, toUTC)
}

type service struct {
	reflectionRepo ReflectionRepository
}

func NewService(repo ReflectionRepository) ReflectionService{
	return &service{repo}
}

func (s *service) GetReflectionByDate(userID string, date time.Time) (*Reflection, error){
	if date.IsZero(){
		return nil, errors.New("tanggal refleksi wajib diisi")
	}

	date = time.Date(date.Year(), date.Month(), date.Day(), 0, 0, 0, 0, time.UTC)

	reflection, err := s.reflectionRepo.GetByDate(userID, date)
	if err != nil {
		return nil, err
	}

	if reflection == nil {
		return &Reflection{
			UserID: userID,
			ReflectionDate: date,
		}, nil
	}
	return reflection, nil
}

func (s *service) SaveReflection(userID string, date time.Time, wentWell, feltHeavy, adjustTomorrow *string) (*Reflection, error){
	if date.IsZero() {
		return nil, errors.New("tanggal refleksi wajib diisi")
	}

	date = time.Date(date.Year(), date.Month(), date.Day(), 0, 0, 0, 0, time.UTC)

	reflection, err := s.reflectionRepo.GetByDate(userID, date)
	if err != nil {
		return nil, err
	}

	if reflection == nil {
		reflection = &Reflection{
			UserID:         userID,
			ReflectionDate: date,
		}
	}

	if wentWell != nil {
		reflection.WentWell = wentWell
	}

	if feltHeavy != nil {
		reflection.FeltHeavy = feltHeavy
	}

	if adjustTomorrow != nil {
		reflection.AdjustTomorrow = adjustTomorrow
	}

	if err := s.reflectionRepo.Upsert(reflection); err != nil {
		return nil, err
	}

	return reflection, nil

}