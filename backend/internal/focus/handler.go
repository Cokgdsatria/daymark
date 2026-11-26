package focus

import (
	"net/http"
	"strings"
	"github.com/gin-gonic/gin"
	"daymark-backend/internal/utils"
	"daymark-backend/internal/middleware"
)

type FocusHandler struct {
	service FocusService
}

func NewHandler(service FocusService) *FocusHandler {
	return &FocusHandler{service}
}

// POST /api/v1/focus-sessions
func (h *FocusHandler) StartSession(c *gin.Context){
	var req struct{
		TaskID string `json:"task_id" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "TaskID wajib diisi"})
		return
	}

	userID := middleware.GetUserID(c)
	session, err := h.service.StartSession(userID, utils.CleanUUID(req.TaskID))
	if err != nil {
		if strings.Contains(strings.ToLower(err.Error()), "masih ada sesi"){
			c.JSON(http.StatusConflict, gin.H{"error": err.Error()})
			return
		}
		if strings.Contains(err.Error(), "tidak ditemukan"){
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"data": session})

}

// POST /api/v1/focus-session/:id/pause
func (h *FocusHandler) PauseSession(c *gin.Context){
	sessionID := utils.CleanUUID(c.Param("id"))
	userID := middleware.GetUserID(c)

	session, err := h.service.PauseSession(sessionID, userID)
	if err != nil {
		if strings.Contains(err.Error(), "tidak ditemukan") || strings.Contains(err.Error(), "akses ditolak"){
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Sesi dijeda", "data": session})
}

// POST /api/v1/focus-sessions/:id/resume
func (h *FocusHandler) ResumeSession(c *gin.Context){
	sessionID := utils.CleanUUID(c.Param("id"))
	userID := middleware.GetUserID(c)

	session, err := h.service.ResumeSession(sessionID, userID)
	if err != nil {
		if strings.Contains(err.Error(), "tidak ditemukan") || strings.Contains(err.Error(), "akses ditolak"){
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Sesi dilanjutkan", "data": session})
}

// POST /api/v1/focus-sessions/:id/finish
func (h *FocusHandler) FinishSession(c *gin.Context) {
	sessionID := utils.CleanUUID(c.Param("id"))
	userID := middleware.GetUserID(c)
	var req struct {
		MarkTaskCompleted bool `json:"mark_task_completed"`
		FinishEarly       bool `json:"finish_early"`
	}
	_ = c.ShouldBindJSON(&req)
	session, err := h.service.FinishSession(sessionID, userID, req.MarkTaskCompleted, req.FinishEarly)
	if err != nil {
		if strings.Contains(err.Error(), "tidak ditemukan") || strings.Contains(err.Error(), "akses ditolak") {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Sesi telah berakhir", "data": session})
}
