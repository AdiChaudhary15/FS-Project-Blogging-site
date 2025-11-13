# Quick Start Guide

## 📋 Quick Summary

**What you need:**
- ✅ Docker and Docker Compose installed
- ✅ That's it! No MongoDB installation needed

**What to run:**
1. `docker-compose up --build -d` (from project root)
2. Wait for services to be healthy: `docker-compose ps`
3. Open http://localhost:3004 in your browser
4. Register a new account and start using!

---

## 🚀 Fastest Way to Run

**You don't need to install MongoDB separately!** Docker Compose handles everything.

### Step 1: Make sure Docker is running
```bash
docker --version
docker-compose --version
```

### Step 2: From the project root directory, start everything
```bash
# Build and start all services (this will take a few minutes the first time)
docker-compose up --build -d

# Check status (wait until all services show as "healthy")
docker-compose ps
```

**Wait for all services to be healthy** (this may take 1-2 minutes). You'll see:
- ✅ All MongoDB instances: `healthy`
- ✅ All services: `healthy`
- ✅ API Gateway: `healthy`

This will:
- ✅ Start 3 MongoDB instances (one for each service)
- ✅ Start User Service
- ✅ Start Post Service  
- ✅ Start Comment Service
- ✅ Start API Gateway
- ✅ Start Frontend

### Step 3: Seed the database (optional - skip if having issues)

**Note:** The seed script may have connection issues. You can skip this step and register manually through the frontend (recommended).

If you want to try seeding:

```bash
# Make sure you have axios installed in the root directory
npm install

# Then run the seed script
node scripts/seed.js
```

**If the seed script fails:** Don't worry! Just skip this step and register manually through the frontend at http://localhost:3004 - it's easier and more reliable.

### Step 4: Access the application

Once all services are healthy, access:

- **Frontend**: http://localhost:3004 (Main application)
- **API Gateway**: http://localhost:3000 (API endpoint)
- **Health Check**: http://localhost:3000/health (Check all services)

### Step 5: Create your first account (Recommended)

**This is the easiest way to get started!**

1. Go to http://localhost:3004
2. Click "Register" 
3. Create your account:
   - Username: (choose any, min 3 characters)
   - Email: (your email)
   - Password: (at least 6 characters)
   - Full Name: (optional)
4. Click "Register"
5. You'll be automatically logged in - start creating posts!

**Note:** If you successfully ran the seed script, you can also login with:
- **Admin**: `admin@example.com` / `admin123`
- **User**: `john@example.com` / `password123`

## 🛑 Stop Services

```bash
docker-compose down
```

## 📊 Check Service Status

```bash
docker-compose ps
```

## 📝 View Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f user-service
docker-compose logs -f api-gateway
```

## ❓ Troubleshooting

### Port already in use?
```bash
# Check what's using the port
netstat -ano | findstr :3000  # Windows
lsof -i :3000                  # Mac/Linux

# Or change ports in docker-compose.yml
```

### Services won't start?
```bash
# Check logs
docker-compose logs

# Restart everything
docker-compose down
docker-compose up --build
```

### Database connection errors?
- Wait a bit longer - MongoDB takes time to initialize
- Check MongoDB containers are running: `docker-compose ps`
- Check logs: `docker-compose logs mongodb-user`

## 🧪 Run Tests (Optional)

```bash
# Make sure axios is installed
npm install

# Smoke tests
node tests/smoke-tests.js

# Load tests
node tests/load-tests.js
```

## 📚 More Information

See `SETUP.md` for detailed setup instructions and `README.md` for architecture overview.

