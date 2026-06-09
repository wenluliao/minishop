# Order Filters Design

## Overview
Add filtering by status and date range to the user Orders page.

## Approach
Extend existing `GET /orders/my-orders` endpoint with optional query parameters.

## Backend

### Endpoint
```
GET /orders/my-orders?status=Delivered&startDate=2025-01-01&endDate=2025-12-31
```

- `status`: optional, exact match
- `startDate`: optional, `createdAt >= startDate`
- `endDate`: optional, `createdAt <= endDate` (inclusive, end of day)
- No params = return all orders (existing behavior)

### Changes
- `server/controllers/orderController.js`: modify `getMyOrders` to build dynamic MongoDB query

## Frontend

### UI
Filter bar above order list in `Orders.jsx`:
- Status dropdown: All, Processing, Shipped, Out For Delivery, Delivered, Cancelled
- Start date: `<input type="date">`
- End date: `<input type="date">`
- Filter button: triggers API call with params
- Reset button: clears all filters

### Style
Tailwind, matching existing rounded card design.

## Edge Cases
- Loading state during filter
- Toast on API error
- Empty results message
- Cancel order updates filter results in-place
