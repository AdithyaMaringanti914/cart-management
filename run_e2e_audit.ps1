$gatewayUrl = "http://localhost:8080"
$ErrorActionPreference = "Stop"

Write-Output "=========================================================="
Write-Output "   FRESHCART LOGISTICS — END-TO-END QA & INTEGRATION AUDIT "
Write-Output "=========================================================="

$testResults = [System.Collections.Generic.List[PSCustomObject]]::new()

function Record-Test($name, $passed, $details) {
    $status = if ($passed) { "PASS" } else { "FAIL" }
    Write-Output "[$status] $name : $details"
    $testResults.Add([PSCustomObject]@{
        Name = $name
        Status = $status
        Details = $details
    })
}

# 1. Gateway Health
try {
    $gwHealth = Invoke-RestMethod -Uri "$gatewayUrl/actuator/health" -Method Get
    Record-Test "Gateway Health Check" ($gwHealth.status -eq "UP") "Status is $($gwHealth.status)"
} catch {
    Record-Test "Gateway Health Check" $false $_.Exception.Message
}

# 2. Product Catalog, Search & Categories
try {
    $products = Invoke-RestMethod -Uri "$gatewayUrl/api/products" -Method Get
    Record-Test "Product Catalog Query" ($products.content.Count -eq 8) "Retrieved $($products.content.Count) products"

    $searchRes = Invoke-RestMethod -Uri "$gatewayUrl/api/products?search=Apples" -Method Get
    Record-Test "Product Search Query" ($searchRes.content.Count -gt 0) "Found $($searchRes.content.Count) matching products for 'Apples'"

    $categories = Invoke-RestMethod -Uri "$gatewayUrl/api/products/categories" -Method Get
    Record-Test "Product Categories Query" ($categories.Count -eq 4) "Retrieved categories: $($categories -join ', ')"
} catch {
    Record-Test "Product Catalog Operations" $false $_.Exception.Message
}

# 3. Customer Registration & Login
$testEmail = "qa_customer_" + (Get-Random -Minimum 10000 -Maximum 99999) + "@freshcart.com"
$testPassword = "QaPassword123!"
$testFullName = "QA Customer Tester"
$customerToken = $null
$customerId = $null

try {
    $regBody = @{
        fullName = $testFullName
        email = $testEmail
        password = $testPassword
    } | ConvertTo-Json
    $regRes = Invoke-RestMethod -Uri "$gatewayUrl/api/auth/register" -Method Post -Body $regBody -ContentType "application/json"
    Record-Test "Customer Registration" ($regRes.email -eq $testEmail) "Registered user: $($regRes.email) with role: $($regRes.role)"

    $loginBody = @{
        email = $testEmail
        password = $testPassword
    } | ConvertTo-Json
    $loginRes = Invoke-RestMethod -Uri "$gatewayUrl/api/auth/login" -Method Post -Body $loginBody -ContentType "application/json"
    $customerToken = $loginRes.accessToken
    $customerId = $loginRes.user.id
    Record-Test "Customer Login & JWT" ($customerToken -ne $null -and $customerId -ne $null) "JWT token received, User ID: $customerId"
} catch {
    Record-Test "Customer Authentication" $false $_.Exception.Message
}

$custHeaders = @{
    "Authorization" = "Bearer $customerToken"
    "Content-Type" = "application/json"
}

# 4. Profile Operations
try {
    $me = Invoke-RestMethod -Uri "$gatewayUrl/api/users/me" -Headers $custHeaders -Method Get
    Record-Test "Get User Profile" ($me.email -eq $testEmail) "Profile retrieved for $($me.fullName)"

    $updateProfileBody = @{
        fullName = "QA Senior Tester"
    } | ConvertTo-Json
    $updatedProfile = Invoke-RestMethod -Uri "$gatewayUrl/api/users/me" -Headers $custHeaders -Method Put -Body $updateProfileBody
    Record-Test "Update User Profile" ($updatedProfile.fullName -eq "QA Senior Tester") "Profile updated to $($updatedProfile.fullName)"
} catch {
    Record-Test "User Profile Operations" $false $_.Exception.Message
}

# 5. Inventory Query Before Order (using correct endpoint /api/inventory/{sku})
$testSku = "SKU-PROD-001"
$initialAvailableStock = 0
try {
    $inv = Invoke-RestMethod -Uri "$gatewayUrl/api/inventory/$testSku" -Headers $custHeaders -Method Get
    $initialAvailableStock = $inv.availableQuantity
    Record-Test "Inventory Query" ($inv.sku -eq $testSku) "SKU $testSku initial available stock: $initialAvailableStock"
} catch {
    Record-Test "Inventory Query" $false $_.Exception.Message
}

