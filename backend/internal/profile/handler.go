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

// PATCH /api/v1/me
func (h *ProfileHandler) UpdateMe(c *gin.Context) {
	var req struct {
		DisplayName          *string `json:"display_name"`
		Timezone             *string `json:"timezone"`
		Theme                *string `json:"theme"`
		DefaultFocusMinutes  *int    `json:"default_focus_minutes"`
		NotificationsEnabled *bool   `json:"notifications_enabled"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Format JSON tidak valid"})
		return
	}

	userID := middleware.GetUserID(c)
	updated, err := h.service.UpdateProfile(userID, UpdateProfileInput{
		DisplayName:          req.DisplayName,
		Timezone:             req.Timezone,
		Theme:                req.Theme,
		DefaultFocusMinutes:  req.DefaultFocusMinutes,
		NotificationsEnabled: req.NotificationsEnabled,
	})
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Pengaturan berhasil disimpan", "data": updated})
}

// GET /api/v1/me/export
func (h *ProfileHandler) ExportMe(c *gin.Context) {
	userID := middleware.GetUserID(c)
	exported, err := h.service.ExportMyData(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal mengekspor data pengguna"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": exported})
}

// DELETE /api/v1/me
func (h *ProfileHandler) DeleteMe(c *gin.Context) {
	userID := middleware.GetUserID(c)
	if err := h.service.DeleteMyData(userID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Gagal menghapus data pengguna"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Seluruh data akun berhasil dihapus"})
}