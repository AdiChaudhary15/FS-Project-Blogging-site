Write-Host "=== Testing Blogging API with PowerShell ===" -ForegroundColor Cyan
Write-Host ""

# Step 1: Register a new user
Write-Host "Step 1: Registering a new user..." -ForegroundColor Yellow
$timestamp = Get-Date -Format "yyyyMMddHHmmss"
$registerBody = @{
    username = "testuser$timestamp"
    email = "test$timestamp@example.com"
    password = "test123"
    fullName = "Test User"
} | ConvertTo-Json

try {
    $registerResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/users/register" `
        -Method POST `
        -Headers @{"Content-Type"="application/json"} `
        -Body $registerBody
    
    $registerData = $registerResponse.Content | ConvertFrom-Json
    Write-Host "✓ User registered successfully" -ForegroundColor Green
    Write-Host "User ID: $($registerData.user._id)" -ForegroundColor Cyan
    Write-Host "Username: $($registerData.user.username)" -ForegroundColor Cyan
    $token = $registerData.token
    Write-Host "Token: $($token.Substring(0, 50))..." -ForegroundColor Cyan
    Write-Host ""
} catch {
    Write-Host "✗ Registration failed!" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}

# Step 2: Get user profile
Write-Host "Step 2: Getting user profile..." -ForegroundColor Yellow
try {
    $profileResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/users/profile" `
        -Method GET `
        -Headers @{"Authorization"="Bearer $token"}
    
    $profileData = $profileResponse.Content | ConvertFrom-Json
    Write-Host "✓ Profile retrieved successfully" -ForegroundColor Green
    Write-Host "Email: $($profileData.user.email)" -ForegroundColor Cyan
    Write-Host ""
} catch {
    Write-Host "✗ Get profile failed!" -ForegroundColor Red
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $responseBody = $reader.ReadToEnd()
        Write-Host "Response: $responseBody" -ForegroundColor Red
    } else {
        Write-Host $_.Exception.Message -ForegroundColor Red
    }
    exit 1
}

# Step 3: Create a post
Write-Host "Step 3: Creating a new post..." -ForegroundColor Yellow
$postBody = @{
    title = "Test Post from PowerShell"
    content = "This is a test post created using PowerShell/curl to verify the API is working correctly."
    tags = @("test", "powershell", "api")
    status = "published"
} | ConvertTo-Json

try {
    $postResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/posts" `
        -Method POST `
        -Headers @{"Authorization"="Bearer $token"; "Content-Type"="application/json"} `
        -Body $postBody
    
    $postData = $postResponse.Content | ConvertFrom-Json
    Write-Host "✓ Post created successfully" -ForegroundColor Green
    Write-Host "Post ID: $($postData.post._id)" -ForegroundColor Cyan
    Write-Host "Title: $($postData.post.title)" -ForegroundColor Cyan
    $postId = $postData.post._id
    Write-Host ""
} catch {
    Write-Host "✗ Create post failed!" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $responseBody = $reader.ReadToEnd()
        Write-Host "Response: $responseBody" -ForegroundColor Red
    }
    exit 1
}

# Step 4: Get the created post
Write-Host "Step 4: Retrieving the created post..." -ForegroundColor Yellow
try {
    $getPostResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/posts/$postId" `
        -Method GET
    
    $getPostData = $getPostResponse.Content | ConvertFrom-Json
    Write-Host "✓ Post retrieved successfully" -ForegroundColor Green
    Write-Host "Views: $($getPostData.post.views)" -ForegroundColor Cyan
    Write-Host "Likes: $($getPostData.post.likes)" -ForegroundColor Cyan
    Write-Host ""
} catch {
    Write-Host "✗ Get post failed!" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}

# Step 5: Get all posts
Write-Host "Step 5: Getting all posts..." -ForegroundColor Yellow
try {
    $allPostsResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/posts?page=1&limit=10" `
        -Method GET
    
    $allPostsData = $allPostsResponse.Content | ConvertFrom-Json
    Write-Host "✓ Posts retrieved successfully" -ForegroundColor Green
    Write-Host "Total posts: $($allPostsData.pagination.total)" -ForegroundColor Cyan
    Write-Host "Posts in this page: $($allPostsData.posts.Count)" -ForegroundColor Cyan
    Write-Host ""
} catch {
    Write-Host "✗ Get all posts failed!" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}

# Step 6: Test login
Write-Host "Step 6: Testing login..." -ForegroundColor Yellow
$loginBody = @{
    email = "test$timestamp@example.com"
    password = "test123"
} | ConvertTo-Json

try {
    $loginResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/users/login" `
        -Method POST `
        -Headers @{"Content-Type"="application/json"} `
        -Body $loginBody
    
    $loginData = $loginResponse.Content | ConvertFrom-Json
    Write-Host "✓ Login successful" -ForegroundColor Green
    Write-Host "Logged in as: $($loginData.user.username)" -ForegroundColor Cyan
    Write-Host ""
} catch {
    Write-Host "✗ Login failed!" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}

Write-Host "=== All Tests Passed! ===" -ForegroundColor Green
Write-Host ""
Write-Host "Summary:" -ForegroundColor Cyan
Write-Host "- User registered and logged in" -ForegroundColor White
Write-Host "- Post created: $postId" -ForegroundColor White
Write-Host "- All API endpoints working correctly" -ForegroundColor White

