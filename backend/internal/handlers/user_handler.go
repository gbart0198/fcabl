package handlers

import (
	"net/http"
	"strings"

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

// ListUsers godoc
// @Summary      List all users
// @Description  Get a list of all users. Can filter by email query param.
// @Tags         users
// @Accept       json
// @Produce      json
// @Param        email     query     string  false  "Filter by email address"
// @Param        includes  query     string  false  "Comma-separated relations to include"
// @Success      200       {object}  models.UserListResponse  "List of users"
// @Failure      500       {object}  models.ErrorResponse     "Internal server error"
// @Router       /users [get]
// @Router       /user [get]
func (h *UserHandler) ListUsers(c *gin.Context) {
	email := c.Query("email")
	if email != "" {
		user, err := h.service.GetUserByEmail(c.Request.Context(), email)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Failed to fetch user",
			})
			return
		}

		users := []models.UserDetailedResponse{user}

		c.JSON(http.StatusOK, gin.H{
			"data": users,
		})
		return
	}

	includes := strings.Split(c.Query("includes"), ",")
	users, err := h.service.ListUsers(c.Request.Context(), includes)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to fetch users",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": users,
	})
}

// GetUser godoc
// @Summary      Get user by ID
// @Description  Get detailed information about a specific user
// @Tags         users
// @Accept       json
// @Produce      json
// @Param        id   path      int64  true  "User ID"
// @Success      200  {object}  models.UserDetailedResponseWrapper  "User details"
// @Failure      400  {object}  models.ErrorResponse                "Invalid user ID"
// @Failure      500  {object}  models.ErrorResponse                "Internal server error"
// @Router       /user/{id} [get]
func (h *UserHandler) GetUser(c *gin.Context) {
	userID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid user ID",
		})
		return
	}
	user, err := h.service.GetUserByID(c.Request.Context(), userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to fetch user",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": user,
	})
}

// CreateUser godoc
// @Summary      Create a new user
// @Description  Create a new user with the provided information
// @Tags         users
// @Accept       json
// @Produce      json
// @Param        user  body      models.CreateUserRequest  true  "User creation data"
// @Success      201   {object}  models.UserDetailedResponseWrapper  "Created user"
// @Failure      400   {object}  models.ErrorResponse                "Invalid user data"
// @Failure      500   {object}  models.ErrorResponse                "Internal server error"
// @Router       /user [post]
func (h *UserHandler) CreateUser(c *gin.Context) {
	var user models.CreateUserRequest
	if err := c.ShouldBindJSON(&user); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid user data",
		})
		return
	}

	newUser, err := h.service.CreateUser(c.Request.Context(), user)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to create user",
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"data": newUser,
	})
}

// UpdateUser godoc
// @Summary      Update user (full)
// @Description  Fully update a user with all required fields
// @Tags         users
// @Accept       json
// @Produce      json
// @Param        id    path      int64                    true  "User ID"
// @Param        user  body      models.UpdateUserRequest true  "User update data"
// @Success      200   {object}  models.UserIDResponse  "Updated user ID"
// @Failure      400   {object}  models.ErrorResponse   "Invalid user ID or data"
// @Failure      500   {object}  models.ErrorResponse   "Internal server error"
// @Router       /user/{id} [put]
func (h *UserHandler) UpdateUser(c *gin.Context) {
	userID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid user ID",
		})
		return
	}

	var user models.UpdateUserRequest
	if err := c.ShouldBindJSON(&user); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid user data",
		})
		return
	}

	err = h.service.UpdateUser(c.Request.Context(), userID, user)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to update user",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": userID,
	})
}

// PartialUpdateUser godoc
// @Summary      Update user (partial)
// @Description  Partially update a user with only the fields provided
// @Tags         users
// @Accept       json
// @Produce      json
// @Param        id    path      int64                           true  "User ID"
// @Param        user  body      models.PartialUpdateUserRequest true  "User partial update data"
// @Success      200   {object}  models.UserIDResponse  "Updated user ID"
// @Failure      400   {object}  models.ErrorResponse   "Invalid user ID or data"
// @Failure      500   {object}  models.ErrorResponse   "Internal server error"
// @Router       /user/{id} [patch]
func (h *UserHandler) PartialUpdateUser(c *gin.Context) {
	userID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid user ID",
		})
		return
	}

	var user models.PartialUpdateUserRequest
	if err := c.ShouldBindJSON(&user); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid user data",
		})
		return
	}

	err = h.service.PartialUpdateUser(c.Request.Context(), userID, user)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to update user",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": userID,
	})
}

// DeleteUser godoc
// @Summary      Delete user
// @Description  Delete a user by ID
// @Tags         users
// @Accept       json
// @Produce      json
// @Param        id   path      int64  true  "User ID"
// @Success      200  {object}  models.EmptyResponse  "Empty success response"
// @Failure      400  {object}  models.ErrorResponse  "Invalid user ID"
// @Failure      500  {object}  models.ErrorResponse  "Internal server error"
// @Router       /user/{id} [delete]
func (h *UserHandler) DeleteUser(c *gin.Context) {
	userID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid user ID",
		})
		return
	}

	err = h.service.DeleteUser(c.Request.Context(), userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to delete user",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{})
}
