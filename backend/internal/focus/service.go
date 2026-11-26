package focus

import(
	"errors"
	"time"
	
	"daymark-backend/internal/task"
	"daymark-backend/internal/utils"
)

type FocusService interface {
	StartSession(userID, taskID string) (*FocusSession, error)
	PauseSession(sessionID, userID string) (*FocusSession, error)
	ResumeSession(sessionID, userID string) (*FocusSession, error)
	FinishSession(sessionID, userID string, markTaskCompleted, finishEarly bool) (*FocusSession, error)
}

type service struct {
	focusRepo FocusRepository
	taskRepo task.TaskRepository
}

func NewService(focusRepo FocusRepository, taskRepo task.TaskRepository) FocusService {
	return &service{
		focusRepo: focusRepo,
		taskRepo:  taskRepo,
	}
}

func (s *service) StartSession(userID, taskID string) (*FocusSession, error) {
	userID = utils.CleanUUID(userID)
	taskID = utils.CleanUUID(taskID)
	existingTask, err := s.taskRepo.GetByID(taskID)
	if err != nil || existingTask.UserID != userID {
		return nil, errors.New("tugas tidak ditemukan atau bukan milik anda")
	}

	activeSession, err := s.focusRepo.GetActiveSession(userID)
	if err == nil && activeSession != nil {
		return nil, errors.New("Masih ada sesi fokus yang aktif, selesaikan atau jeda terlebih dahulu")
	}

	session := &FocusSession{
		UserID : userID,
		TaskID : taskID,
		StartedAt: time.Now().UTC(),
		Status: StatusRunning,
	}
	if err := s.focusRepo.Create(session); err != nil {
		return nil, err
	}

	if existingTask.Status == "belum dimulai"{
		existingTask.Status = "sedang dikerjakan"
		_ = s.taskRepo.Update(existingTask)
	}
	return session, nil
}

func (s *service) PauseSession(sessionID, userID string) (*FocusSession, error){
	sessionID = utils.CleanUUID(sessionID)
	userID = utils.CleanUUID(userID)
	session, err := s.focusRepo.GetSessionByID(sessionID, userID)

	if err != nil {
		return nil, errors.New("sesi tidak ditemukan atau akses ditolak")
	}

	if session.Status != StatusRunning {
		return nil, errors.New("hanya sesi yang sedang berjalan yang dapat dijeda")
	}

	now := time.Now().UTC()
	session.Status = StatusPaused
	session.LastPausedAt=&now

	if err := s.focusRepo.Update(session);err != nil {
		return nil, err
	}

	return session, nil
}

func (s *service) ResumeSession(sessionID, userID string) (*FocusSession, error){
	sessionID = utils.CleanUUID(sessionID)
	userID = utils.CleanUUID(userID)
	session, err := s.focusRepo.GetSessionByID(sessionID, userID)

	if err != nil {
		return nil, errors.New("sesi tidak ditemukan atau akses ditolak")
	}

	if session.Status != StatusPaused || session.LastPausedAt == nil{
		return nil, errors.New("hanya sesi yang sedang dijeda yang dapat dilanjutkan")
	}

	now := time.Now().UTC()
	pausedDurationSeconds := int(now.Sub(*session.LastPausedAt).Seconds())

	session.PausedSeconds += pausedDurationSeconds
	session.Status = StatusRunning
	session.LastPausedAt = nil

	if err := s.focusRepo.Update(session); err != nil {
		return nil, err
	}

	return session, nil
}

func (s *service) FinishSession(sessionID, userID string, markTaskCompleted, finishEarly bool) (*FocusSession, error) {
	if finishEarly && markTaskCompleted {
		return nil, errors.New("sesi yang diakhiri lebih awal tidak boleh otomatis menandai tugas selesai")
	}

	sessionID = utils.CleanUUID(sessionID)
	userID = utils.CleanUUID(userID)
	session, err := s.focusRepo.GetSessionByID(sessionID, userID)

	if err != nil {
		return nil, errors.New("Sesi tidak ditemukan atau akses ditolak")
	}

	if session.Status != StatusRunning && session.Status != StatusPaused {
		return nil, errors.New("sesi fokus sudah selesai atau sudah diakhiri sebelumnya")
	}

	now := time.Now().UTC()
	session.EndedAt = &now

	if session.Status == StatusPaused && session.LastPausedAt != nil {
		session.PausedSeconds += int(now.Sub(*session.LastPausedAt).Seconds())
		session.LastPausedAt = nil
	}

	totalElapsedSeconds := int(now.Sub(session.StartedAt).Seconds())
	actualSeconds := totalElapsedSeconds - session.PausedSeconds
	if actualSeconds < 0 {
		actualSeconds = 0
	}
	session.ActualSeconds = actualSeconds
	if finishEarly {
		session.Status = StatusCancelled
	} else {
		session.Status = StatusFinished
	}

	if err := s.focusRepo.Update(session); err != nil {
		return nil, err
	}

	if markTaskCompleted {
		existingTask, err := s.taskRepo.GetByID(session.TaskID)
		if err == nil && existingTask.UserID == userID {
			existingTask.Status = "selesai"
			_ = s.taskRepo.Update(existingTask)
		}
	}
	return session, nil
}