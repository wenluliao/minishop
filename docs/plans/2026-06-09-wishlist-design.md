# Wishlist Feature Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add product wishlist functionality so logged-in users can save products and view them on a dedicated /wishlist page.

**Architecture:** Independent Wishlist Mongoose model (mirrors Cart pattern — one document per user), new Express routes, new React Context for frontend state, wiring existing decorative heart buttons to real toggle logic.

**Tech Stack:** MongoDB/Mongoose, Express 5, React 19, Tailwind CSS 4, Axios, react-hot-toast

---

### Task 1: Create Wishlist Model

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
      unique: true,
    },
    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
        },
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Wishlist", wishlistSchema);
```

**Step 2: Commit**

```bash
git add server/models/Wishlist.js
git commit -m "feat: add Wishlist mongoose model"
```

---

### Task 2: Create Wishlist Controller

**Files:**
- Create: `server/controllers/wishlistController.js`

**Step 1: Create the controller**

Pattern follows `server/controllers/cartController.js` — find-or-create per user, manipulate items array, save.

```js
const Wishlist = require("../models/Wishlist");

// GET WISHLIST
exports.getWishlist = async (req, res) => {
  try {
    let wishlist = await Wishlist.findOne({
      user: req.user._id,
    }).populate("items.product");

    if (!wishlist) {
      wishlist = await Wishlist.create({
        user: req.user._id,
        items: [],
      });
    }

    res.json(wishlist);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
};

// ADD TO WISHLIST
exports.addToWishlist = async (req, res) => {
  try {
    const { productId } = req.body;

    let wishlist = await Wishlist.findOne({
      user: req.user._id,
    });

    if (!wishlist) {
      wishlist = await Wishlist.create({
        user: req.user._id,
        items: [],
      });
    }

    const exists = wishlist.items.find(
      (item) => item.product.toString() === productId
    );

    if (exists) {
      return res.status(400).json({ message: "Already in wishlist" });
    }

    wishlist.items.push({ product: productId });
    await wishlist.save();

    await wishlist.populate("items.product");
    res.json(wishlist);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
};

// REMOVE FROM WISHLIST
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

**Step 2: Commit**

```bash
git add server/controllers/wishlistController.js
git commit -m "feat: add wishlist controller with CRUD operations"
```

---

### Task 3: Create Wishlist Routes and Mount in Server

**Files:**
- Create: `server/routes/wishlistRoutes.js`
- Modify: `server/server.js`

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

router.get("/", protect, getWishlist);
router.post("/", protect, addToWishlist);
router.delete("/:productId", protect, removeFromWishlist);

module.exports = router;
```

**Step 2: Mount in server.js**

In `server/server.js`, add after line 16 (`const aiRoutes = ...`):

```js
const wishlistRoutes = require("./routes/wishlistRoutes");
```

Add after line 53 (`app.use("/api/ai", aiRoutes);`):

```js
app.use("/api/wishlist", wishlistRoutes);
```

**Step 3: Commit**

```bash
git add server/routes/wishlistRoutes.js server/server.js
git commit -m "feat: add wishlist API routes and mount in server"
```

---

### Task 4: Create WishlistContext

**Files:**
- Create: `src/context/WishlistContext.jsx`

**Step 1: Create the context**

Pattern follows `src/context/CartContext.jsx` — fetch on mount if token exists, provide toggle/check methods.

```jsx
import { createContext, useContext, useEffect, useState } from "react";
import API from "../services/api";
import toast from "react-hot-toast";

const WishlistContext = createContext();

export const WishlistProvider = ({ children }) => {
  const [wishlistItems, setWishlistItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // FETCH WISHLIST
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

  // LOAD ON MOUNT
  useEffect(() => {
    fetchWishlist();
  }, []);

  // CHECK IF IN WISHLIST
  const isInWishlist = (productId) => {
    return wishlistItems.some(
      (item) => (item.product?._id || item.product) === productId
    );
  };

  // TOGGLE WISHLIST
  const toggleWishlist = async (productId) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        toast.error("Please login to add to wishlist");
        return;
      }

      if (isInWishlist(productId)) {
        const { data } = await API.delete(`/wishlist/${productId}`);
        setWishlistItems(data.items || []);
        toast.success("Removed From Wishlist");
      } else {
        const { data } = await API.post("/wishlist", { productId });
        setWishlistItems(data.items || []);
        toast.success("Added To Wishlist");
      }
    } catch (error) {
      console.log(error);
      toast.error("Wishlist update failed");
    }
  };

  // WISHLIST COUNT
  const wishlistCount = wishlistItems.length;

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        loading,
        wishlistCount,
        isInWishlist,
        toggleWishlist,
        fetchWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);
