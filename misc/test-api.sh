#!/bin/bash

echo "=== Testing Blogging API ==="
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

API_URL="http://localhost:3000/api/v1"

echo -e "${BLUE}Step 1: Register a new user${NC}"
REGISTER_RESPONSE=$(curl -s -X POST "${API_URL}/users/register" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser'$(date +%s)'",
    "email": "test'$(date +%s)'@example.com",
    "password": "test123",
    "fullName": "Test User"
  }')

echo "$REGISTER_RESPONSE" | python -m json.tool 2>/dev/null || echo "$REGISTER_RESPONSE"
echo ""

# Extract token from response
TOKEN=$(echo "$REGISTER_RESPONSE" | grep -o '"token":"[^"]*' | cut -d'"' -f4)

if [ -z "$TOKEN" ]; then
  echo -e "${RED}Failed to register user or get token${NC}"
  exit 1
fi

echo -e "${GREEN}✓ User registered successfully${NC}"
echo -e "${BLUE}Token: ${TOKEN:0:50}...${NC}"
echo ""

echo -e "${BLUE}Step 2: Get user profile${NC}"
PROFILE_RESPONSE=$(curl -s -X GET "${API_URL}/users/profile" \
  -H "Authorization: Bearer ${TOKEN}")

echo "$PROFILE_RESPONSE" | python -m json.tool 2>/dev/null || echo "$PROFILE_RESPONSE"
echo ""

# Extract user ID
USER_ID=$(echo "$PROFILE_RESPONSE" | grep -o '"_id":"[^"]*' | cut -d'"' -f4)

echo -e "${BLUE}Step 3: Create a new post${NC}"
POST_RESPONSE=$(curl -s -X POST "${API_URL}/posts" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Post from API",
    "content": "This is a test post created using curl to verify the API is working correctly.",
    "tags": ["test", "api", "verification"],
    "status": "published"
  }')

echo "$POST_RESPONSE" | python -m json.tool 2>/dev/null || echo "$POST_RESPONSE"
echo ""

# Extract post ID
POST_ID=$(echo "$POST_RESPONSE" | grep -o '"_id":"[^"]*' | cut -d'"' -f4)

if [ -z "$POST_ID" ]; then
  echo -e "${RED}Failed to create post${NC}"
  exit 1
fi

echo -e "${GREEN}✓ Post created successfully${NC}"
echo -e "${BLUE}Post ID: ${POST_ID}${NC}"
echo ""

echo -e "${BLUE}Step 4: Get the created post${NC}"
GET_POST_RESPONSE=$(curl -s -X GET "${API_URL}/posts/${POST_ID}")

echo "$GET_POST_RESPONSE" | python -m json.tool 2>/dev/null || echo "$GET_POST_RESPONSE"
echo ""

echo -e "${GREEN}=== Test Complete ===${NC}"

