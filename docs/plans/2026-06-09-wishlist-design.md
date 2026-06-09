# Wishlist Feature Design

**Date:** 2026-06-09
**Approach:** Independent Wishlist Model + WishlistContext (mirrors existing Cart pattern)

## Overview

Add product wishlist/favorites functionality to Minishop. Users can save products for later, view them on a dedicated `/wishlist` page, and add them to cart directly from the wishlist.

## Backend

### Data Model — `server/models/Wishlist.js`

```js
const wishlistSchema = new mongoose.Schema({
  user: { type: ObjectId, ref: "User", required: true },
  items: [{
    product: { type: ObjectId, ref: "Product", required: true },
    addedAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });
```

One document per user. Items store a `product` ref (populated at query time to get live price/stock), unlike Cart which denormalizes snapshots.

Rationale for populating vs denormalizing: wishlist needs live price and stock status to inform purchase decisions; cart snapshots the price at time of adding to avoid price-change disputes at checkout.

### API Routes — `/api/wishlist`

All routes require `protect` middleware (authentication).

| Method | Path | Handler | Description |
|--------|------|---------|-------------|
| GET | `/` | `getWishlist` | Return user's wishlist with populated product details |
| POST | `/` | `addToWishlist` | Add product (body: `{ productId }`). Ignore if already exists |
| DELETE | `/:productId` | `removeFromWishlist` | Remove specific product from wishlist |

### Controller Logic — `server/controllers/wishlistController.js`

- `getWishlist`: `Wishlist.findOne({ user }).populate("items.product")`. Return empty array if no wishlist doc.
- `addToWishlist`: Find or create wishlist doc. Check if product already in items (by string comparison). Push if not, ignore if yes.
- `removeFromWishlist`: Filter out the item by productId string match. Save.

### Server Registration

- Mount routes in `server/server.js`: `app.use("/api/wishlist", wishlistRoutes)`

## Frontend

### WishlistContext — `src/context/WishlistContext.jsx`

Mirrors `CartContext` pattern:

**State:**
- `wishlistItems` — array of wishlist items (with populated product data)
- `loading` — boolean

**Methods:**
- `addToWishlist(productId)` — if no user, navigate to `/auth` + toast. Otherwise call API, update state.
- `removeFromWishlist(productId)` — call API, update state, toast.
- `isInWishlist(productId)` — local check against `wishlistItems` array (no API call).
- `fetchWishlist()` — GET `/wishlist`, set state.

**Computed:**
- `wishlistCount` — `wishlistItems.length`

**Lifecycle:**
- Fetch on mount (if token exists).
- Re-fetch after login (coordinate with AuthContext).

### App.jsx Changes

- Wrap app tree in `<WishlistProvider>` (sibling to `<CartProvider>`).
- Add route: `<Route path="/wishlist" element={<ProtectedRoute><Wishlist /></ProtectedRoute>} />`

### Navbar.jsx Changes

- Remove hardcoded `const wishlistCount = 2`.
- Import `useWishlist()`, read `wishlistCount` from context.
- Desktop and mobile wishlist links use real count.

### ProductDetails.jsx Changes

- Import `useWishlist()`.
- Replace static heart button with interactive one:
  - `isInWishlist(productId)` → filled red heart + "Added to Wishlist" text
  - Not in wishlist → outline heart + "Add to Wishlist" text
- `onClick`: toggle between `addToWishlist` / `removeFromWishlist`.

### Products.jsx & SearchResults.jsx Changes

- Add wishlist heart button on product cards (at the existing `{/* WISHLIST */}` comment locations).
- Same toggle logic as ProductDetails.

### Wishlist Page — `src/pages/Wishlist.jsx`

**Layout:**
- Page title: "My Wishlist (N items)"
- Grid of product cards (responsive: 1 col mobile, 2-3 cols desktop)

**Each card:**
- Product image (clickable → product detail page)
- Product title + brand
- Current price
- Stock status badge:
  - Green "In Stock" (stock > 0)
  - Red "Out of Stock" (stock === 0)
  - Orange "Discontinued" (product not found / deleted)
- "Add to Cart" button — disabled if out of stock or discontinued
- "Remove" button — calls `removeFromWishlist`

**Empty state:**
- Large heart icon
- "Your wishlist is empty"
- "Browse Products" link → `/products`

## Edge Cases

| Scenario | Handling |
|----------|----------|
| User not logged in clicks wishlist | Navigate to `/auth`, show toast "Please login to save items" |
| Product already in wishlist, user clicks again | Toggle off — remove from wishlist |
| Product deleted/discontinued | Show orange "Discontinued" badge on wishlist page, disable Add to Cart |
| Concurrent add (double-click) | Disable button during API call |
| Empty wishlist | Show empty state with link to products |
