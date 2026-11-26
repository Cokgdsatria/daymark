package reflection

import (
	"net/http"
	"time"
	"github.com/gin-gonic/gin"
	"daymark-backend/internal/middleware"
)

type ReflectionHandler struct {
	service ReflectionService
}

func NewHandler(service ReflectionService) *ReflectionHandler {
	return &ReflectionHandler{service}
}

// GET /api/v1/reflection/:date
func (h *ReflectionHandler) GetReflection(c *gin.Context) {
	dateStr := c.Param("date")
	userID := middleware.GetUserID(c)

	parsedDate, err := time.Parse("2006-01-02", dateStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Format tanggal salah. Gunakan YYYY-MM-DD"})
		return
	}

	reflection, err := h.service.GetReflectionByDate(userID, parsedDate)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": reflection})
}

// GET /api/v1/reflections/:date
func (h *ReflectionHandler) UpsertReflection(c *gin.Context) {
	dateStr := c.Param("date")
	userID := middleware.GetUserID(c)

	parsedDate, err := time.Parse("2006-01-02", dateStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Format tanggal salah. Gunakan YYYY-MM-DD"})
		return
	}

	var req struct {
		WentWell *string `json:"went_well"`
		FeltHeavy *string `json:"felt_heavy"`
		AdjustTomorrow *string `json:"adjust_tomorrow"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Format JSON tidak valid"})
		return
	}

	reflection, err := h.service.SaveReflection(userID, parsedDate, req.WentWell, req.FeltHeavy, req.AdjustTomorrow)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Refleksi berhasil disimpan", "data": reflection})
}