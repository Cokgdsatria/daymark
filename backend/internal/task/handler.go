package task

import (
	"net/http"
	"strings"

	"time"

	"github.com/gin-gonic/gin"
	"daymark-backend/internal/utils"
	"daymark-backend/internal/middleware"
)

type TaskHandler struct {
	service TaskService
}

func NewHandler(service TaskService) *TaskHandler {
	return &TaskHandler{service}
}

// POST /api/v1/tasks
func (h *TaskHandler) CreateTask(c *gin.Context) {
	var task Task
	if err := c.ShouldBindJSON(&task); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Format JSON tidak valid"})
		return
	}

	task.UserID = middleware.GetUserID(c)

	if err := h.service.CreateTask(&task); err != nil {
		if strings.Contains(err.Error(), "slot prioritas" ) {
			c.JSON(http.StatusConflict, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"data": task})
}

// GET /api/v1/tasks?date=YYYY-MM-DD  atau  ?from=YYYY-MM-DD&to=YYYY-MM-DD
func (h *TaskHandler) GetTasks(c *gin.Context) {
	userID := middleware.GetUserID(c)
	dateStr := c.Query("date")
	fromStr := c.Query("from")
	toStr := c.Query("to")

	if dateStr != "" {
		parsedDate, err := time.Parse("2006-01-02", dateStr)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Format tanggal salah. Gunakan YYYY-MM-DD"})
			return
		}
		tasks, err := h.service.GetTaskForToday(userID, parsedDate)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusOK, gin.H{"data": tasks})
		return
	}

	if fromStr == "" || toStr == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Gunakan parameter date atau pasangan from & to (YYYY-MM-DD)"})
		return
	}

	fromDate, err := time.Parse("2006-01-02", fromStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Format tanggal 'from' salah. Gunakan YYYY-MM-DD"})
		return
	}
	toDate, err := time.Parse("2006-01-02", toStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Format tanggal 'to' salah. Gunakan YYYY-MM-DD"})
		return
	}

	tasks, err := h.service.GetTasksByDateRange(userID, fromDate, toDate)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": tasks})
}

// GET /api/v1/tasks/:id
func (h *TaskHandler) GetTaskByID(c *gin.Context) {
	id := utils.CleanUUID(c.Param("id"))
	userID := middleware.GetUserID(c)

	task, err := h.service.GetTaskByID(id, userID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": task})
}

// PATCH /api/v1/tasks/:id
func (h *TaskHandler) UpdateTask(c *gin.Context) {
	var req struct {
		Title          *string `json:"title"`
		Category       *string `json:"category"`
		Role           *string `json:"role"`
		PlannedDate    *string `json:"planned_date"`
		PlannedMinutes *int    `json:"planned_minutes"`
		Status         *string `json:"status"`
		Position       *int    `json:"position"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Format JSON tidak valid"})
		return
	}

	input := UpdateTaskInput{
		Title:          req.Title,
		Category:       req.Category,
		Role:           req.Role,
		PlannedMinutes: req.PlannedMinutes,
		Status:         req.Status,
		Position:       req.Position,
	}
	if req.PlannedDate != nil {
		parsedDate, err := time.Parse("2006-01-02", *req.PlannedDate)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Format planned_date salah. Gunakan YYYY-MM-DD"})
			return
		}
		input.PlannedDate = &parsedDate
	}

	id := utils.CleanUUID(c.Param("id"))
	userID := middleware.GetUserID(c)

	updated, err := h.service.UpdateTask(id, userID, input)
	if err != nil {
		respondTaskError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Tugas berhasil diperbarui", "data": updated})
}

// DELETE /api/v1/tasks/:id
func (h *TaskHandler) DeleteTask(c *gin.Context) {
	id := utils.CleanUUID(c.Param("id"))
	userID := middleware.GetUserID(c)

	if err := h.service.DeleteTask(id, userID); err != nil {
		if strings.Contains(err.Error(), "tidak ditemukan") || strings.Contains(err.Error(), "akses ditolak") {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Tugas berhasil dihapus"})
}

// POST /api/v1/tasks/:id/promote
func (h *TaskHandler) PromoteTask(c *gin.Context) {
	id := utils.CleanUUID(c.Param("id"))
	userID := middleware.GetUserID(c)

	var reqBody struct {
		ReplaceTaskID *string `json:"replace_task_id"`
	}
	_ = c.ShouldBindJSON(&reqBody)

	if reqBody.ReplaceTaskID != nil {
		cleaned := utils.CleanUUID(*reqBody.ReplaceTaskID)
		reqBody.ReplaceTaskID = &cleaned
	}

	if err := h.service.PromoteTask(id, userID, reqBody.ReplaceTaskID); err != nil {
		if strings.Contains(err.Error(), "slot prioritas") {
			c.JSON(http.StatusConflict, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Tugas berhasil dipromosikan menjadi Prioritas Utama"})
}

// POST /api/v1/tasks/:id/reschedule
func (h *TaskHandler) RescheduleTask(c *gin.Context) {
	var req struct {
		PlannedDate string `json:"planned_date" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "planned_date wajib diisi (YYYY-MM-DD)"})
		return
	}
	parsedDate, err := time.Parse("2006-01-02", req.PlannedDate)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Format planned_date salah. Gunakan YYYY-MM-DD"})
		return
	}
	id := utils.CleanUUID(c.Param("id"))
	userID := middleware.GetUserID(c)
	updated, err := h.service.RescheduleTask(id, userID, parsedDate)
	if err != nil {
		respondTaskError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Tugas berhasil dijadwalkan ulang", "data": updated})
}
func respondTaskError(c *gin.Context, err error) {
	msg := err.Error()
	switch {
	case strings.Contains(msg, "tidak ditemukan"), strings.Contains(msg, "akses ditolak"):
		c.JSON(http.StatusNotFound, gin.H{"error": msg})
	case strings.Contains(msg, "slot prioritas"):
		c.JSON(http.StatusConflict, gin.H{"error": msg})
	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": msg})
	}
}