# 6. Shopping Cart Operations
try {
    # Clean cart initially
    Invoke-RestMethod -Uri "$gatewayUrl/api/cart" -Headers $custHeaders -Method Delete -ErrorAction SilentlyContinue

    # Add 2 units of SKU-PROD-001 (price: 4.99 each)
    $addItemBody = @{
        sku = $testSku
        quantity = 2
    } | ConvertTo-Json
    $cart = Invoke-RestMethod -Uri "$gatewayUrl/api/cart/items" -Headers $custHeaders -Method Post -Body $addItemBody
    $expectedTotal = [Math]::Round(2 * 4.99, 2)
    Record-Test "Cart Add Item" ($cart.items.Count -eq 1 -and $cart.items[0].quantity -eq 2) "Added 2 of $testSku, total amount: $($cart.totalAmount)"

    # Update to 4 units
    $updateBody = @{
        quantity = 4
    } | ConvertTo-Json
    $cart = Invoke-RestMethod -Uri "$gatewayUrl/api/cart/items/$testSku" -Headers $custHeaders -Method Put -Body $updateBody
    $expectedTotal4 = [Math]::Round(4 * 4.99, 2)
    Record-Test "Cart Update Quantity" ($cart.items[0].quantity -eq 4 -and $cart.totalAmount -eq $expectedTotal4) "Updated $testSku quantity to 4, total amount: $($cart.totalAmount)"
} catch {
    Record-Test "Cart Operations" $false $_.Exception.Message
}

# 7. Checkout Flow
$placedOrder = $null
try {
    $checkoutBody = @{
        deliveryAddress = @{
            line1 = "100 QA Test Way"
            city = "Austin"
            state = "TX"
            postalCode = "78701"
            phone = "+1-555-0199"
        }
    } | ConvertTo-Json
    $placedOrder = Invoke-RestMethod -Uri "$gatewayUrl/api/orders/checkout" -Headers $custHeaders -Method Post -Body $checkoutBody
    $checkoutPassed = ($placedOrder.orderNumber -ne $null -and $placedOrder.status -eq "CONFIRMED")
    Record-Test "Checkout & Order Creation" $checkoutPassed "Order Number: $($placedOrder.orderNumber), Status: $($placedOrder.status), Subtotal: $($placedOrder.subtotal), Tax: $($placedOrder.taxAmount), DeliveryFee: $($placedOrder.deliveryFee), Total: $($placedOrder.totalAmount)"

    # Business Logic Verification: Subtotal, Tax (5%), Delivery Fee ($5), Total
    $expectedSubtotal = [Math]::Round(4 * 4.99, 2) # 19.96
    $expectedTax = [Math]::Round($expectedSubtotal * 0.05, 2) # 1.00
    $expectedDeliveryFee = 5.00
    $expectedTotal = $expectedSubtotal + $expectedTax + $expectedDeliveryFee # 25.96
    
    $mathCorrect = ($placedOrder.subtotal -eq $expectedSubtotal -and 
                    $placedOrder.taxAmount -eq $expectedTax -and 
                    $placedOrder.deliveryFee -eq $expectedDeliveryFee -and 
                    $placedOrder.totalAmount -eq $expectedTotal)
    Record-Test "Order Financial Math Verification" $mathCorrect "Subtotal ($($placedOrder.subtotal)) + Tax ($($placedOrder.taxAmount)) + Fee ($($placedOrder.deliveryFee)) = Total ($($placedOrder.totalAmount))"

    # Verify Cart Cleared
    $cartAfter = Invoke-RestMethod -Uri "$gatewayUrl/api/cart" -Headers $custHeaders -Method Get
    Record-Test "Cart Cleared On Checkout" ($cartAfter.items.Count -eq 0) "Items remaining in cart: $($cartAfter.items.Count)"
} catch {
    Record-Test "Checkout Flow" $false $_.Exception.Message
}

# 8. Inventory Decrement Verification
try {
    $invAfterCheckout = Invoke-RestMethod -Uri "$gatewayUrl/api/inventory/$testSku" -Headers $custHeaders -Method Get
    $expectedStock = $initialAvailableStock - 4
    $stockDecremented = ($invAfterCheckout.availableQuantity -eq $expectedStock)
    Record-Test "Stock Decrement On Order" $stockDecremented "Previous: $initialAvailableStock, Current: $($invAfterCheckout.availableQuantity), Expected: $expectedStock"
} catch {
    Record-Test "Stock Decrement Verification" $false $_.Exception.Message
}

# 9. Customer Order History & Tracking
try {
    $orders = Invoke-RestMethod -Uri "$gatewayUrl/api/orders" -Headers $custHeaders -Method Get
    $orderFound = ($orders.content | Where-Object { $_.orderNumber -eq $placedOrder.orderNumber })
    Record-Test "Customer Order History" ($orderFound -ne $null) "Order $($placedOrder.orderNumber) retrieved in user order history"

    $orderDetail = Invoke-RestMethod -Uri "$gatewayUrl/api/orders/$($placedOrder.id)" -Headers $custHeaders -Method Get
    Record-Test "Order Details by ID" ($orderDetail.id -eq $placedOrder.id -and $orderDetail.status -eq "CONFIRMED") "Retrieved details for order ID $($placedOrder.id)"
} catch {
    Record-Test "Customer Order Queries" $false $_.Exception.Message
}

