package balance

import (
	"daymark-backend/internal/middleware"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

type BalanceHandler struct {
	service BalanceService
}

func NewHandler(service BalanceService) *BalanceHandler {
	return &BalanceHandler{service: service}
}

// GET /api/v1/summary/weekly?week_start=YYYY-MM-DD
func (h *BalanceHandler) GetWeeklySummary(c *gin.Context) {
	userID := middleware.GetUserID(c)
	weekStartStr := c.Query("week_start")

	var weekStart *time.Time
	if weekStartStr != "" {
		parsed, err := time.Parse("2006-01-02", weekStartStr)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Format week_start salah. Gunakan YYYY-MM-DD"})
			return
		}
		weekStart = &parsed
	}

	summary, err := h.service.GetWeeklySummary(userID, weekStart)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal memuat ringkasan mingguan"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": summary})
}