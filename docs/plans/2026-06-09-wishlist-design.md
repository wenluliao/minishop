# Wishlist Feature — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add product wishlist/favorites functionality — users can save products, view them on `/wishlist`, and add to cart from the wishlist page.

**Architecture:** Independent `Wishlist` Mongoose model (one doc per user) + `WishlistContext` for global frontend state, mirroring the existing Cart pattern. Backend uses populate for live product data (price/stock). Frontend uses React Context for real-time state.

**Tech Stack:** Express 5, Mongoose 9, MongoDB, React 19, React Router 7, Axios, react-hot-toast, Tailwind CSS 4, react-icons

**Note:** This project has no test framework configured. Verification is done via manual testing with curl/browser after each task.

---

## Existing Patterns Reference

| Concern | Pattern |
|---------|---------|
| Backend model | Mongoose schema with `timestamps`, CommonJS `module.exports` |
| Backend controller | `exports.name = async (req, res)`, try/catch, `req.user._id` from `protect` middleware, `console.log(error)` + 500 response |
| Backend routes | `express.Router()`, all routes use `protect` |
| Frontend state | React Context + Provider + `useX()` hook, `useState` + `useEffect` for fetch on mount |
| API calls | Shared `API` axios instance, calls like `API.get("/resource")` |
| Notifications | `react-hot-toast` — `toast.success()` / `toast.error()` |
| Route protection | `<ProtectedRoute>` for auth-required pages |

---

### Task 1: Create Wishlist Mongoose Model

**Files:**
- Create: `server/models/Wishlist.js`

**Step 1: Create the model file**

```js
const mongoose = require("mongoose");

const wishlistSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },

        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },

  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Wishlist", wishlistSchema);
```

**Step 2: Verify the file is syntactically correct**

Run: `cd server && node -e "require('./models/Wishlist'); console.log('OK')"`
Expected: `OK`

**Step 3: Commit**

```bash
git add server/models/Wishlist.js
git commit -m "feat: add Wishlist Mongoose model"
```

---

### Task 2: Create Wishlist Controller

**Files:**
- Create: `server/controllers/wishlistController.js`

**Step 1: Create the controller file**

```js
const Wishlist = require("../models/Wishlist");

//
// GET WISHLIST
//
exports.getWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({
      user: req.user._id,
    }).populate("items.product");

    if (!wishlist) {
      return res.json({ items: [] });
    }

    // Filter out items where product was deleted
    wishlist.items = wishlist.items.filter(
      (item) => item.product !== null
    );

    res.json(wishlist);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
};

//
// ADD TO WISHLIST
//
exports.addToWishlist = async (req, res) => {
  try {
    const { productId } = req.body;

    if (!productId) {
      return res.status(400).json({ message: "Product ID Required" });
    }

    let wishlist = await Wishlist.findOne({
      user: req.user._id,
    });

    // CREATE IF NOT EXISTS
    if (!wishlist) {
      wishlist = await Wishlist.create({
        user: req.user._id,
        items: [],
      });
    }

    // CHECK IF ALREADY EXISTS
    const alreadyExists = wishlist.items.find(
      (item) => item.product.toString() === productId
    );

    if (alreadyExists) {
      return res.json(wishlist);
    }

    // ADD ITEM
    wishlist.items.push({ product: productId });

    await wishlist.save();

    // POPULATE AND RETURN
    await wishlist.populate("items.product");

    res.json(wishlist);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
};

//
// REMOVE FROM WISHLIST
//
exports.removeFromWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({
      user: req.user._id,
    });

    if (!wishlist) {
      return res.status(404).json({ message: "Wishlist Not Found" });
    }

    wishlist.items = wishlist.items.filter(
      (item) => item.product.toString() !== req.params.productId
    );

    await wishlist.save();

    await wishlist.populate("items.product");

    res.json(wishlist);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
};
```

**Step 2: Verify syntax**

Run: `cd server && node -e "require('./controllers/wishlistController'); console.log('OK')"`
Expected: `OK`

**Step 3: Commit**

```bash
git add server/controllers/wishlistController.js
git commit -m "feat: add wishlist controller (get/add/remove)"
```

---

### Task 3: Create Wishlist Routes & Register on Server

