package handlers

import (
	"net/http"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/service"
	"github.com/gin-gonic/gin"
)

type UserHandler struct {
	service service.UserService
}

func NewUserHandler(service service.UserService) *UserHandler {
	return &UserHandler{
		service: service,
	}
}

func (h *UserHandler) ListUsers(c *gin.Context) {
	users, err := h.service.ListUsers(c.Request.Context())
	if err != nil {
		logRequestError(c, "Failed to list users", err)
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to fetch users",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": users,
	})
}

func (h *UserHandler) GetUser(c *gin.Context) {
	userID, err := getIntPathParam("id", c)
	if err != nil {
		logInvalidRequest(c, "Invalid user ID in path", err)
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid user ID",
		})
		return
	}
	user, err := h.service.GetUserByID(c.Request.Context(), userID)
	if err != nil {
		logRequestError(c, "Failed to fetch user", err, "target_user_id", userID)
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to fetch user",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": user,
	})
}

func (h *UserHandler) CreateUser(c *gin.Context) {
	var user models.CreateUserRequest
	if err := c.ShouldBindJSON(&user); err != nil {
		logInvalidRequest(c, "Invalid create user request", err)
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid user data",
		})
		return
	}

	newUser, err := h.service.CreateUser(c.Request.Context(), user)
	if err != nil {
		logRequestError(c, "Failed to create user", err)
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to create user",
		})
		return
	}
	logAction(c, "User created by admin", "target_user_id", newUser.ID)

	c.JSON(http.StatusCreated, gin.H{
		"data": newUser,
	})
}

func (h *UserHandler) UpdateUser(c *gin.Context) {
	userID, err := getIntPathParam("id", c)
	if err != nil {
		logInvalidRequest(c, "Invalid user ID in path", err)
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid user ID",
		})
		return
	}

	var user models.UpdateUserRequest
	if err := c.ShouldBindJSON(&user); err != nil {
		logInvalidRequest(c, "Invalid update user request", err, "target_user_id", userID)
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid user data",
		})
		return
	}

	err = h.service.UpdateUser(c.Request.Context(), userID, user)
	if err != nil {
		logRequestError(c, "Failed to update user", err, "target_user_id", userID)
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to update user",
		})
		return
	}
	logAction(c, "User updated by admin", "target_user_id", userID)

	c.JSON(http.StatusNoContent, gin.H{})
}

func (h *UserHandler) PartialUpdateUser(c *gin.Context) {
	userID, err := getIntPathParam("id", c)
	if err != nil {
		logInvalidRequest(c, "Invalid user ID in path", err)
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid user ID",
		})
		return
	}

	var user models.PartialUpdateUserRequest
	if err := c.ShouldBindJSON(&user); err != nil {
		logInvalidRequest(c, "Invalid partial update user request", err, "target_user_id", userID)
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid user data",
		})
		return
	}

	err = h.service.PartialUpdateUser(c.Request.Context(), userID, user)
	if err != nil {
		logRequestError(c, "Failed to partially update user", err, "target_user_id", userID)
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to update user",
		})
		return
	}
	logAction(c, "User partially updated", "target_user_id", userID)

	c.JSON(http.StatusNoContent, gin.H{})
}

func (h *UserHandler) DeleteUser(c *gin.Context) {
	userID, err := getIntPathParam("id", c)
	if err != nil {
		logInvalidRequest(c, "Invalid user ID in path", err)
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid user ID",
		})
		return
	}

	err = h.service.DeleteUser(c.Request.Context(), userID)
	if err != nil {
		logRequestError(c, "Failed to delete user", err, "target_user_id", userID)
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to delete user",
		})
		return
	}
	logAction(c, "User deleted", "target_user_id", userID)

	c.JSON(http.StatusOK, gin.H{})
}
