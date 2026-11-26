package reflection

import(
	"errors"
	"time"
)

type ReflectionService interface {
	GetReflectionByDate(userID string, date time.Time) (*Reflection, error)
	SaveReflection(userID string, date time.Time, wentWell, feltHeavy, adjustTomorrow *string)(*Reflection, error)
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