**Files:**
- Create: `server/routes/wishlistRoutes.js`
- Modify: `server/server.js:15-17` (routes imports), `server/server.js:53` (mount point)

**Step 1: Create the routes file**

```js
const express = require("express");

const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} = require("../controllers/wishlistController");

// GET WISHLIST
router.get("/", protect, getWishlist);

// ADD TO WISHLIST
router.post("/", protect, addToWishlist);

// REMOVE FROM WISHLIST
router.delete("/:productId", protect, removeFromWishlist);

module.exports = router;
```

**Step 2: Register routes in `server/server.js`**

Add import (after line 16, the aiRoutes require):
```js
const wishlistRoutes = require("./routes/wishlistRoutes");
```

Add mount (after line 53, the `app.use("/api/ai", aiRoutes)` line):
```js
app.use("/api/wishlist", wishlistRoutes);
```

**Step 3: Verify server starts without errors**

Run: `cd server && node -e "require('./server'); setTimeout(() => process.exit(0), 1000)"`
Expected: `Server Running On Port 5000` (no crash)

**Step 4: Test endpoints with curl (requires running server + valid JWT)**

Start server: `cd server && node server.js`
Test (after registering a user and getting a token):
```bash
# Get wishlist (should return empty)
curl -H "Authorization: Bearer <token>" http://localhost:5000/api/wishlist

# Add product to wishlist
curl -X POST -H "Content-Type: application/json" -H "Authorization: Bearer <token>" -d '{"productId":"<productId>"}' http://localhost:5000/api/wishlist

# Remove from wishlist
curl -X DELETE -H "Authorization: Bearer <token>" http://localhost:5000/api/wishlist/<productId>
```

**Step 5: Commit**

```bash
git add server/routes/wishlistRoutes.js server/server.js
git commit -m "feat: add wishlist routes and register on server"
```

---

### Task 4: Create WishlistContext

**Files:**
- Create: `src/context/WishlistContext.jsx`

**Step 1: Create the context file**

```jsx
// src/context/WishlistContext.jsx

import { createContext, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import API from "../services/api";
import toast from "react-hot-toast";
import { useAuth } from "./AuthContext";

const WishlistContext = createContext();

export const WishlistProvider = ({ children }) => {
  // STATES
  const [wishlistItems, setWishlistItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();
  const { user } = useAuth();

  //
  // FETCH WISHLIST
  //
  const fetchWishlist = async () => {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        setWishlistItems([]);
        setLoading(false);
        return;
      }

      const { data } = await API.get("/wishlist");

      setWishlistItems(data.items || []);
    } catch (error) {
      console.log(error);
      setWishlistItems([]);
    } finally {
      setLoading(false);
    }
  };

  //
  // LOAD ON MOUNT & USER CHANGE
  //
  useEffect(() => {
    fetchWishlist();
  }, [user]);

  //
  // ADD TO WISHLIST
  //
  const addToWishlist = async (productId) => {
    // CHECK LOGIN
    if (!user) {
      toast.error("Please login to save items");
      navigate("/auth");
      return;
    }

    try {
      const { data } = await API.post("/wishlist", { productId });

      setWishlistItems(data.items || []);

      toast.success("Added To Wishlist");
    } catch (error) {
      console.log(error);
      toast.error("Add Failed");
    }
  };

  //
  // REMOVE FROM WISHLIST
  //
  const removeFromWishlist = async (productId) => {
    try {
      const { data } = await API.delete(`/wishlist/${productId}`);

      setWishlistItems(data.items || []);

      toast.success("Removed From Wishlist");
    } catch (error) {
      console.log(error);
      toast.error("Remove Failed");
    }
  };

  //
  // CHECK IF IN WISHLIST
  //
  const isInWishlist = (productId) => {
    return wishlistItems.some(
      (item) => item.product?._id === productId
    );
  };

  //
  // WISHLIST COUNT
  //
  const wishlistCount = wishlistItems.length;

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        loading,
        addToWishlist,
        removeFromWishlist,
        isInWishlist,
        wishlistCount,
        fetchWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);
```

**Step 2: Verify syntax**

Run: `npx vite build --mode development 2>&1 | head -5` (should not show WishlistContext errors)
Expected: build proceeds past module resolution

**Step 3: Commit**

