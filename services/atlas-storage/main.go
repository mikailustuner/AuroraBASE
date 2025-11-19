package main

import (
	"context"
	"fmt"
	"io"
	"os"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
)

var (
	mc      *minio.Client
	bucket  = os.Getenv("STORAGE_BUCKET")
	projectID = os.Getenv("PROJECT_ID")
)

func init() {
	endpoint := os.Getenv("MINIO_ENDPOINT")
	accessKey := os.Getenv("MINIO_ACCESS_KEY")
	secretKey := os.Getenv("MINIO_SECRET_KEY")
	useSSL := os.Getenv("MINIO_USE_SSL") == "true"

	client, err := minio.New(endpoint, &minio.Options{
		Creds:  credentials.NewStaticV4(accessKey, secretKey, ""),
		Secure: useSSL,
	})
	if err != nil {
		panic(err)
	}
	mc = client

	exists, _ := mc.BucketExists(context.Background(), bucket)
	if !exists {
		mc.MakeBucket(context.Background(), bucket, minio.MakeBucketOptions{})
	}
}

func main() {
	app := fiber.New(fiber.Config{
		AppName: "Atlas Storage",
	})

	app.Use(cors.New(cors.Config{
		AllowOrigins: "*",
		AllowMethods: "GET,POST,PUT,DELETE,OPTIONS",
		AllowHeaders: "Authorization,Content-Type",
	}))

	app.Get("/health", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": "ok"})
	})

	app.Get("/storage/signed-url/:object", getSignedURL)
	app.Post("/storage/upload", uploadFile)
	app.Get("/storage/download/:object", downloadFile)
	app.Delete("/storage/:object", deleteFile)
	app.Get("/storage/list", listFiles)

	port := os.Getenv("PORT")
	if port == "" {
		port = "4300"
	}

	app.Listen(":" + port)
}

func getSignedURL(c *fiber.Ctx) error {
	object := c.Params("object")
	expiry := time.Hour

	url, err := mc.PresignedGetObject(context.Background(), bucket, object, expiry, nil)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": err.Error()})
	}

	return c.JSON(fiber.Map{
		"url":    url.String(),
		"expiry": expiry.Seconds(),
	})
}

func uploadFile(c *fiber.Ctx) error {
	file, err := c.FormFile("file")
	if err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "No file provided"})
	}

	src, err := file.Open()
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": err.Error()})
	}
	defer src.Close()

	objectName := fmt.Sprintf("%s/%d_%s", projectID, time.Now().Unix(), file.Filename)
	_, err = mc.PutObject(context.Background(), bucket, objectName, src, file.Size, minio.PutObjectOptions{
		ContentType: file.Header.Get("Content-Type"),
	})
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": err.Error()})
	}

	return c.JSON(fiber.Map{
		"object": objectName,
		"size":   file.Size,
	})
}

func downloadFile(c *fiber.Ctx) error {
	object := c.Params("object")
	obj, err := mc.GetObject(context.Background(), bucket, object, minio.GetObjectOptions{})
	if err != nil {
		return c.Status(404).JSON(fiber.Map{"error": "File not found"})
	}
	defer obj.Close()

	stat, _ := obj.Stat()
	c.Set("Content-Type", stat.ContentType)
	c.Set("Content-Disposition", fmt.Sprintf("attachment; filename=%s", object))

	io.Copy(c.Response().BodyWriter(), obj)
	return nil
}

func deleteFile(c *fiber.Ctx) error {
	object := c.Params("object")
	err := mc.RemoveObject(context.Background(), bucket, object, minio.RemoveObjectOptions{})
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"message": "Deleted"})
}

func listFiles(c *fiber.Ctx) error {
	ctx := context.Background()
	objects := []map[string]interface{}{}

	for obj := range mc.ListObjects(ctx, bucket, minio.ListObjectsOptions{Prefix: projectID + "/"}) {
		objects = append(objects, map[string]interface{}{
			"name":         obj.Key,
			"size":         obj.Size,
			"lastModified": obj.LastModified,
		})
	}

	return c.JSON(fiber.Map{"objects": objects})
}

