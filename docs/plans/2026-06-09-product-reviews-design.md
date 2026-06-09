# Product Reviews Feature Design

## Overview

Add a review system to the Minishop product detail page, allowing logged-in users to view, create, edit, and delete reviews with star ratings.

## Requirements

- Any logged-in user can review any product (no purchase required)
- Users can edit and delete their own reviews
- One review per user per product
- Reviews sorted by newest first
- Star rating (1-5) + text comment

## Data Model

**Review Schema** (`server/models/Review.js`)

| Field   | Type     | Constraints                          |
|---------|----------|--------------------------------------|
| product | ObjectId | ref: Product, required               |
| user    | ObjectId | ref: User, required                  |
| rating  | Number   | min: 1, max: 5, required             |
| comment | String   | maxlength: 1000, required            |
| timestamps | -    | createdAt, updatedAt auto-managed    |

- Compound unique index: `[product, user]`

## API Endpoints

| Method | Path                             | Auth | Description                                      |
|--------|----------------------------------|------|--------------------------------------------------|
| GET    | `/reviews/product/:productId`    | No   | Get all reviews for a product (newest first), populate user name + avatar |
| POST   | `/reviews`                       | Yes  | Create review `{ product, rating, comment }`      |
| PUT    | `/reviews/:id`                   | Yes  | Update own review `{ rating, comment }`           |
| DELETE | `/reviews/:id`                   | Yes  | Delete own review                                 |
| GET    | `/reviews/summary/:productId`    | No   | Get rating summary: avg, count, distribution      |

## Backend Files

**New:**
- `server/models/Review.js`
- `server/controllers/reviewController.js`
- `server/routes/reviewRoutes.js`

**Modified:**
- `server/server.js` — register `/api/reviews` route

## Frontend Components

**New:**
- `src/components/reviews/ReviewForm.jsx` — star rating input + comment textarea, supports create/edit modes
- `src/components/reviews/ReviewList.jsx` — review cards with rating summary header

**Modified:**
- `src/pages/ProductDetails.jsx` — replace hardcoded rating/reviews with real data, add review section between product info and Related Products

## Page Layout

```
[Product Info - existing]
       |
[Review Section]
  +-- Rating summary (avg score + star distribution bars)
  +-- Write review button (logged in) / Login prompt (guest)
  +-- Review list (newest first, edit/delete on own reviews)
       |
[Related Products - existing]
```

## Approach

**Approach A: Independent Review Model** — chosen for clean separation, easy querying, and future extensibility (moderation, likes, etc.).
