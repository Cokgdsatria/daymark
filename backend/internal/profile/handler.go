package profile

import (
	"daymark-backend/internal/middleware"
	"net/http"

	"github.com/gin-gonic/gin"
)

type ProfileHandler struct {
	service ProfileService
}

func NewHandler(service ProfileService) *ProfileHandler {
	return &ProfileHandler{service: service}
}

// Get /api/v1/me
func (h *ProfileHandler) GetMe(c *gin.Context) {
	userID := middleware.GetUserID(c)
	p, err := h.service.GetMyProfile(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal memuat profile pengguna"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": p})
}