```

**Step 2: Commit**

```bash
git add src/context/WishlistContext.jsx
git commit -m "feat: add WishlistContext with toggle and check methods"
```

---

### Task 5: Add WishlistProvider to main.jsx

**Files:**
- Modify: `src/main.jsx`

**Step 1: Add import**

After line 14 (`import { AuthProvider } from "./context/AuthContext";`), add:

```jsx
import { WishlistProvider } from "./context/WishlistContext";
```

**Step 2: Wrap App with WishlistProvider**

Wrap `<App />` with `<WishlistProvider>`, nesting inside `<CartProvider>`:

Change:
```jsx
        <CartProvider>
          {/* APP */}
          <App />
```

To:
```jsx
        <CartProvider>
          {/* WISHLIST CONTEXT */}
          <WishlistProvider>
            {/* APP */}
            <App />
```

And the corresponding closing tag — change:
```jsx
          <Toaster
```

To:
```jsx
          </WishlistProvider>

          <Toaster
```

**Step 3: Commit**

```bash
git add src/main.jsx
git commit -m "feat: wrap app with WishlistProvider"
```

---

### Task 6: Create Wishlist Page

**Files:**
- Create: `src/pages/Wishlist.jsx`

**Step 1: Create the page component**

Style consistent with existing Products page — grid layout, rounded cards, blue-600 primary color, shadow-xl cards.

```jsx
import { Link } from "react-router-dom";
import { FaHeart, FaShoppingCart, FaHeartBroken, FaSpinner } from "react-icons/fa";
import toast from "react-hot-toast";
import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";

