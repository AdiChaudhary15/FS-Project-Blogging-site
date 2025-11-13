# Complete Project Documentation

## Table of Contents
1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Technology Stack](#technology-stack)
4. [Project Structure](#project-structure)
5. [Services Detailed Explanation](#services-detailed-explanation)
6. [Database Schema](#database-schema)
7. [API Endpoints](#api-endpoints)
8. [Frontend Features](#frontend-features)
9. [Authentication & Authorization](#authentication--authorization)
10. [File Upload System](#file-upload-system)
11. [Setup & Installation](#setup--installation)
12. [Development Workflow](#development-workflow)
13. [Deployment](#deployment)
14. [Testing](#testing)
15. [Troubleshooting](#troubleshooting)
16. [Future Enhancements](#future-enhancements)

---

## Project Overview

**WEB-LOG** is a full-stack microservices-based blogging platform that allows users to create, read, update, and delete blog posts, comment on posts, and manage their profiles. The platform is built using a microservices architecture pattern, ensuring scalability, maintainability, and independent service deployment.

### Key Characteristics
- **Microservices Architecture**: Each service (User, Post, Comment) operates independently
- **Independent Databases**: Each service has its own MongoDB database
- **API Gateway Pattern**: Single entry point for all client requests
- **JWT Authentication**: Secure token-based authentication
- **Docker Containerization**: All services run in Docker containers
- **React Frontend**: Modern, responsive user interface

---

## Architecture

### High-Level Architecture

```
┌─────────────┐
│   Client    │
│  (Browser)  │
└──────┬──────┘
       │
       │ HTTP/HTTPS
       │
┌──────▼─────────────────────────────────────────────┐
│              API Gateway (Port 3000)                │
│  - Request Routing                                  │
│  - Authentication Middleware                       │
│  - Rate Limiting                                   │
│  - CORS Handling                                   │
└──────┬─────────────────────────────────────────────┘
       │
       ├──────────────────┬──────────────────┐
       │                  │                  │
┌──────▼──────┐  ┌───────▼──────┐  ┌───────▼──────┐
│ User Service│  │ Post Service  │  │Comment Service│
│  Port 3001  │  │  Port 3002   │  │  Port 3003   │
└──────┬──────┘  └──────┬───────┘  └──────┬───────┘
       │                 │                  │
┌──────▼──────┐  ┌──────▼──────┐  ┌───────▼──────┐
│ MongoDB     │  │ MongoDB     │  │ MongoDB      │
│ User DB    │  │ Post DB     │  │ Comment DB   │
│ Port 27017 │  │ Port 27018  │  │ Port 27019  │
└────────────┘  └─────────────┘  └─────────────┘
```

### Service Communication Flow

1. **Client Request** → API Gateway
2. **API Gateway** → Validates JWT (if protected route)
3. **API Gateway** → Routes to appropriate service
4. **Service** → Processes request, interacts with its database
5. **Service** → Returns response to Gateway
6. **API Gateway** → Returns response to client

### Network Architecture

- **Docker Network**: `blog-network` (bridge network)
- **Service Discovery**: DNS-based (service names resolve to container IPs)
- **Internal Communication**: Services communicate via service names (e.g., `http://user-service:3001`)
- **External Access**: Only Gateway and Frontend are exposed to host machine

---

## Technology Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: MongoDB 7
- **Authentication**: JSON Web Tokens (JWT)
- **Validation**: Joi
- **File Upload**: Multer
- **HTTP Client**: Axios
- **Logging**: Winston
- **Security**: Helmet, CORS, Rate Limiting

### Frontend
- **Framework**: React 18
- **Build Tool**: Vite
- **State Management**: React Query (TanStack Query)
- **Routing**: React Router v6
- **HTTP Client**: Axios
- **Styling**: CSS3 (with CSS Modules)

### Infrastructure
- **Containerization**: Docker
- **Orchestration**: Docker Compose
- **Web Server**: Nginx (for frontend)
- **Reverse Proxy**: Express (for API Gateway)

### Development Tools
- **Package Manager**: npm
- **Process Manager**: Docker Compose
- **Testing**: Custom test scripts

---

## Project Structure

```
Blogging site/
├── docker-compose.yml          # Docker orchestration configuration
├── package.json                # Root package.json (for scripts)
├── README.md                   # Quick start guide
├── SETUP.md                    # Detailed setup instructions
├── PROJECT_DOCUMENTATION.md    # This file - comprehensive documentation
│
├── frontend/                   # React frontend application
│   ├── src/
│   │   ├── components/         # Reusable React components
│   │   │   ├── Navbar.jsx
│   │   │   └── Navbar.css
│   │   ├── contexts/           # React contexts
│   │   │   └── AuthContext.jsx
│   │   ├── pages/              # Page components
│   │   │   ├── Home.jsx        # Post listing page
│   │   │   ├── CreatePost.jsx  # Create new post
│   │   │   ├── EditPost.jsx   # Edit existing post
│   │   │   ├── PostDetail.jsx # View single post
│   │   │   ├── Profile.jsx    # User's own profile
│   │   │   ├── UserProfile.jsx # Other users' profiles
│   │   │   ├── Login.jsx
│   │   │   └── Register.jsx
│   │   └── utils/
│   │       └── api.js          # Axios instance with interceptors
│   ├── nginx.conf              # Nginx configuration
│   ├── Dockerfile              # Frontend Docker image
│   └── package.json
│
├── gateway/                    # API Gateway service
│   ├── src/
│   │   ├── index.js            # Main gateway server
│   │   ├── middleware/         # Gateway middleware
│   │   │   ├── auth.middleware.js
│   │   │   └── index.js
│   │   ├── routes/             # Health and metrics routes
│   │   │   ├── health.routes.js
│   │   │   └── metrics.routes.js
│   │   └── utils/
│   │       ├── logger.js
│   │       └── proxy.js        # HTTP proxy utilities
│   ├── Dockerfile
│   └── package.json
│
├── services/
│   ├── user-service/          # User management service
│   │   ├── src/
│   │   │   ├── index.js
│   │   │   ├── config/
│   │   │   │   └── db.js       # MongoDB connection
│   │   │   ├── models/
│   │   │   │   └── User.model.js
│   │   │   ├── controllers/
│   │   │   │   └── user.controller.js
│   │   │   ├── routes/
│   │   │   │   ├── user.routes.js
│   │   │   │   ├── health.routes.js
│   │   │   │   └── metrics.routes.js
│   │   │   ├── middleware/
│   │   │   │   ├── auth.middleware.js
│   │   │   │   ├── validation.middleware.js
│   │   │   │   └── errorHandler.js
│   │   │   └── utils/
│   │   │       └── logger.js
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── post-service/          # Blog post service
│   │   ├── src/
│   │   │   ├── index.js
│   │   │   ├── config/
│   │   │   │   └── db.js
│   │   │   ├── models/
│   │   │   │   └── Post.model.js
│   │   │   ├── controllers/
│   │   │   │   └── post.controller.js
│   │   │   ├── routes/
│   │   │   │   ├── post.routes.js
│   │   │   │   ├── health.routes.js
│   │   │   │   └── metrics.routes.js
│   │   │   ├── middleware/
│   │   │   │   ├── auth.middleware.js
│   │   │   │   ├── validation.middleware.js
│   │   │   │   └── upload.middleware.js  # Multer configuration
│   │   │   └── utils/
│   │   │       ├── logger.js
│   │   │       └── httpClient.js
│   │   ├── uploads/           # Uploaded images (volume mounted)
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   └── comment-service/       # Comment service
│       ├── src/
│       │   ├── index.js
│       │   ├── config/
│       │   │   └── db.js
│       │   ├── models/
│       │   │   └── Comment.model.js
│       │   ├── controllers/
│       │   │   └── comment.controller.js
│       │   ├── routes/
│       │   │   ├── comment.routes.js
│       │   │   ├── health.routes.js
│       │   │   └── metrics.routes.js
│       │   ├── middleware/
│       │   │   ├── auth.middleware.js
│       │   │   └── validation.middleware.js
│       │   └── utils/
│       │       ├── logger.js
│       │       └── httpClient.js
│       ├── Dockerfile
│       └── package.json
│
├── scripts/
│   └── seed.js                # Database seeding script
│
├── tests/                     # Test suites
│   ├── smoke-tests.js        # Basic functionality tests
│   └── load-tests.js         # Performance tests
│
├── images/                    # Sample images for testing
│   ├── img1.jpg
│   ├── img2.png
│   └── img3.jpeg
│
└── misc/                     # Miscellaneous files
    └── (test files, etc.)
```

---

## Services Detailed Explanation

### 1. User Service (Port 3001)

**Purpose**: Handles all user-related operations including authentication, registration, and profile management.

**Key Responsibilities**:
- User registration and login
- JWT token generation
- User profile management (CRUD)
- Password hashing (bcrypt)
- User data validation

**Endpoints**:
- `POST /api/v1/users/register` - Register new user
- `POST /api/v1/users/login` - Authenticate user and get JWT
- `GET /api/v1/users/profile` - Get authenticated user's profile
- `PUT /api/v1/users/profile` - Update user profile
- `GET /api/v1/users/:id` - Get user by ID (public, for profile viewing)

**Database**: `userdb` (MongoDB on port 27017)

**Dependencies**: None (independent service)

---

### 2. Post Service (Port 3002)

**Purpose**: Manages blog posts including creation, editing, deletion, and retrieval.

**Key Responsibilities**:
- Post CRUD operations
- Image upload handling
- Post status management (draft/published)
- Post filtering and pagination
- Like/unlike functionality
- View counting

**Endpoints**:
- `GET /api/v1/posts` - List posts (with pagination, sorting, filtering)
- `GET /api/v1/posts/:id` - Get post by ID
- `POST /api/v1/posts` - Create new post (auth required)
- `PUT /api/v1/posts/:id` - Update post (auth required, owner/admin only)
- `DELETE /api/v1/posts/:id` - Delete post (auth required, owner/admin only)
- `POST /api/v1/posts/:id/like` - Like a post
- `POST /api/v1/posts/:id/unlike` - Unlike a post

**Database**: `postdb` (MongoDB on port 27018)

**Dependencies**: 
- User Service (for user verification)
- File system (for image uploads)

**Special Features**:
- **Draft Posts**: Posts can be saved as drafts, only visible to the author
- **Image Upload**: Supports image uploads with Multer
- **Tag System**: Posts can have multiple tags
- **Excerpt Generation**: Automatic excerpt generation from content

---

### 3. Comment Service (Port 3003)

**Purpose**: Handles comments on blog posts.

**Key Responsibilities**:
- Comment CRUD operations
- Comment validation
- Comment pagination
- Comment deletion (author or admin only)

**Endpoints**:
- `GET /api/v1/posts/:postId/comments` - Get comments for a post
- `POST /api/v1/posts/:postId/comments` - Create comment (auth required)
- `DELETE /api/v1/posts/:postId/comments/:id` - Delete comment (auth required, owner/admin only)

**Database**: `commentdb` (MongoDB on port 27019)

**Dependencies**:
- User Service (for user verification)
- Post Service (for post verification)

---

### 4. API Gateway (Port 3000)

**Purpose**: Single entry point for all client requests, handles routing, authentication, and cross-cutting concerns.

**Key Responsibilities**:
- Request routing to appropriate services
- JWT token validation
- Rate limiting
- CORS handling
- Request/response logging
- Health check aggregation
- Static file serving (for uploaded images)

**Routing Rules**:
- `/api/v1/users/*` → User Service
- `/api/v1/posts/*` → Post Service
- `/api/v1/posts/:postId/comments/*` → Comment Service
- `/uploads/*` → Post Service (for image serving)
- `/health` → Gateway health check
- `/metrics` → Gateway metrics

**Security Features**:
- JWT validation on protected routes
- Rate limiting (200 requests per 15 minutes per IP)
- CORS configuration
- Helmet.js security headers

---

### 5. Frontend (Port 3004)

**Purpose**: User interface for the blogging platform.

**Key Features**:
- User authentication (login/register)
- Post listing with pagination and sorting
- Post creation and editing
- Post detail view with comments
- User profiles (own and others)
- Image upload and display
- Draft post management
- Real-time updates with React Query

**Pages**:
- **Home** (`/`): List of all published posts
- **Post Detail** (`/posts/:id`): View single post with comments
- **Create Post** (`/posts/create`): Create new post
- **Edit Post** (`/posts/:id/edit`): Edit existing post
- **Profile** (`/profile`): User's own profile
- **User Profile** (`/users/:userId`): View other user's profile
- **Login** (`/login`): User login
- **Register** (`/register`): User registration

**State Management**:
- React Query for server state
- React Context for authentication state
- Local state for form inputs

---

## Database Schema

### User Model (`userdb.users`)

```javascript
{
  username: String (required, unique, 3-30 chars),
  email: String (required, unique, valid email),
  password: String (required, min 6 chars, hashed),
  fullName: String (optional, max 100 chars),
  bio: String (optional, max 500 chars),
  avatar: String (optional, URL),
  role: String (enum: ['user', 'admin'], default: 'user'),
  isActive: Boolean (default: true),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**:
- `email` (unique)
- `username` (unique)

---

### Post Model (`postdb.posts`)

```javascript
{
  title: String (required, max 200 chars),
  content: String (required, max 10000 chars),
  authorId: String (required, indexed),
  authorUsername: String (required),
  slug: String (unique, indexed),
  excerpt: String (optional, max 500 chars),
  tags: [String] (array of lowercase strings),
  status: String (enum: ['draft', 'published'], default: 'published'),
  likes: Number (default: 0),
  likedBy: [String] (array of userIds, indexed),
  views: Number (default: 0),
  image: String (optional, file path),
  isActive: Boolean (default: true),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**:
- `authorId + createdAt` (compound)
- `status + createdAt` (compound)
- `tags`
- `slug` (unique)

**Special Features**:
- **Slug Generation**: Auto-generated from title + timestamp
- **Excerpt Generation**: Auto-generated from content if not provided
- **Draft Status**: Draft posts are only visible to their authors

---

### Comment Model (`commentdb.comments`)

```javascript
{
  postId: String (required, indexed),
  authorId: String (required, indexed),
  authorUsername: String (required),
  content: String (required, max 1000 chars),
  isActive: Boolean (default: true),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**:
- `postId + createdAt` (compound)
- `authorId`

---

## API Endpoints

### Base URL
All endpoints are accessed through the API Gateway: `http://localhost:3000/api/v1`

### Authentication
Protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

---

### User Service Endpoints

#### Register User
```http
POST /api/v1/users/register
Content-Type: application/json

{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "password123",
  "fullName": "John Doe" (optional)
}
```

**Response**:
```json
{
  "message": "User registered successfully",
  "user": {
    "id": "...",
    "username": "johndoe",
    "email": "john@example.com"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### Login
```http
POST /api/v1/users/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response**: Same as register

#### Get Profile (Authenticated)
```http
GET /api/v1/users/profile
Authorization: Bearer <token>
```

**Response**:
```json
{
  "user": {
    "_id": "...",
    "username": "johndoe",
    "email": "john@example.com",
    "fullName": "John Doe",
    "bio": "My bio",
    "avatar": "https://...",
    "role": "user"
  }
}
```

#### Update Profile
```http
PUT /api/v1/users/profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "fullName": "John Updated",
  "bio": "Updated bio",
  "avatar": "https://..."
}
```

#### Get User by ID (Public)
```http
GET /api/v1/users/:id
```

---

### Post Service Endpoints

#### List Posts
```http
GET /api/v1/posts?page=1&limit=10&sort=createdAt&order=desc&authorId=...&status=published&tags=tech,web
```

**Query Parameters**:
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10, max: 100)
- `sort`: Sort field (`createdAt`, `views`, `likes`)
- `order`: Sort order (`asc`, `desc`)
- `authorId`: Filter by author
- `status`: Filter by status (`draft`, `published`)
- `tags`: Comma-separated tags

**Response**:
```json
{
  "posts": [
    {
      "_id": "...",
      "title": "My Post",
      "content": "...",
      "authorId": "...",
      "authorUsername": "johndoe",
      "tags": ["tech"],
      "status": "published",
      "likes": 5,
      "views": 100,
      "image": "/uploads/image.jpg",
      "commentCount": 3,
      "createdAt": "..."
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "pages": 5
  }
}
```

#### Get Post by ID
```http
GET /api/v1/posts/:id
```

**Note**: Draft posts are only accessible by their authors.

#### Create Post
```http
POST /api/v1/posts
Authorization: Bearer <token>
Content-Type: multipart/form-data (if image) OR application/json

{
  "title": "My New Post",
  "content": "Post content...",
  "tags": ["tech", "web"],
  "status": "published" (or "draft"),
  "excerpt": "Short excerpt" (optional),
  "image": <file> (optional)
}
```

#### Update Post
```http
PUT /api/v1/posts/:id
Authorization: Bearer <token>
Content-Type: multipart/form-data (if image) OR application/json
```

#### Delete Post
```http
DELETE /api/v1/posts/:id
Authorization: Bearer <token>
```

#### Like Post
```http
POST /api/v1/posts/:id/like
Authorization: Bearer <token>
```

#### Unlike Post
```http
POST /api/v1/posts/:id/unlike
Authorization: Bearer <token>
```

---

### Comment Service Endpoints

#### Get Comments
```http
GET /api/v1/posts/:postId/comments?page=1&limit=10
```

**Response**:
```json
{
  "comments": [
    {
      "_id": "...",
      "postId": "...",
      "authorId": "...",
      "authorUsername": "johndoe",
      "content": "Great post!",
      "createdAt": "..."
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "pages": 3
  }
}
```

#### Create Comment
```http
POST /api/v1/posts/:postId/comments
Authorization: Bearer <token>
Content-Type: application/json

{
  "content": "This is a comment"
}
```

#### Delete Comment
```http
DELETE /api/v1/posts/:postId/comments/:id
Authorization: Bearer <token>
```

---

## Frontend Features

### Authentication
- **Login**: Email and password authentication
- **Registration**: Username, email, password, optional full name
- **Token Management**: JWT stored in localStorage
- **Auto-logout**: On token expiration
- **Protected Routes**: Automatic redirect to login if not authenticated

### Post Management
- **Create Post**: 
  - Title, content, tags, excerpt
  - Image upload with preview
  - Draft/published status selection
  - Rich text editor
- **Edit Post**: 
  - Update all post fields
  - Replace or remove image
  - Change status
- **Delete Post**: 
  - Confirmation dialog
  - Only owner or admin can delete
- **View Post**: 
  - Full post content
  - Image display with lightbox (click to view full size)
  - Author information
  - Like/unlike functionality
  - Comments section

### Post Listing
- **Home Page**: 
  - All published posts
  - Pagination
  - Sorting (date, views, likes)
  - Order (ascending/descending)
  - Refresh button
  - Draft badge for own drafts
- **User Profile**: 
  - All user's posts (including drafts)
  - Clickable post titles
  - Delete functionality

### Comments
- **View Comments**: 
  - Paginated comment list
  - Author information
  - Timestamps
- **Create Comment**: 
  - Text input
  - Requires authentication
- **Delete Comment**: 
  - Only author or admin can delete
  - Confirmation dialog

### User Profiles
- **Own Profile**: 
  - View and edit profile
  - Avatar URL input
  - Bio editing
  - List of own posts
  - Post management
- **Other Users' Profiles**: 
  - View user information
  - Avatar display
  - Bio display
  - List of published posts (drafts hidden)
  - Clickable post titles

### Image Features
- **Upload**: 
  - File selection
  - Image preview before upload
  - Validation (file type, size)
  - Progress indication
- **Display**: 
  - Thumbnail in post cards
  - Full image in post detail
  - Lightbox modal (click to view full size)
  - Error handling for broken images

### UI/UX Features
- **Responsive Design**: Works on desktop and mobile
- **Loading States**: Loading indicators during API calls
- **Error Handling**: User-friendly error messages
- **Optimistic Updates**: Immediate UI updates with React Query
- **Draft Badges**: Clear indication of draft posts
- **Refresh Button**: Manual refresh without page reload

---

## Authentication & Authorization

### JWT Token Flow

1. **Registration/Login**: User Service generates JWT token
2. **Token Storage**: Frontend stores token in localStorage
3. **Request Headers**: Frontend includes token in Authorization header
4. **Gateway Validation**: API Gateway validates token
5. **Service Access**: Services receive user info from Gateway

### Token Structure

```json
{
  "userId": "user_id_here",
  "username": "johndoe",
  "email": "john@example.com",
  "role": "user",
  "iat": 1234567890,
  "exp": 1234654290
}
```

### Authorization Rules

- **Public Routes**: 
  - Register, Login
  - List posts
  - Get post by ID (published only)
  - Get comments
  - Get user by ID

- **Authenticated Routes**: 
  - Create/Update/Delete posts (owner or admin)
  - Create/Delete comments (owner or admin)
  - Update profile
  - View own profile

- **Draft Posts**: 
  - Only visible to post author
  - Not shown in public listings
  - Accessible via direct URL only by author

### Role-Based Access

- **User Role**: 
  - Can manage own content
  - Can view all published content
  - Cannot access admin features

- **Admin Role**: 
  - All user permissions
  - Can edit/delete any post or comment
  - Can manage any user

---

## File Upload System

### Image Upload Flow

1. **Frontend**: User selects image file
2. **Validation**: Client-side validation (file type, size)
3. **FormData**: Image sent as multipart/form-data
4. **Post Service**: Multer middleware handles upload
5. **Storage**: Image saved to `/app/uploads` directory
6. **Database**: File path stored in post document
7. **Serving**: Images served via Nginx and Gateway

### Upload Configuration

- **Storage**: Disk storage (Docker volume)
- **File Naming**: `image-{timestamp}-{random}.{ext}`
- **Size Limit**: 5MB per image
- **Allowed Types**: All image MIME types (`image/*`)
- **Destination**: `/app/uploads` (persisted via Docker volume)

### Image Serving

- **Path**: `/uploads/{filename}`
- **Routing**: 
  - Frontend → Nginx → Gateway → Post Service
- **CORS**: Configured for cross-origin image requests
- **Error Handling**: Broken images hidden automatically

---

## Setup & Installation

### Prerequisites

- **Docker** and **Docker Compose** installed
- **Node.js 18+** (optional, for local development)
- **Git** (for cloning repository)

### Quick Start

1. **Clone/Navigate to project directory**

2. **Start all services**:
   ```bash
   docker-compose up --build
   ```

3. **Wait for services to be healthy** (check with `docker-compose ps`)

4. **Access the application**:
   - Frontend: http://localhost:3004
   - API Gateway: http://localhost:3000

5. **Seed database** (optional):
   ```bash
   docker-compose exec api-gateway node /app/scripts/seed.js
   ```

### Environment Variables

All environment variables are set in `docker-compose.yml`. For local development, create `.env` files in each service directory.

### Docker Volumes

- `user-db-data`: User service MongoDB data
- `post-db-data`: Post service MongoDB data
- `comment-db-data`: Comment service MongoDB data
- `post-uploads`: Uploaded images

### Health Checks

All services have health check endpoints:
- Gateway: `http://localhost:3000/health`
- User Service: `http://localhost:3001/health`
- Post Service: `http://localhost:3002/health`
- Comment Service: `http://localhost:3003/health`

---

## Development Workflow

### Running Services Locally

1. **Start MongoDB containers**:
   ```bash
   docker-compose up mongodb-user mongodb-post mongodb-comment
   ```

2. **Install dependencies**:
   ```bash
   npm install
   cd services/user-service && npm install
   cd ../post-service && npm install
   cd ../comment-service && npm install
   cd ../../gateway && npm install
   cd ../frontend && npm install
   ```

3. **Start services** (in separate terminals):
   ```bash
   # Terminal 1: User Service
   cd services/user-service && npm run dev
   
   # Terminal 2: Post Service
   cd services/post-service && npm run dev
   
   # Terminal 3: Comment Service
   cd services/comment-service && npm run dev
   
   # Terminal 4: Gateway
   cd gateway && npm run dev
   
   # Terminal 5: Frontend
   cd frontend && npm run dev
   ```

### Code Structure Guidelines

- **Services**: Independent, communicate via HTTP
- **Controllers**: Handle request/response logic
- **Models**: Define database schemas
- **Middleware**: Reusable request processing
- **Routes**: Define API endpoints
- **Utils**: Helper functions and utilities

### Logging

All services use Winston for structured logging:
- **Levels**: error, warn, info, debug
- **Format**: JSON
- **Request IDs**: Correlation IDs for request tracing

### Error Handling

- **Validation Errors**: 400 Bad Request
- **Authentication Errors**: 401 Unauthorized
- **Authorization Errors**: 403 Forbidden
- **Not Found**: 404 Not Found
- **Server Errors**: 500 Internal Server Error

---

## Deployment

### Production Considerations

1. **Environment Variables**:
   - Set strong `JWT_SECRET`
   - Configure production database URLs
   - Set appropriate CORS origins
   - Configure rate limits

2. **Security**:
   - Use HTTPS
   - Enable Helmet security headers
   - Set secure cookie flags
   - Implement proper CORS policies

3. **Scaling**:
   - Services can be scaled independently
   - Use load balancer for Gateway
   - Consider database replication
   - Use CDN for static assets

4. **Monitoring**:
   - Set up health check monitoring
   - Monitor service logs
   - Track API metrics
   - Set up alerts

### Docker Compose Production

Update `docker-compose.yml`:
- Remove port mappings (use reverse proxy)
- Set production environment variables
- Configure resource limits
- Set up logging drivers

---

## Testing

### Smoke Tests

Run basic functionality tests:
```bash
npm run test:smoke
# or
node tests/smoke-tests.js
```

Tests include:
- Service health checks
- User registration/login
- Post creation/retrieval
- Comment creation
- Authentication flow

### Load Tests

Test system performance:
```bash
npm run test:load
# or
node tests/load-tests.js
```

### Manual Testing

1. **User Registration**: Create new account
2. **Login**: Authenticate with credentials
3. **Create Post**: Create post with/without image
4. **Edit Post**: Update post content
5. **Create Draft**: Save post as draft
6. **View Draft**: Verify draft is only visible to author
7. **Comment**: Add comment to post
8. **Delete Comment**: Remove own comment
9. **Profile**: Update profile with avatar
10. **User Profile**: View other user's profile

---

## Troubleshooting

### Services Not Starting

**Problem**: Docker containers fail to start

**Solutions**:
- Check Docker is running: `docker ps`
- Check port conflicts: `netstat -an | findstr :3000`
- View logs: `docker-compose logs <service-name>`
- Check health: `docker-compose ps`

### Database Connection Issues

**Problem**: Services can't connect to MongoDB

**Solutions**:
- Verify MongoDB containers are healthy: `docker-compose ps`
- Check network: `docker network inspect bloggingsite_blog-network`
- Verify connection strings in environment variables
- Check MongoDB logs: `docker-compose logs mongodb-user`

### Frontend Not Loading

**Problem**: Frontend shows errors or can't connect to API

**Solutions**:
- Verify Gateway is running: `curl http://localhost:3000/health`
- Check CORS settings in Gateway
- Verify `VITE_API_URL` in frontend
- Check browser console for errors
- Verify network connectivity

### Authentication Issues

**Problem**: Login fails or tokens rejected

**Solutions**:
- Ensure `JWT_SECRET` matches in Gateway and User Service
- Check token expiration settings
- Verify token in Authorization header
- Check token format: `Bearer <token>`
- Clear localStorage and re-login

### Image Upload Issues

**Problem**: Images not uploading or displaying

**Solutions**:
- Check file size (max 5MB)
- Verify file type (must be image)
- Check uploads volume: `docker volume inspect bloggingsite_post-uploads`
- Verify Nginx configuration
- Check Gateway routing for `/uploads`
- Verify CORS for image requests

### Draft Posts Visible to Others

**Problem**: Draft posts appear in public listings

**Solutions**:
- Verify `optionalAuthenticate` middleware is applied
- Check query filtering in `getPosts` controller
- Verify `status` field in post documents
- Check authentication token is being sent

---

## Future Enhancements

### Planned Features

1. **Search Functionality**:
   - Full-text search for posts
   - Tag-based filtering
   - Author search

2. **Rich Text Editor**:
   - Markdown support
   - WYSIWYG editor
   - Code syntax highlighting

3. **Social Features**:
   - Follow/unfollow users
   - Post sharing
   - Notifications

4. **Advanced Commenting**:
   - Nested comments (replies)
   - Comment editing
   - Comment reactions

5. **Analytics**:
   - Post view analytics
   - User engagement metrics
   - Popular posts dashboard

6. **Email Notifications**:
   - New comment notifications
   - Post update notifications
   - Welcome emails

7. **File Management**:
   - Multiple images per post
   - Image gallery
   - File attachments

8. **Performance**:
   - Redis caching
   - CDN integration
   - Database indexing optimization

9. **Security**:
   - Two-factor authentication
   - OAuth integration
   - Rate limiting per user

10. **Mobile App**:
    - React Native app
    - Push notifications
    - Offline support

---

## Conclusion

This microservices blogging platform demonstrates modern software architecture principles including service decomposition, independent databases, API gateway pattern, and containerization. The platform is scalable, maintainable, and ready for production deployment with proper configuration.

For questions or issues, refer to the troubleshooting section or check service logs for detailed error information.

---

**Last Updated**: November 2025
**Version**: 1.0.0
**Maintainer**: Development Team

