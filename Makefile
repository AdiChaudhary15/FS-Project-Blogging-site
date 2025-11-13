.PHONY: help build up down restart logs clean seed test-smoke test-load install

help: ## Show this help message
	@echo 'Usage: make [target]'
	@echo ''
	@echo 'Available targets:'
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  %-15s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

install: ## Install dependencies for all services
	@echo "Installing dependencies..."
	cd services/user-service && npm install
	cd services/post-service && npm install
	cd services/comment-service && npm install
	cd gateway && npm install
	cd frontend && npm install
	@echo "✓ Dependencies installed"

build: ## Build all Docker images
	@echo "Building Docker images..."
	docker-compose build
	@echo "✓ Build complete"

up: ## Start all services with Docker Compose
	@echo "Starting services..."
	docker-compose up -d
	@echo "✓ Services started"
	@echo "Waiting for services to be ready..."
	@sleep 10
	@echo "✓ Services ready"

down: ## Stop all services
	@echo "Stopping services..."
	docker-compose down
	@echo "✓ Services stopped"

restart: ## Restart all services
	@echo "Restarting services..."
	docker-compose restart
	@echo "✓ Services restarted"

logs: ## Show logs from all services
	docker-compose logs -f

logs-user: ## Show logs from user service
	docker-compose logs -f user-service

logs-post: ## Show logs from post service
	docker-compose logs -f post-service

logs-comment: ## Show logs from comment service
	docker-compose logs -f comment-service

logs-gateway: ## Show logs from API gateway
	docker-compose logs -f api-gateway

logs-frontend: ## Show logs from frontend
	docker-compose logs -f frontend

clean: ## Remove all containers, volumes, and images
	@echo "Cleaning up..."
	docker-compose down -v --rmi all
	@echo "✓ Cleanup complete"

seed: ## Seed the database with sample data
	@echo "Seeding database..."
	node scripts/seed.js
	@echo "✓ Seed complete"

test-smoke: ## Run smoke tests
	@echo "Running smoke tests..."
	node tests/smoke-tests.js
	@echo "✓ Smoke tests complete"

test-load: ## Run load tests
	@echo "Running load tests..."
	node tests/load-tests.js
	@echo "✓ Load tests complete"

test: test-smoke ## Run all tests

health: ## Check health of all services
	@echo "Checking service health..."
	@curl -s http://localhost:3000/health | jq '.' || echo "Gateway not responding"
	@curl -s http://localhost:3001/health | jq '.' || echo "User service not responding"
	@curl -s http://localhost:3002/health | jq '.' || echo "Post service not responding"
	@curl -s http://localhost:3003/health | jq '.' || echo "Comment service not responding"