# 10. Order Cancellation & Inventory Compensation
try {
    $cancelBody = @{
        reason = "QA testing order cancellation and stock restoration"
    } | ConvertTo-Json
    $cancelledOrder = Invoke-RestMethod -Uri "$gatewayUrl/api/orders/$($placedOrder.id)/cancel" -Headers $custHeaders -Method Post -Body $cancelBody
    Record-Test "Order Cancellation" ($cancelledOrder.status -eq "CANCELLED") "Order $($placedOrder.orderNumber) status is now $($cancelledOrder.status)"

    # Verify Inventory Restored to initialAvailableStock!
    $invAfterCancel = Invoke-RestMethod -Uri "$gatewayUrl/api/inventory/$testSku" -Headers $custHeaders -Method Get
    $stockRestored = ($invAfterCancel.availableQuantity -eq $initialAvailableStock)
    Record-Test "Inventory Restored On Cancel" $stockRestored "Available stock restored to: $($invAfterCancel.availableQuantity) (Initial: $initialAvailableStock)"

    # Verify Duplicate Cancellation Rejection
    try {
        Invoke-RestMethod -Uri "$gatewayUrl/api/orders/$($placedOrder.id)/cancel" -Headers $custHeaders -Method Post -Body $cancelBody
        Record-Test "Prevent Double Cancellation" $false "Duplicate cancellation did not fail as expected"
    } catch {
        Record-Test "Prevent Double Cancellation" $true "Duplicate cancellation cleanly rejected with HTTP $($_.Exception.Response.StatusCode.value__)"
    }
} catch {
    Record-Test "Order Cancellation Flow" $false $_.Exception.Message
}

# 11. Admin Flow: Login, Order Listing & Status Updates
$adminToken = $null
try {
    $adminLoginBody = @{
        email = "admin@freshcart.com"
        password = "Admin@12345"
    } | ConvertTo-Json
    $adminLoginRes = Invoke-RestMethod -Uri "$gatewayUrl/api/auth/login" -Method Post -Body $adminLoginBody -ContentType "application/json"
    $adminToken = $adminLoginRes.accessToken
    Record-Test "Admin Login" ($adminToken -ne $null -and $adminLoginRes.user.role -eq "ADMIN") "Admin authenticated successfully with role: $($adminLoginRes.user.role)"
} catch {
    Record-Test "Admin Login" $false $_.Exception.Message
}

$adminHeaders = @{
    "Authorization" = "Bearer $adminToken"
    "Content-Type" = "application/json"
}

try {
    $allOrders = Invoke-RestMethod -Uri "$gatewayUrl/api/admin/orders" -Headers $adminHeaders -Method Get
    Record-Test "Admin Order Listing" ($allOrders.content.Count -ge 0) "Admin retrieved $($allOrders.totalElements) total platform orders"

    $adminOrderView = Invoke-RestMethod -Uri "$gatewayUrl/api/admin/orders/$($placedOrder.id)" -Headers $adminHeaders -Method Get
    Record-Test "Admin Order Details View" ($adminOrderView.id -eq $placedOrder.id) "Admin viewed order #$($adminOrderView.orderNumber) details"
} catch {
    Record-Test "Admin Order Operations" $false $_.Exception.Message
}

# 12. Security Assertions: RBAC and Authentication Enforcement
try {
    # Customer token attempting admin route -> MUST RETURN 403 Forbidden
    Invoke-RestMethod -Uri "$gatewayUrl/api/admin/orders" -Headers $custHeaders -Method Get
    Record-Test "RBAC Guard: Customer blocked from Admin" $false "Customer was unexpectedly allowed into admin endpoint"
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    Record-Test "RBAC Guard: Customer blocked from Admin" ($statusCode -eq 403) "Customer forbidden from admin endpoint (HTTP $statusCode)"
}

try {
    # Anonymous request to protected cart endpoint -> MUST RETURN 401 Unauthorized
    Invoke-RestMethod -Uri "$gatewayUrl/api/cart" -Method Get
    Record-Test "Auth Guard: Anonymous blocked from Cart" $false "Anonymous request was unexpectedly allowed"
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    Record-Test "Auth Guard: Anonymous blocked from Cart" ($statusCode -eq 401) "Anonymous request blocked with HTTP $statusCode"
}

try {
    # Anonymous request to protected orders endpoint -> MUST RETURN 401 Unauthorized
    Invoke-RestMethod -Uri "$gatewayUrl/api/orders" -Method Get
    Record-Test "Auth Guard: Anonymous blocked from Orders" $false "Anonymous request was unexpectedly allowed"
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    Record-Test "Auth Guard: Anonymous blocked from Orders" ($statusCode -eq 401) "Anonymous request blocked with HTTP $statusCode"
}

Write-Output "=========================================================="
$passedCount = ($testResults | Where-Object { $_.Status -eq "PASS" }).Count
$totalCount = $testResults.Count
Write-Output "FINAL QA SUMMARY: $passedCount / $totalCount Checks Passed"
Write-Output "=========================================================="
