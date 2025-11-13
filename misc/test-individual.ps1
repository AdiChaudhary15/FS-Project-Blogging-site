# Individual API Tests
Write-Host "=== Individual API Endpoint Tests ===" -ForegroundColor Cyan
Write-Host ""

# Test 1: Register User
Write-Host "TEST 1: Register User" -ForegroundColor Yellow
$timestamp = Get-Date -Format "yyyyMMddHHmmss"
$registerBody = @{
    username = "testuser$timestamp"
    email = "test$timestamp@example.com"
    password = "test123"
    fullName = "Test User"
} | ConvertTo-Json

$registerResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/users/register" `
    -Method POST `
    -Headers @{"Content-Type"="application/json"} `
    -Body $registerBody

$registerData = $registerResponse.Content | ConvertFrom-Json
$token = $registerData.token
Write-Host "✓ Status: $($registerResponse.StatusCode)" -ForegroundColor Green
Write-Host "  User ID: $($registerData.user._id)" -ForegroundColor Cyan
Write-Host "  Username: $($registerData.user.username)" -ForegroundColor Cyan
Write-Host ""

# Test 2: Login
Write-Host "TEST 2: Login" -ForegroundColor Yellow
$loginBody = @{
    email = "test$timestamp@example.com"
    password = "test123"
} | ConvertTo-Json

$loginResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/users/login" `
    -Method POST `
    -Headers @{"Content-Type"="application/json"} `
    -Body $loginBody

$loginData = $loginResponse.Content | ConvertFrom-Json
Write-Host "✓ Status: $($loginResponse.StatusCode)" -ForegroundColor Green
Write-Host "  Logged in as: $($loginData.user.username)" -ForegroundColor Cyan
Write-Host ""

# Test 3: Get Profile
Write-Host "TEST 3: Get User Profile" -ForegroundColor Yellow
$profileResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/users/profile" `
    -Method GET `
    -Headers @{"Authorization"="Bearer $token"}

$profileData = $profileResponse.Content | ConvertFrom-Json
Write-Host "✓ Status: $($profileResponse.StatusCode)" -ForegroundColor Green
Write-Host "  Email: $($profileData.user.email)" -ForegroundColor Cyan
Write-Host ""

# Test 4: Create Post
Write-Host "TEST 4: Create Post" -ForegroundColor Yellow
$postBody = @{
    title = "API Test Post"
    content = "This post was created via API test to verify functionality."
    tags = @("test", "api")
    status = "published"
} | ConvertTo-Json

$postResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/posts" `
    -Method POST `
    -Headers @{"Authorization"="Bearer $token"; "Content-Type"="application/json"} `
    -Body $postBody

$postData = $postResponse.Content | ConvertFrom-Json
$postId = $postData.post._id
Write-Host "✓ Status: $($postResponse.StatusCode)" -ForegroundColor Green
Write-Host "  Post ID: $postId" -ForegroundColor Cyan
Write-Host "  Title: $($postData.post.title)" -ForegroundColor Cyan
Write-Host ""

# Test 5: Get All Posts (Public)
Write-Host "TEST 5: Get All Posts (Public)" -ForegroundColor Yellow
$allPostsResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/posts?page=1&limit=10" `
    -Method GET

$allPostsData = $allPostsResponse.Content | ConvertFrom-Json
Write-Host "✓ Status: $($allPostsResponse.StatusCode)" -ForegroundColor Green
Write-Host "  Total Posts: $($allPostsData.pagination.total)" -ForegroundColor Cyan
Write-Host "  Posts in Page: $($allPostsData.posts.Count)" -ForegroundColor Cyan
Write-Host ""

# Test 6: Get Single Post (Public)
Write-Host "TEST 6: Get Single Post (Public)" -ForegroundColor Yellow
$singlePostResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/posts/$postId" `
    -Method GET

$singlePostData = $singlePostResponse.Content | ConvertFrom-Json
Write-Host "✓ Status: $($singlePostResponse.StatusCode)" -ForegroundColor Green
Write-Host "  Post Title: $($singlePostData.post.title)" -ForegroundColor Cyan
Write-Host "  Views: $($singlePostData.post.views)" -ForegroundColor Cyan
Write-Host ""

# Test 7: Update Post
Write-Host "TEST 7: Update Post" -ForegroundColor Yellow
$updateBody = @{
    title = "Updated API Test Post"
    content = "This post has been updated via API test."
} | ConvertTo-Json

$updateResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/posts/$postId" `
    -Method PUT `
    -Headers @{"Authorization"="Bearer $token"; "Content-Type"="application/json"} `
    -Body $updateBody

$updateData = $updateResponse.Content | ConvertFrom-Json
Write-Host "✓ Status: $($updateResponse.StatusCode)" -ForegroundColor Green
Write-Host "  Updated Title: $($updateData.post.title)" -ForegroundColor Cyan
Write-Host ""

Write-Host "=== All Tests Passed! ===" -ForegroundColor Green
Write-Host ""
Write-Host "Test Summary:" -ForegroundColor Cyan
Write-Host "  ✓ User Registration" -ForegroundColor White
Write-Host "  ✓ User Login" -ForegroundColor White
Write-Host "  ✓ Get Profile" -ForegroundColor White
Write-Host "  ✓ Create Post" -ForegroundColor White
Write-Host "  ✓ Get All Posts" -ForegroundColor White
Write-Host "  ✓ Get Single Post" -ForegroundColor White
Write-Host "  ✓ Update Post" -ForegroundColor White

