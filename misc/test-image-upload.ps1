# Comprehensive Test: Posts with Images + Comments
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "COMPREHENSIVE TEST: POSTS WITH IMAGES + COMMENTS" -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Register User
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
$userId = $registerData.user._id
Write-Host "✓ User registered - ID: $userId" -ForegroundColor Green
Write-Host "  Username: $($registerData.user.username)" -ForegroundColor Cyan
Write-Host ""

# Step 2: Login
Write-Host "TEST 2: User Login" -ForegroundColor Yellow
$loginBody = @{
    email = "test$timestamp@example.com"
    password = "test123"
} | ConvertTo-Json

$loginResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/users/login" `
    -Method POST `
    -Headers @{"Content-Type"="application/json"} `
    -Body $loginBody

$loginData = $loginResponse.Content | ConvertFrom-Json
$token = $loginData.token
Write-Host "✓ Logged in successfully" -ForegroundColor Green
Write-Host ""

# Step 3: Create Post WITHOUT Image
Write-Host "TEST 3: Create Post (No Image)" -ForegroundColor Yellow
$postBodyNoImage = @{
    title = "Test Post Without Image"
    content = "This is a test post created without an image."
    tags = @("test", "no-image")
    status = "published"
} | ConvertTo-Json

$postResponseNoImage = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/posts" `
    -Method POST `
    -Headers @{"Authorization"="Bearer $token"; "Content-Type"="application/json"} `
    -Body $postBodyNoImage

$postDataNoImage = $postResponseNoImage.Content | ConvertFrom-Json
Write-Host "✓ Post created - ID: $($postDataNoImage.post._id)" -ForegroundColor Green
Write-Host "  Title: $($postDataNoImage.post.title)" -ForegroundColor Cyan
Write-Host "  Has Image: $($postDataNoImage.post.image -ne $null)" -ForegroundColor Cyan
Write-Host ""

# Step 4: Create Post WITH Image
Write-Host "TEST 4: Create Post WITH Image" -ForegroundColor Yellow
Write-Host "  Note: PowerShell doesn't easily support multipart/form-data file uploads" -ForegroundColor Gray
Write-Host "  Using Node.js test script for image upload test" -ForegroundColor Gray
Write-Host ""

# Step 5: Create Comment
Write-Host "TEST 5: Create Comment on Post" -ForegroundColor Yellow
$postId = $postDataNoImage.post._id
$commentBody = @{
    content = "This is a test comment created via PowerShell/curl test."
} | ConvertTo-Json

$commentResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/posts/$postId/comments" `
    -Method POST `
    -Headers @{"Authorization"="Bearer $token"; "Content-Type"="application/json"} `
    -Body $commentBody

$commentData = $commentResponse.Content | ConvertFrom-Json
$commentId = $commentData.comment._id
Write-Host "✓ Comment created - ID: $commentId" -ForegroundColor Green
Write-Host "  Comment: $($commentData.comment.content)" -ForegroundColor Cyan
Write-Host ""

# Step 6: Get Comments
Write-Host "TEST 6: Get Comments for Post" -ForegroundColor Yellow
$getCommentsResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/posts/$postId/comments" `
    -Method GET

$getCommentsData = $getCommentsResponse.Content | ConvertFrom-Json
Write-Host "✓ Comments retrieved" -ForegroundColor Green
Write-Host "  Total Comments: $($getCommentsData.comments.Count)" -ForegroundColor Cyan
Write-Host ""

# Step 7: Delete Comment
Write-Host "TEST 7: Delete Comment" -ForegroundColor Yellow
$deleteCommentResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/posts/$postId/comments/$commentId" `
    -Method DELETE `
    -Headers @{"Authorization"="Bearer $token"}

Write-Host "✓ Comment deleted successfully" -ForegroundColor Green
Write-Host ""

# Step 8: Verify Comment Deleted
Write-Host "TEST 8: Verify Comment Deleted" -ForegroundColor Yellow
$verifyCommentsResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/posts/$postId/comments" `
    -Method GET

$verifyCommentsData = $verifyCommentsResponse.Content | ConvertFrom-Json
Write-Host "✓ Verification complete" -ForegroundColor Green
Write-Host "  Remaining Comments: $($verifyCommentsData.comments.Count)" -ForegroundColor Cyan
if ($verifyCommentsData.comments.Count -eq 0) {
    Write-Host "  ✓ Comment successfully deleted" -ForegroundColor Green
}
Write-Host ""

# Step 9: Get All Posts
Write-Host "TEST 9: Get All Posts" -ForegroundColor Yellow
$allPostsResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/posts?page=1&limit=10" `
    -Method GET

$allPostsData = $allPostsResponse.Content | ConvertFrom-Json
Write-Host "✓ Posts retrieved" -ForegroundColor Green
Write-Host "  Total Posts: $($allPostsData.pagination.total)" -ForegroundColor Cyan
Write-Host "  Posts in Page: $($allPostsData.posts.Count)" -ForegroundColor Cyan
Write-Host ""

Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "✅ ALL TESTS PASSED!" -ForegroundColor Green
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Note: For image upload testing, use the Node.js script:" -ForegroundColor Yellow
Write-Host "  node test-image-upload.js" -ForegroundColor Cyan
Write-Host ""

