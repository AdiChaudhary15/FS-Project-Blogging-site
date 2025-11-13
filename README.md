# Microservices Blogging Platform

A microservices-based blogging platform with User, Post, and Comment services, API Gateway, and React frontend.

## Architecture

- **User Service**: Authentication, user management, JWT token generation
- **Post Service**: Blog post CRUD operations
- **Comment Service**: Comment management for posts
- **API Gateway**: Single entry point with routing, auth, rate limiting
- **Frontend**: React application consuming gateway APIs

## Tech Stack

- **Backend**: Node.js + Express
- **Database**: MongoDB (one per service)
- **Authentication**: JWT
- **Containerization**: Docker Compose
- **Frontend**: React

## Getting Started

### Prerequisites
- **Docker and Docker Compose** (MongoDB is included via Docker - no separate installation needed!)
- Node.js 18+ (only needed for local development without Docker)

### Quick Start (Recommended)

**From the project root directory**, run:

```bash
# Start all services (includes MongoDB instances)
docker-compose up --build

# In a new terminal, seed the database
docker-compose exec api-gateway node /app/scripts/seed.js
# OR if running locally:
node scripts/seed.js
```

That's it! MongoDB will be automatically started by Docker Compose.

### Local Development (Without Docker)

If you want to run services locally (not in Docker), you'll need MongoDB installed:

```bash
# Option 1: Use Docker just for MongoDB
docker-compose up mongodb-user mongodb-post mongodb-comment

# Option 2: Install MongoDB locally and update .env files

# Then install dependencies
npm install

# Run all services
npm run dev

# Or run individually
npm run dev:user
npm run dev:post
npm run dev:comment
npm run dev:gateway
npm run dev:frontend
```

**Note:** Docker Compose is the recommended approach - it handles everything automatically!

## Services

- **API Gateway**: http://localhost:3000
- **User Service**: http://localhost:3001
- **Post Service**: http://localhost:3002
- **Comment Service**: http://localhost:3003
- **Frontend**: http://localhost:3004

## API Endpoints

All external requests go through the API Gateway at `/api/v1/...`

### User Service
- `POST /api/v1/users/register` - Register new user
- `POST /api/v1/users/login` - Login
- `GET /api/v1/users/profile` - Get user profile
- `GET /api/v1/users/:id` - Get user by ID

### Post Service
- `GET /api/v1/posts` - List posts (with pagination)
- `GET /api/v1/posts/:id` - Get post by ID
- `POST /api/v1/posts` - Create post
- `PUT /api/v1/posts/:id` - Update post
- `DELETE /api/v1/posts/:id` - Delete post

### Comment Service
- `GET /api/v1/posts/:postId/comments` - Get comments for a post
- `POST /api/v1/posts/:postId/comments` - Create comment
- `PUT /api/v1/comments/:id` - Update comment
- `DELETE /api/v1/comments/:id` - Delete comment

## Testing

```bash
# Run smoke tests
npm run test:smoke

# Run load tests
npm run test:load
```