```bash
git add src/context/WishlistContext.jsx
git commit -m "feat: add WishlistContext for frontend state management"
```

---

### Task 5: Wire WishlistProvider Into App

**Files:**
- Modify: `src/main.jsx:14-16` (imports), `src/main.jsx:30-54` (provider wrapping)
- Modify: `src/App.jsx:28` (import), `src/App.jsx:176-183` area (add route)

**Step 1: Add WishlistProvider to `main.jsx`**

Add import (after line 16, the AuthProvider import):
```jsx
import { WishlistProvider } from "./context/WishlistContext";
```

Wrap `<CartProvider>` children with `<WishlistProvider>`:
```jsx
<CartProvider>
  <WishlistProvider>
    <App />
    <Toaster ... />
  </WishlistProvider>
</CartProvider>
```

**Step 2: Add Wishlist route to `App.jsx`**

Add import (after line 28, OrderSuccess import):
```jsx
import Wishlist from "./pages/Wishlist";
```

Add route in USER PROTECTED ROUTES section (after the `/orders` route, around line 210):
```jsx
<Route
  path="/wishlist"
  element={
    <ProtectedRoute>
      <Wishlist />
    </ProtectedRoute>
  }
/>
```

**Step 3: Verify the app still compiles**

Run: `npx vite build --mode development 2>&1 | tail -5`
Expected: build succeeds (Wishlist page import will fail — that's expected, we create it next)

**Step 4: Commit**

```bash
git add src/main.jsx src/App.jsx
git commit -m "feat: wire WishlistProvider into app and add /wishlist route"
```

---

### Task 6: Update Navbar with Real Wishlist Count

**Files:**
- Modify: `src/components/Navbar.jsx:22-23` (import), `src/components/Navbar.jsx:59` (hardcoded count), `src/components/Navbar.jsx:214` (desktop badge), `src/components/Navbar.jsx:409` (mobile link)

**Step 1: Import useWishlist in Navbar**

Add after line 23 (`import { useAuth } from "../context/AuthContext"`):
```jsx
import { useWishlist } from "../context/WishlistContext";
```

**Step 2: Use wishlist context inside component**

Add after line 44 (`} = useAuth()`):
```jsx
// WISHLIST CONTEXT
const { wishlistCount } = useWishlist();
```

**Step 3: Remove hardcoded count**

Delete line 59:
```jsx
const wishlistCount = 2;  // DELETE THIS LINE
```

**Step 4: Update mobile wishlist link to show count**

Change line 409 from:
```jsx
Wishlist
```
to:
```jsx
Wishlist ({wishlistCount})
```

**Step 5: Verify in browser**

- Open app, navbar heart icon should show 0 (no badge since count is 0)
- After login and adding items, badge should appear with correct count

**Step 6: Commit**

```bash
git add src/components/Navbar.jsx
git commit -m "feat: replace hardcoded wishlist count with real data from context"
```

---

### Task 7: Add Wishlist Toggle to ProductDetails Page

**Files:**
- Modify: `src/pages/ProductDetails.jsx:31` (import), `src/pages/ProductDetails.jsx:370-373` (wishlist button)

**Step 1: Import useWishlist**

Add after line 31 (`import { useCart } from "../context/CartContext"`):
```jsx
import { useWishlist } from "../context/WishlistContext";
```

**Step 2: Use wishlist context inside component**

Add after line 39 (`useCart()`):
```jsx
const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
```

**Step 3: Replace the static wishlist button**

Replace lines 370-373 (the `{/* WISHLIST */}` button) with:
```jsx
{/* WISHLIST */}
<button
  onClick={() => {
    if (isInWishlist(product._id)) {
      removeFromWishlist(product._id);
    } else {
      addToWishlist(product._id);
    }
  }}
  className={`border-2 p-5 rounded-2xl transition ${
    isInWishlist(product._id)
      ? "border-red-500 bg-red-50 text-red-500"
      : "border-gray-300 hover:bg-gray-100"
  }`}
>
  <FaHeart className="text-2xl" />
</button>
```

**Step 4: Verify in browser**

- Open a product detail page
- Click the heart button — should toggle red and show toast
- Click again — should remove and show toast
- If not logged in, should redirect to /auth

**Step 5: Commit**

```bash
git add src/pages/ProductDetails.jsx
git commit -m "feat: add interactive wishlist toggle on product details page"
```

---

### Task 8: Add Wishlist Buttons to Products and SearchResults Pages

**Files:**
- Modify: `src/pages/Products.jsx:335-338` (wishlist button area)
- Modify: `src/pages/SearchResults.jsx:187-190` (wishlist button area)

**Step 1: Update Products.jsx**

Add import at top (after the `useCart` import if it exists, or after other context imports):
```jsx
import { useWishlist } from "../context/WishlistContext";
```

Add context usage inside the component function:
```jsx
const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
```

Replace the `{/* WISHLIST */}` button (lines 335-338) with:
```jsx
{/* WISHLIST */}
<button
  onClick={(e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isInWishlist(product._id)) {
      removeFromWishlist(product._id);
    } else {
      addToWishlist(product._id);
    }
  }}
  className={`absolute top-4 right-4 w-11 h-11 rounded-full flex items-center justify-center shadow-lg transition ${
    isInWishlist(product._id)
      ? "bg-red-500 text-white"
      : "bg-white hover:bg-red-500 hover:text-white"
  }`}
>
  <FaHeart />
</button>
```

**Step 2: Update SearchResults.jsx**

Same changes — add import, add context usage, replace the `{/* WISHLIST */}` button (lines 187-190) with the same interactive button code above.

**Step 3: Verify in browser**

- Browse /products page — heart buttons on product cards should be interactive
- Search for products on /search — same behavior
- Already-wishlisted items should show red filled heart

**Step 4: Commit**

```bash
git add src/pages/Products.jsx src/pages/SearchResults.jsx
git commit -m "feat: add wishlist toggle buttons to product cards on listing pages"
```

---

### Task 9: Create Wishlist Page

**Files:**
- Create: `src/pages/Wishlist.jsx`

**Step 1: Create the page component**

```jsx
// src/pages/Wishlist.jsx

import {
  Link,
} from "react-router-dom";

import {
  FaHeart,
  FaShoppingCart,
  FaTrash,
  FaExclamationTriangle,
} from "react-icons/fa";

import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";

export default function Wishlist() {
  const {
    wishlistItems,
    removeFromWishlist,
    loading,
  } = useWishlist();

  const { addToCart } = useCart();

  //
  // LOADING STATE
  //
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-3xl font-bold">
        Loading...
      </div>
    );
  }

  //
  // EMPTY STATE
  //
  if (wishlistItems.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-6 text-center">
        <FaHeart className="text-8xl text-gray-300 mb-8" />

        <h1 className="text-4xl font-bold mb-4">
          Your Wishlist Is Empty
        </h1>

        <p className="text-gray-500 text-lg mb-8 max-w-md">
          Save products you love and come back to them later.
        </p>

        <Link
          to="/products"
          className="bg-blue-600 text-white px-8 py-4 rounded-2xl hover:bg-blue-700 transition text-lg font-semibold shadow-lg"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* TITLE */}
        <h1 className="text-4xl font-bold mb-8">
          My Wishlist ({wishlistItems.length}{" "}
          {wishlistItems.length === 1 ? "item" : "items"})
        </h1>

        {/* GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {wishlistItems.map((item) => {
            const product = item.product;
            const isDiscontinued = !product;
            const isOutOfStock = product && product.stock === 0;

            return (
              <div
                key={item._id}
                className="bg-white rounded-3xl shadow-lg overflow-hidden flex flex-col"
              >
                {/* IMAGE */}
                <Link to={isDiscontinued ? "#" : `/product/${product._id}`}>
                  <div className="relative h-64 overflow-hidden">
                    {isDiscontinued ? (
                      <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                        <FaExclamationTriangle className="text-6xl text-orange-400" />
                      </div>
                    ) : (
                      <img
                        src={product.images?.[0]}
                        alt={product.title}
                        className="w-full h-full object-cover hover:scale-105 transition duration-500"
                      />
                    )}

                    {/* STATUS BADGE */}
                    {isDiscontinued ? (
                      <span className="absolute top-4 left-4 bg-orange-500 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg">
                        Discontinued
                      </span>
                    ) : isOutOfStock ? (
                      <span className="absolute top-4 left-4 bg-red-600 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg">
                        Out Of Stock
                      </span>
                    ) : null}
                  </div>
                </Link>

                {/* CONTENT */}
                <div className="p-6 flex-1 flex flex-col">
                  {/* TITLE */}
                  <Link
                    to={isDiscontinued ? "#" : `/product/${product._id}`}
                    className="text-lg font-bold text-gray-800 hover:text-blue-600 transition line-clamp-2 mb-2"
                  >
                    {isDiscontinued ? "Product Unavailable" : product.title}
                  </Link>

                  {/* BRAND */}
                  {!isDiscontinued && (
                    <p className="text-sm text-gray-500 mb-3">
                      {product.brand}
                    </p>
                  )}

                  {/* PRICE */}
                  {!isDiscontinued && (
                    <p className="text-2xl font-bold text-blue-600 mb-4">
                      ₹{product.price.toLocaleString()}
                    </p>
                  )}

                  {/* SPACER */}
                  <div className="flex-1" />

                  {/* ACTIONS */}
                  <div className="flex gap-3 mt-4">
                    {/* ADD TO CART */}
                    <button
                      onClick={() => {
                        if (!isDiscontinued && !isOutOfStock) {
                          addToCart({
                            id: product._id,
                            title: product.title,
                            price: product.price,
                            image: product.images?.[0],
                            quantity: 1,
                          });
                        }
                      }}
                      disabled={isDiscontinued || isOutOfStock}
                      className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition ${
                        isDiscontinued || isOutOfStock
                          ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                          : "bg-blue-600 text-white hover:bg-blue-700 shadow-lg"
                      }`}
                    >
                      <FaShoppingCart />
                      {isOutOfStock
                        ? "Out Of Stock"
                        : isDiscontinued
                          ? "Unavailable"
                          : "Add To Cart"}
                    </button>

                    {/* REMOVE */}
                    <button
                      onClick={() => removeFromWishlist(product._id)}
                      className="bg-red-100 text-red-500 p-3 rounded-xl hover:bg-red-500 hover:text-white transition"
                    >
                      <FaTrash />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
