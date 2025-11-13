# Setup Guide

## Prerequisites

- Docker and Docker Compose installed
- Node.js 18+ (for local development)
- Make (optional, for using Makefile commands)

## Quick Start with Docker Compose

1. **Clone the repository** (if applicable)

2. **Start all services:**
   ```bash
   docker-compose up --build
   ```
   Or using Make:
   ```bash
   make build
   make up
   ```

3. **Seed the database:**
   ```bash
   make seed
   ```
   Or manually:
   ```bash
   node scripts/seed.js
   ```

4. **Access the application:**
   - Frontend: http://localhost:3004
   - API Gateway: http://localhost:3000
   - User Service: http://localhost:3001
   - Post Service: http://localhost:3002
   - Comment Service: http://localhost:3003

## Local Development

### Install Dependencies

```bash
# Install root dependencies
npm install

# Install service dependencies
cd services/user-service && npm install
cd ../post-service && npm install
cd ../comment-service && npm install
cd ../../gateway && npm install
cd ../frontend && npm install
```

### Start Services Locally

You'll need MongoDB running locally or use Docker for MongoDB only:

```bash
# Start MongoDB containers
docker-compose up mongodb-user mongodb-post mongodb-comment

# In separate terminals, start each service:
cd services/user-service && npm run dev
cd services/post-service && npm run dev
cd services/comment-service && npm run dev
cd gateway && npm run dev
cd frontend && npm run dev
```

Or use the root script:
```bash
npm run dev
```

### Environment Variables

Create `.env` files in each service directory:

**services/user-service/.env:**
```
NODE_ENV=development
PORT=3001
MONGODB_URI=mongodb://localhost:27017/userdb
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=24h
LOG_LEVEL=info
```

**services/post-service/.env:**
```
NODE_ENV=development
PORT=3002
MONGODB_URI=mongodb://localhost:27018/postdb
USER_SERVICE_URL=http://localhost:3001
LOG_LEVEL=info
```

**services/comment-service/.env:**
```
NODE_ENV=development
PORT=3003
MONGODB_URI=mongodb://localhost:27019/commentdb
USER_SERVICE_URL=http://localhost:3001
POST_SERVICE_URL=http://localhost:3002
LOG_LEVEL=info
```

**gateway/.env:**
```
NODE_ENV=development
PORT=3000
USER_SERVICE_URL=http://localhost:3001
POST_SERVICE_URL=http://localhost:3002
COMMENT_SERVICE_URL=http://localhost:3003
JWT_SECRET=your-super-secret-jwt-key-change-in-production
FRONTEND_URL=http://localhost:3004
LOG_LEVEL=info
```

**frontend/.env:**
```
VITE_API_URL=http://localhost:3000/api/v1
```

## Testing

### Smoke Tests
```bash
make test-smoke
# or
npm run test:smoke
```

### Load Tests
```bash
make test-load
# or
npm run test:load
```

### Health Checks
```bash
make health
```

## Available Make Commands

- `make help` - Show all available commands
- `make install` - Install all dependencies
- `make build` - Build Docker images
- `make up` - Start all services
- `make down` - Stop all services
- `make restart` - Restart all services
- `make logs` - Show logs from all services
- `make logs-<service>` - Show logs from specific service
- `make clean` - Remove all containers, volumes, and images
- `make seed` - Seed database with sample data
- `make test-smoke` - Run smoke tests
- `make test-load` - Run load tests
- `make health` - Check health of all services

## API Endpoints

All endpoints are accessed through the API Gateway at `http://localhost:3000/api/v1`

### User Service
- `POST /users/register` - Register new user
- `POST /users/login` - Login
- `GET /users/profile` - Get user profile (auth required)
- `GET /users/:id` - Get user by ID (auth required)
- `PUT /users/profile` - Update profile (auth required)

### Post Service
- `GET /posts` - List posts (with pagination, sorting, filtering)
- `GET /posts/:id` - Get post by ID
- `POST /posts` - Create post (auth required)
- `PUT /posts/:id` - Update post (auth required, owner or admin)
- `DELETE /posts/:id` - Delete post (auth required, owner or admin)

### Comment Service
- `GET /posts/:postId/comments` - Get comments for a post
- `POST /posts/:postId/comments` - Create comment (auth required)
- `PUT /posts/:postId/comments/:id` - Update comment (auth required, owner or admin)
- `DELETE /posts/:postId/comments/:id` - Delete comment (auth required, owner or admin)

## Architecture

- **User Service**: Handles authentication, user management, JWT token generation
- **Post Service**: Manages blog posts with CRUD operations
- **Comment Service**: Handles comments on posts with threading support
- **API Gateway**: Single entry point with routing, authentication, rate limiting
- **Frontend**: React application consuming gateway APIs

## Features

- ✅ Service decomposition with independent databases
- ✅ API Gateway with path-based routing
- ✅ JWT-based authentication
- ✅ Service discovery via DNS in Docker Compose
- ✅ Health checks and metrics endpoints
- ✅ Circuit breakers and retry logic
- ✅ Request correlation IDs for tracing
- ✅ Structured JSON logging
- ✅ Input validation with Joi
- ✅ Rate limiting
- ✅ CORS support
- ✅ Versioned APIs (/api/v1)
- ✅ React frontend with optimistic UI
- ✅ Docker Compose orchestration
- ✅ Seed scripts and test suites

## Troubleshooting

### Services not starting
- Check Docker is running: `docker ps`
- Check logs: `make logs` or `docker-compose logs`
- Verify ports are not in use

### Database connection issues
- Ensure MongoDB containers are healthy: `docker-compose ps`
- Check MongoDB connection strings in environment variables
- Verify network connectivity: `docker network ls`

### Frontend not connecting
- Verify API Gateway is running: `curl http://localhost:3000/health`
- Check CORS settings in gateway
- Verify VITE_API_URL in frontend .env

### Authentication issues
- Ensure JWT_SECRET matches across gateway and user service
- Check token expiration settings
- Verify token is being sent in Authorization header

