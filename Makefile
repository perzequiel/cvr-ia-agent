.PHONY: help install dev start test docker-up docker-down docker-logs clean

help: ## Show this help message
	@echo "Available commands:"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies
	bun install

dev: ## Start development server with hot reload
	bun run dev

start: ## Start production server
	bun run start

build: ## Build application
	bun run build

test: ## Run tests
	bun test

test-watch: ## Run tests in watch mode
	bun test:watch

lint: ## Lint code
	bun run lint

format: ## Format code
	bun run format

docker-up: ## Start all services with Docker Compose
	docker-compose up -d

docker-down: ## Stop all Docker services
	docker-compose down

docker-logs: ## View Docker logs
	docker-compose logs -f app

docker-build: ## Rebuild Docker images
	docker-compose build

docker-restart: ## Restart Docker services
	docker-compose restart

clean: ## Clean build artifacts and dependencies
	rm -rf node_modules dist build .bun

mongodb-start: ## Start MongoDB with Docker
	docker run -d -p 27017:27017 --name mongodb mongo:7

mongodb-stop: ## Stop MongoDB container
	docker stop mongodb && docker rm mongodb

setup: ## Initial project setup
	@echo "Setting up WhatsApp Agent..."
	cp -n .env.example .env || true
	bun install
	@echo "Setup complete! Edit .env with your credentials and run 'make dev'"
