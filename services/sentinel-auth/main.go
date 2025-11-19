package main

import (
	"context"
	"crypto/rand"
	"encoding/base64"
	"fmt"
	"os"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/limiter"
	"github.com/golang-jwt/jwt/v5"
	"github.com/redis/go-redis/v9"
	"golang.org/x/crypto/bcrypt"
)

var (
	rdb     *redis.Client
	jwtSecret = []byte(os.Getenv("JWT_SECRET"))
	projectID = os.Getenv("PROJECT_ID")
)

type User struct {
	ID       string `json:"id"`
	Email    string `json:"email"`
	Password string `json:"password,omitempty"`
}

type SignupRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type TokenResponse struct {
	AccessToken  string `json:"access_token"`
	RefreshToken string `json:"refresh_token"`
	ExpiresIn    int    `json:"expires_in"`
}

func init() {
	redisURL := os.Getenv("REDIS_URL")
	if redisURL == "" {
		redisURL = "redis:6379"
	}
	rdb = redis.NewClient(&redis.Options{
		Addr:     redisURL,
		Password: "",
		DB:       0,
	})
}

func main() {
	app := fiber.New(fiber.Config{
		AppName: "Sentinel Auth",
	})

	app.Use(cors.New())
	app.Use(limiter.New(limiter.Config{
		Max:        10,
		Expiration: 1 * time.Minute,
	}))

	app.Get("/health", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": "ok"})
	})

	app.Post("/auth/signup", signup)
	app.Post("/auth/login", login)
	app.Post("/auth/refresh", refresh)
	app.Post("/auth/logout", logout)
	app.Get("/auth/user", getUser)

	port := os.Getenv("PORT")
	if port == "" {
		port = "4200"
	}

	app.Listen(":" + port)
}

func signup(c *fiber.Ctx) error {
	var req SignupRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "Invalid request"})
	}

	hashed, _ := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	userID := generateID()

	user := User{
		ID:       userID,
		Email:    req.Email,
		Password: string(hashed),
	}

	rdb.HSet(context.Background(), "user:"+userID, "email", req.Email, "password", string(hashed))

	tokens := generateTokens(userID)
	return c.JSON(tokens)
}

func login(c *fiber.Ctx) error {
	var req LoginRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "Invalid request"})
	}

	keys := rdb.Keys(context.Background(), "user:*").Val()
	for _, key := range keys {
		email := rdb.HGet(context.Background(), key, "email").Val()
		if email == req.Email {
			hashed := rdb.HGet(context.Background(), key, "password").Val()
			if bcrypt.CompareHashAndPassword([]byte(hashed), []byte(req.Password)) == nil {
				userID := key[5:]
				tokens := generateTokens(userID)
				return c.JSON(tokens)
			}
		}
	}

	return c.Status(401).JSON(fiber.Map{"error": "Invalid credentials"})
}

func refresh(c *fiber.Ctx) error {
	var req struct {
		RefreshToken string `json:"refresh_token"`
	}
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "Invalid request"})
	}

	token, err := jwt.Parse(req.RefreshToken, func(token *jwt.Token) (interface{}, error) {
		return jwtSecret, nil
	})
	if err != nil || !token.Valid {
		return c.Status(401).JSON(fiber.Map{"error": "Invalid token"})
	}

	claims := token.Claims.(jwt.MapClaims)
	userID := claims["sub"].(string)

	tokens := generateTokens(userID)
	return c.JSON(tokens)
}

func logout(c *fiber.Ctx) error {
	token := c.Get("Authorization")
	if token != "" {
		rdb.Set(context.Background(), "blacklist:"+token, "1", 24*time.Hour)
	}
	return c.JSON(fiber.Map{"message": "Logged out"})
}

func getUser(c *fiber.Ctx) error {
	token := c.Get("Authorization")
	if token == "" {
		return c.Status(401).JSON(fiber.Map{"error": "Unauthorized"})
	}

	parsed, err := jwt.Parse(token, func(token *jwt.Token) (interface{}, error) {
		return jwtSecret, nil
	})
	if err != nil || !parsed.Valid {
		return c.Status(401).JSON(fiber.Map{"error": "Invalid token"})
	}

	claims := parsed.Claims.(jwt.MapClaims)
	userID := claims["sub"].(string)

	email := rdb.HGet(context.Background(), "user:"+userID, "email").Val()
	return c.JSON(fiber.Map{"id": userID, "email": email})
}

func generateTokens(userID string) TokenResponse {
	accessClaims := jwt.MapClaims{
		"sub": userID,
		"aud": projectID,
		"exp": time.Now().Add(time.Hour).Unix(),
		"iat": time.Now().Unix(),
	}
	accessToken := jwt.NewWithClaims(jwt.SigningMethodHS256, accessClaims)
	access, _ := accessToken.SignedString(jwtSecret)

	refreshClaims := jwt.MapClaims{
		"sub": userID,
		"exp": time.Now().Add(7 * 24 * time.Hour).Unix(),
	}
	refreshToken := jwt.NewWithClaims(jwt.SigningMethodHS256, refreshClaims)
	refresh, _ := refreshToken.SignedString(jwtSecret)

	return TokenResponse{
		AccessToken:  access,
		RefreshToken: refresh,
		ExpiresIn:    3600,
	}
}

func generateID() string {
	b := make([]byte, 16)
	rand.Read(b)
	return base64.URLEncoding.EncodeToString(b)
}

