package main

import (
	"log"
	"net/http"
	"os"

	"daymark-backend/config"
	"daymark-backend/internal/focus"
	"daymark-backend/internal/reflection"
	"daymark-backend/internal/task"
	"daymark-backend/internal/balance"
	"daymark-backend/internal/middleware"
	"daymark-backend/internal/profile"
	

	"github.com/gin-gonic/gin"
)

func main() {
	config.ConnectDB()

	supabaseURL := os.Getenv("SUPABASE_URL")
	if supabaseURL == "" {
		log.Fatal("Fatal Error: SUPABASE_URL environment variable is not set")
	}
	jwtVerifier := middleware.NewJWKSVerifier(supabaseURL)

	profileRepo := profile.NewRepository(config.DB)
	profileService := profile.NewService(profileRepo)
	profileHandler := profile.NewHandler(profileService)

	taskRepo := task.NewRepository(config.DB)
	taskService := task.NewService(taskRepo)
	taskHandler := task.NewHandler(taskService)

	focusRepo := focus.NewRepository(config.DB)
	focusService := focus.NewService(focusRepo, taskRepo)
	focusHandler := focus.NewHandler(focusService)

	reflectionRepo := reflection.NewRepository(config.DB)
	reflectionService := reflection.NewService(reflectionRepo)
	reflectionHandler := reflection.NewHandler(reflectionService)

	balanceRepo := balance.NewRepository(config.DB)
	balanceService := balance.NewService(balanceRepo, profileService)
	balanceHandler := balance.NewHandler(balanceService)

	r := gin.New()
	r.Use(gin.CustomRecovery(func(c *gin.Context, _ any){
		c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{
			"error": "Terjadi kesalahan internal pada server",
		})
	}))
	r.Use(middleware.RequestIDAndLogger())

	r.GET("/healthz", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"status":  "success",
			"message": "DAYMARK API is Running",
		})
	})

	v1 := r.Group("/api/v1")
	v1.Use(jwtVerifier.AuthMiddleware())
	{
		v1.GET("/me", profileHandler.GetMe)
		v1.GET("/me", profileHandler.GetMe)
		v1.PATCH("/me", profileHandler.UpdateMe)
		v1.GET("/me/export", profileHandler.ExportMe)
		v1.DELETE("/me", profileHandler.DeleteMe)
		v1.GET("/summary/weekly", balanceHandler.GetWeeklySummary)
		tasks := v1.Group("/tasks")
		{
			tasks.POST("", taskHandler.CreateTask)
			tasks.GET("", taskHandler.GetTasks)
			tasks.GET("/:id", taskHandler.GetTaskByID)
			tasks.PATCH("/:id", taskHandler.UpdateTask)
			tasks.DELETE("/:id", taskHandler.DeleteTask)
			tasks.POST("/:id/promote", taskHandler.PromoteTask)
			tasks.POST("/:id/reschedule", taskHandler.RescheduleTask)
		}

		focusSessions := v1.Group("/focus-sessions")
		{
			focusSessions.POST("", focusHandler.StartSession)
			focusSessions.POST("/:id/pause", focusHandler.PauseSession)
			focusSessions.POST("/:id/resume", focusHandler.ResumeSession)
			focusSessions.POST("/:id/finish", focusHandler.FinishSession)
		}

		reflections := v1.Group("/reflections")
		{
			reflections.GET("", reflectionHandler.ListReflections)
			reflections.GET("/:date", reflectionHandler.GetReflection)
			reflections.PUT("/:date", reflectionHandler.UpsertReflection)
		}
	}

	port := os.Getenv("PORT")
	if port == ""{
		port = "8080"
	}

	log.Printf("Starting server on port %s", port)

	if err := r.Run(":" + port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