export default function Wishlist() {
  const { wishlistItems, loading, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();

  // HANDLE ADD TO CART
  const handleAddToCart = (product) => {
    addToCart({
      id: product._id,
      title: product.title,
      price: product.price,
      image: product.images?.[0],
      quantity: 1,
    });
  };

  // LOADING
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <FaSpinner className="text-5xl text-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-7xl mx-auto">
        {/* HEADER */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-extrabold mb-4">
            My <span className="text-red-500">Wishlist</span>
          </h1>
          <p className="text-gray-500 text-lg">
            {wishlistItems.length} {wishlistItems.length === 1 ? "item" : "items"} saved
          </p>
        </div>

        {/* EMPTY STATE */}
        {wishlistItems.length === 0 ? (
          <div className="text-center py-20">
            <FaHeartBroken className="text-8xl text-gray-300 mx-auto mb-6" />
            <h2 className="text-3xl font-bold text-gray-400 mb-4">
              Your wishlist is empty
            </h2>
            <p className="text-gray-400 mb-8">
              Start adding products you love!
            </p>
            <Link
              to="/products"
              className="bg-blue-600 text-white px-8 py-4 rounded-2xl hover:bg-blue-700 transition font-semibold shadow-lg"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          /* PRODUCT GRID */
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {wishlistItems.map((item) => {
              const product = item.product;
              if (!product) return null;

              return (
                <div
                  key={product._id}
                  className="bg-white rounded-[30px] overflow-hidden shadow-xl hover:shadow-2xl transition"
                >
                  {/* IMAGE */}
                  <div className="relative group overflow-hidden">
                    <Link to={`/product/${product._id}`}>
                      <img
                        src={product.images?.[0]}
                        alt={product.title}
                        className="w-full h-72 object-cover group-hover:scale-110 transition duration-500"
                      />
                    </Link>

                    {/* REMOVE */}
                    <button
                      onClick={() => toggleWishlist(product._id)}
                      className="absolute top-4 right-4 bg-white w-11 h-11 rounded-full flex items-center justify-center shadow-lg text-red-500 hover:bg-red-500 hover:text-white transition"
                    >
                      <FaHeart />
                    </button>
                  </div>

                  {/* CONTENT */}
                  <div className="p-6">
                    <p className="text-blue-600 font-semibold mb-2">
                      {product.category}
                    </p>

                    <Link
                      to={`/product/${product._id}`}
                      className="text-xl font-bold hover:text-blue-600 transition line-clamp-2"
                    >
                      {product.title}
                    </Link>

                    <p className="text-gray-500 mt-2">
                      Brand: {product.brand}
                    </p>

                    <div className="flex items-center justify-between mt-4">
                      <span className="text-2xl font-extrabold text-blue-600">
                        ₹{product.price?.toLocaleString()}
                      </span>

                      <button
                        onClick={() => handleAddToCart(product)}
                        className="bg-blue-600 text-white px-5 py-3 rounded-xl hover:bg-blue-700 transition flex items-center gap-2 font-semibold"
                      >
                        <FaShoppingCart />
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add src/pages/Wishlist.jsx
git commit -m "feat: add Wishlist page with grid layout and empty state"
```

---

### Task 7: Add /wishlist Route to App.jsx

**Files:**
- Modify: `src/App.jsx`

**Step 1: Add import**

After line 29 (`import TrackOrder from "./pages/TrackOrder";`), add:

```jsx
import Wishlist from "./pages/Wishlist";
```

**Step 2: Add route**

After the `/cart` route block (after line 183), add:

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

**Step 3: Commit**

```bash
git add src/App.jsx
git commit -m "feat: add /wishlist protected route"
```

---

### Task 8: Wire Heart Button in ProductDetails.jsx

**Files:**
- Modify: `src/pages/ProductDetails.jsx`

**Step 1: Add import**

After line 29 (`import API from "../services/api";`), add:

```jsx
import { useWishlist } from "../context/WishlistContext";
```

**Step 2: Add hook**

Inside the component function, after the existing context/state hooks, add:

```jsx
const { isInWishlist, toggleWishlist } = useWishlist();
```

**Step 3: Update the heart button**

Replace line 371-373:
```jsx
              <button className="border-2 border-gray-300 p-5 rounded-2xl hover:bg-gray-100 transition">
                <FaHeart className="text-2xl" />
              </button>
```

With:
```jsx
              <button
                onClick={() => toggleWishlist(product._id)}
                className={`border-2 p-5 rounded-2xl transition ${
                  isInWishlist(product._id)
                    ? "border-red-300 bg-red-50 text-red-500"
                    : "border-gray-300 hover:bg-gray-100"
                }`}
              >
                <FaHeart className="text-2xl" />
              </button>
```

**Step 4: Commit**

```bash
git add src/pages/ProductDetails.jsx
git commit -m "feat: wire wishlist toggle to ProductDetails heart button"
```

---

### Task 9: Wire Heart Button in Products.jsx

**Files:**
- Modify: `src/pages/Products.jsx`

**Step 1: Add import**

After line 22 (`import { useCart } from "../context/CartContext";`), add:

```jsx
import { useWishlist } from "../context/WishlistContext";
```

**Step 2: Add hook**

Inside the component function, after existing hooks, add:

```jsx
const { isInWishlist, toggleWishlist } = useWishlist();
```

**Step 3: Update the heart button**

Replace lines 336-338:
```jsx
                    <button className="absolute top-4 right-4 bg-white w-11 h-11 rounded-full flex items-center justify-center shadow-lg hover:bg-red-500 hover:text-white transition">
                      <FaHeart />
                    </button>
```

With:
```jsx
                    <button
                      onClick={() => toggleWishlist(product._id)}
                      className={`absolute top-4 right-4 w-11 h-11 rounded-full flex items-center justify-center shadow-lg transition ${
                        isInWishlist(product._id)
                          ? "bg-red-500 text-white"
                          : "bg-white hover:bg-red-500 hover:text-white"
                      }`}
                    >
                      <FaHeart />
                    </button>
```

**Step 4: Commit**

```bash
git add src/pages/Products.jsx
git commit -m "feat: wire wishlist toggle to Products page heart buttons"
```

---

### Task 10: Wire Heart Button in SearchResults.jsx

**Files:**
- Modify: `src/pages/SearchResults.jsx`

**Step 1: Add import**

After line 25 (`import { useCart } from "../context/CartContext";`), add:

```jsx
import { useWishlist } from "../context/WishlistContext";
```

**Step 2: Add hook**

Inside the component function, after existing hooks, add:

```jsx
const { isInWishlist, toggleWishlist } = useWishlist();
```

**Step 3: Update the heart button**

Replace lines 188-190:
```jsx
                    <button className="absolute top-4 right-4 bg-white w-12 h-12 rounded-full flex items-center justify-center shadow-lg hover:bg-red-500 hover:text-white transition">
                      <FaHeart />
                    </button>
```

With:
```jsx
                    <button
                      onClick={() => toggleWishlist(product._id)}
                      className={`absolute top-4 right-4 w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition ${
                        isInWishlist(product._id)
                          ? "bg-red-500 text-white"
                          : "bg-white hover:bg-red-500 hover:text-white"
                      }`}
                    >
                      <FaHeart />
                    </button>
```

**Step 4: Commit**

```bash
git add src/pages/SearchResults.jsx
git commit -m "feat: wire wishlist toggle to SearchResults heart buttons"
```

---

### Task 11: Update Navbar with Real Wishlist Count

**Files:**
- Modify: `src/components/Navbar.jsx`

**Step 1: Add import**

After line 23 (`import { useAuth } from "../context/AuthContext";`), add:

```jsx
import { useWishlist } from "../context/WishlistContext";
```

**Step 2: Add hook and remove hardcoded count**

Inside the component function, after `const { cartItems } = useCart();`, add:

```jsx
const { wishlistCount } = useWishlist();
```

Then **delete** line 59:
```jsx
  const wishlistCount = 2;
```

The existing Navbar template already uses `wishlistCount` variable in both desktop (line 214) and mobile (line 403-409) sections, so no template changes needed.

**Step 3: Commit**

```bash
git add src/components/Navbar.jsx
git commit -m "feat: replace hardcoded wishlist count with real data from WishlistContext"
```