```

**Step 2: Verify in browser**

- Navigate to `/wishlist` — should show empty state (if no items)
- Add some items via product pages
- Wishlist page should show cards with images, prices, stock status
- "Add to Cart" button should add to cart
- "Remove" button should remove from wishlist
- Discontinued products should show orange badge

**Step 3: Commit**

```bash
git add src/pages/Wishlist.jsx
git commit -m "feat: create Wishlist page with product cards, add-to-cart, and remove"
```

---

### Task 10: Final Integration Testing

**Step 1: Full flow test**

1. Open app as guest → click heart on product → should redirect to login with toast
2. Login → heart button should work → toast "Added To Wishlist"
3. Navigate to `/wishlist` → should show saved items
4. Click "Add to Cart" on wishlist → should add to cart
5. Click "Remove" → should remove from wishlist
6. Check navbar badge → should update in real time
7. Visit product detail page → heart should show as filled (red)
8. Visit products listing → wishlisted items should have red hearts
9. Logout → navbar badge should disappear

**Step 2: Edge case tests**

1. Double-click add button → should not create duplicates
2. Add same product twice (from different pages) → should not duplicate
3. Product out of stock → "Add to Cart" disabled on wishlist page
4. Empty wishlist → shows empty state with "Browse Products" link

**Step 3: Final commit (if any fixes needed)**

```bash
git add -A
git commit -m "fix: resolve integration issues from wishlist feature"
```

---

## Summary of All Files Changed

| File | Action |
|------|--------|
| `server/models/Wishlist.js` | Create |
| `server/controllers/wishlistController.js` | Create |
| `server/routes/wishlistRoutes.js` | Create |
| `server/server.js` | Modify (add import + mount) |
| `src/context/WishlistContext.jsx` | Create |
| `src/main.jsx` | Modify (add provider) |
| `src/App.jsx` | Modify (add import + route) |
| `src/components/Navbar.jsx` | Modify (remove hardcoded count, use context) |
| `src/pages/ProductDetails.jsx` | Modify (add wishlist toggle) |
| `src/pages/Products.jsx` | Modify (add wishlist toggle) |
| `src/pages/SearchResults.jsx` | Modify (add wishlist toggle) |
| `src/pages/Wishlist.jsx` | Create |
