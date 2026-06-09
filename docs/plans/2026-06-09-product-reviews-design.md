# Product Reviews & Ratings Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a review and rating system to the product detail page where logged-in users can submit star ratings (1-5) and text comments, one per product.

**Architecture:** Independent Review MongoDB collection linked to Product and User via ObjectId refs. Product model caches averageRating and numReviews, recalculated on every review mutation. Frontend fetches reviews separately and renders them below product info.

**Tech Stack:** MongoDB/Mongoose (backend model), Express (API routes), React (frontend UI), Tailwind CSS (styling), react-icons (star icons)

---

### Task 1: Create Review Mongoose Model

**Files:**
- Create: `server/models/Review.js`

**Step 1: Create the Review schema**

```js
const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

reviewSchema.index({ user: 1, product: 1 }, { unique: true });

module.exports = mongoose.model("Review", reviewSchema);
```

**Step 2: Commit**

```bash
git add server/models/Review.js
git commit -m "feat: add Review mongoose model"
```

---

### Task 2: Add averageRating and numReviews to Product Model

**Files:**
- Modify: `server/models/Product.js`

**Step 1: Add two new fields to the productSchema**

Add these fields after the `featured` field (before the closing of the schema object, around line 46):

```js
      averageRating: {
        type: Number,
        default: 0,
      },

      numReviews: {
        type: Number,
        default: 0,
      },
```

**Step 2: Commit**

```bash
git add server/models/Product.js
git commit -m "feat: add averageRating and numReviews fields to Product model"
```

---

### Task 3: Create Review Controller

**Files:**
- Create: `server/controllers/reviewController.js`

**Step 1: Write the controller with all four CRUD operations plus the aggregate helper**

The controller needs:
- `updateProductRating(productId)` — helper function that aggregates all reviews for a product and updates averageRating/numReviews
- `getProductReviews` — GET all reviews for a product, populated with user name and avatar, sorted newest first
- `createReview` — POST a review (check for existing review by same user on same product, return 400 if duplicate)
- `updateReview` — PUT update own review (verify ownership)
- `deleteReview` — DELETE own review (verify ownership)

```js
const Review = require("../models/Review");
const Product = require("../models/Product");

// Helper: recalculate product rating
const updateProductRating = async (productId) => {
  const stats = await Review.aggregate([
    { $match: { product: productId } },
    {
      $group: {
        _id: null,
        averageRating: { $avg: "$rating" },
        numReviews: { $sum: 1 },
      },
    },
  ]);

  await Product.findByIdAndUpdate(productId, {
    averageRating: stats[0]?.averageRating || 0,
    numReviews: stats[0]?.numReviews || 0,
  });
};

// GET /api/reviews/product/:productId
exports.getProductReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ product: req.params.productId })
      .populate("user", "name avatar")
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
};

// POST /api/reviews/product/:productId
exports.createReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;

    const existing = await Review.findOne({
      user: req.user._id,
      product: req.params.productId,
    });

    if (existing) {
      return res.status(400).json({ message: "You have already reviewed this product" });
    }

    const review = await Review.create({
      user: req.user._id,
      product: req.params.productId,
      rating,
      comment,
    });

    await updateProductRating(review.product);

    const populated = await review.populate("user", "name avatar");
    res.status(201).json(populated);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "You have already reviewed this product" });
    }
    res.status(500).json({ message: "Server Error" });
  }
};

// PUT /api/reviews/:id
exports.updateReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    if (review.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    review.rating = req.body.rating || review.rating;
    review.comment = req.body.comment || review.comment;
    await review.save();

    await updateProductRating(review.product);

    const populated = await review.populate("user", "name avatar");
    res.json(populated);
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
};

// DELETE /api/reviews/:id
exports.deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    if (review.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const productId = review.product;
    await Review.findByIdAndDelete(req.params.id);

    await updateProductRating(productId);

    res.json({ message: "Review deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
};
```

**Step 2: Commit**

```bash
git add server/controllers/reviewController.js
git commit -m "feat: add review controller with CRUD and rating aggregation"
```

---

### Task 4: Create Review Routes and Register in Server

**Files:**
- Create: `server/routes/reviewRoutes.js`
- Modify: `server/server.js`

**Step 1: Create the routes file**

```js
const express = require("express");
const router = express.Router();

const {
  getProductReviews,
  createReview,
  updateReview,
  deleteReview,
} = require("../controllers/reviewController");

const protect = require("../middleware/authMiddleware");

// Public: get reviews for a product
router.get("/product/:productId", getProductReviews);

// Protected: create review
router.post("/product/:productId", protect, createReview);

// Protected: update own review
router.put("/:id", protect, updateReview);

// Protected: delete own review
router.delete("/:id", protect, deleteReview);

module.exports = router;
```

**Step 2: Register in server.js**

Add the import after `const aiRoutes = require("./routes/aiRoutes");` (line 16):

```js
const reviewRoutes = require("./routes/reviewRoutes");
```

Add the route registration after `app.use("/api/ai", aiRoutes);` (line 53):

```js
app.use("/api/reviews", reviewRoutes);
```

**Step 3: Commit**

```bash
git add server/routes/reviewRoutes.js server/server.js
git commit -m "feat: add review API routes and register in server"
```

---

### Task 5: Add Review Section to ProductDetails.jsx

**Files:**
- Modify: `src/pages/ProductDetails.jsx`

This is the largest task. The changes are:

**Step 1: Add imports**

At the top of the file, add `FaRegStar, FaStarHalfAlt, FaEdit, FaTrash` to the react-icons import.

Add `useAuth` import:
```js
import { useAuth } from "../context/AuthContext";
```

**Step 2: Add review state and fetch logic**

Inside the component function, after the existing state declarations (after line 55), add:

```js
const { user } = useAuth();

const [reviews, setReviews] = useState([]);
const [reviewRating, setReviewRating] = useState(5);
const [reviewComment, setReviewComment] = useState("");
const [reviewHover, setReviewHover] = useState(0);
const [submitting, setSubmitting] = useState(false);
const [editingReview, setEditingReview] = useState(null);
```

In the existing `fetchProduct` useEffect (inside the try block, after `setProducts(productsRes.data)`), add:

```js
// Fetch reviews
const reviewsRes = await API.get(`/reviews/product/${id}`);
setReviews(reviewsRes.data);
```

**Step 3: Add review submission handlers**

After the `handleBuyNow` function (after line 192), add:

```js
// SUBMIT REVIEW
const handleSubmitReview = async () => {
  if (!reviewComment.trim()) {
    toast.error("Please write a comment");
    return;
  }

  try {
    setSubmitting(true);
    if (editingReview) {
      const res = await API.put(`/reviews/${editingReview._id}`, {
        rating: reviewRating,
        comment: reviewComment,
      });
      setReviews(reviews.map((r) => (r._id === editingReview._id ? res.data : r)));
      setEditingReview(null);
      toast.success("Review Updated");
    } else {
      const res = await API.post(`/reviews/product/${id}`, {
        rating: reviewRating,
        comment: reviewComment,
      });
      setReviews([res.data, ...reviews]);
      toast.success("Review Added");
    }
    setReviewRating(5);
    setReviewComment("");

    // Refresh product to get updated averageRating
    const productRes = await API.get(`/products/${id}`);
    setProduct(productRes.data);
  } catch (error) {
    toast.error(error.response?.data?.message || "Failed to submit review");
  } finally {
    setSubmitting(false);
  }
};

// DELETE REVIEW
const handleDeleteReview = async (reviewId) => {
  try {
    await API.delete(`/reviews/${reviewId}`);
    setReviews(reviews.filter((r) => r._id !== reviewId));
    toast.success("Review Deleted");

    const productRes = await API.get(`/products/${id}`);
    setProduct(productRes.data);
  } catch (error) {
    toast.error("Failed to delete review");
  }
};

// EDIT REVIEW
const handleEditReview = (review) => {
  setEditingReview(review);
  setReviewRating(review.rating);
  setReviewComment(review.comment);
};

// CANCEL EDIT
const handleCancelEdit = () => {
  setEditingReview(null);
  setReviewRating(5);
  setReviewComment("");
};

// Check if current user already reviewed
const userReview = user ? reviews.find((r) => r.user._id === user._id) : null;

// Helper: render stars
const renderStars = (rating) => {
  const stars = [];
  const fullStars = Math.floor(rating);
  const hasHalf = rating - fullStars >= 0.5;

  for (let i = 0; i < fullStars; i++) {
    stars.push(<FaStar key={i} className="text-yellow-500" />);
  }
  if (hasHalf) {
    stars.push(<FaStarHalfAlt key="half" className="text-yellow-500" />);
  }
  const remaining = 5 - stars.length;
  for (let i = 0; i < remaining; i++) {
    stars.push(<FaRegStar key={`empty-${i}`} className="text-yellow-500" />);
  }
  return stars;
};

// Helper: format date
const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};
```

**Step 4: Replace hardcoded rating display**

Replace the rating section (lines 251-267) from:
```jsx
{/* RATING */}
<div className="flex items-center gap-4 mb-6">
  <div className="flex items-center text-yellow-500 text-lg">
    <FaStar />
    <span className="ml-2 font-bold">
      {product.rating || 4.8}
    </span>
  </div>
  <span className="text-gray-500">
    ({product.reviews || 124}{" "}Reviews)
  </span>
</div>
```

With:
```jsx
{/* RATING */}
<div className="flex items-center gap-4 mb-6">
  <div className="flex items-center text-lg gap-1">
    {renderStars(product.averageRating || 0)}
    <span className="ml-2 font-bold">
      {(product.averageRating || 0).toFixed(1)}
    </span>
  </div>
  <span className="text-gray-500">
    ({product.numReviews || 0} Reviews)
  </span>
</div>
```

**Step 5: Add the review section JSX**

After the Related Products section (before the final closing `</div></div>`, around line 477), add the reviews section:

```jsx
{/* REVIEWS SECTION */}
<div className="mt-20">
  <h2 className="text-4xl font-bold mb-10">
    Customer Reviews
  </h2>

  <div className="grid lg:grid-cols-3 gap-10">
    {/* LEFT: Review Form */}
    <div className="lg:col-span-1">
      <div className="bg-white rounded-[30px] shadow-xl p-8 sticky top-10">
        {user ? (
          !userReview || editingReview ? (
            <>
              <h3 className="text-2xl font-bold mb-6">
                {editingReview ? "Edit Your Review" : "Write a Review"}
              </h3>

              {/* Star Selector */}
              <div className="mb-6">
                <label className="font-semibold text-lg block mb-3">
                  Rating
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      onMouseEnter={() => setReviewHover(star)}
                      onMouseLeave={() => setReviewHover(0)}
                      className="text-3xl transition"
                    >
                      <FaStar
                        className={
                          star <= (reviewHover || reviewRating)
                            ? "text-yellow-500"
                            : "text-gray-300"
                        }
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Comment */}
              <div className="mb-6">
                <label className="font-semibold text-lg block mb-3">
                  Comment
                </label>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  rows={4}
                  placeholder="Share your experience..."
                  className="w-full border-2 border-gray-200 rounded-2xl p-4 focus:border-blue-500 focus:outline-none resize-none"
                />
              </div>

              {/* Submit */}
              <button
                onClick={handleSubmitReview}
                disabled={submitting}
                className="w-full bg-blue-600 text-white py-4 rounded-2xl font-semibold text-lg hover:bg-blue-700 transition disabled:opacity-50"
              >
                {submitting
                  ? "Submitting..."
                  : editingReview
                  ? "Update Review"
                  : "Submit Review"}
              </button>

              {editingReview && (
                <button
                  onClick={handleCancelEdit}
                  className="w-full mt-3 border-2 border-gray-300 py-4 rounded-2xl font-semibold text-lg hover:bg-gray-100 transition"
                >
                  Cancel
                </button>
              )}
            </>
          ) : (
            <div className="text-center py-4">
              <p className="text-gray-600 text-lg">
                You have already reviewed this product.
              </p>
            </div>
          )
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-600 text-lg mb-4">
              Please log in to write a review.
            </p>
            <Link
              to="/auth"
              className="bg-blue-600 text-white px-8 py-3 rounded-2xl font-semibold hover:bg-blue-700 transition inline-block"
            >
              Login
            </Link>
          </div>
        )}
      </div>
    </div>

    {/* RIGHT: Review List */}
    <div className="lg:col-span-2">
      {reviews.length === 0 ? (
        <div className="bg-white rounded-[30px] shadow-xl p-12 text-center">
          <p className="text-gray-500 text-xl">
            No reviews yet. Be the first to review!
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {reviews.map((review) => (
            <div
              key={review._id}
              className="bg-white rounded-[30px] shadow-xl p-8"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <img
                    src={review.user.avatar}
                    alt={review.user.name}
                    className="w-14 h-14 rounded-full object-cover"
                  />
                  <div>
                    <h4 className="font-bold text-lg">
                      {review.user.name}
                    </h4>
                    <p className="text-gray-500 text-sm">
                      {formatDate(review.createdAt)}
                    </p>
                  </div>
                </div>

                {user && user._id === review.user._id && (
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleEditReview(review)}
                      className="text-blue-600 hover:text-blue-800 p-2"
                    >
                      <FaEdit />
                    </button>
                    <button
                      onClick={() => handleDeleteReview(review._id)}
                      className="text-red-500 hover:text-red-700 p-2"
                    >
                      <FaTrash />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex gap-1 mt-4">
                {renderStars(review.rating)}
              </div>

              <p className="mt-4 text-gray-700 text-lg leading-8">
                {review.comment}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  </div>
</div>
```

**Step 6: Commit**

```bash
git add src/pages/ProductDetails.jsx
git commit -m "feat: add review section to product detail page"
```

---

### Task 6: Replace Fake Ratings on Other Pages

**Files:**
- Modify: `src/pages/Home.jsx` (lines 322-328)
- Modify: `src/pages/Products.jsx` (lines 384-393)
- Modify: `src/pages/SearchResults.jsx` (lines 220-233)

**Step 1: Home.jsx**

Replace the rating block (lines 322-328):
```jsx
{/* RATING */}
<div className="flex items-center gap-2 text-yellow-500 mt-4">
  <FaStar />
  <span className="text-gray-700 font-semibold">
    {product.rating || 4.8}
  </span>
</div>
```

With:
```jsx
{/* RATING */}
<div className="flex items-center gap-2 text-yellow-500 mt-4">
  <FaStar />
  <span className="text-gray-700 font-semibold">
    {(product.averageRating || 0).toFixed(1)}
  </span>
  <span className="text-gray-500 text-sm">
    ({product.numReviews || 0})
  </span>
</div>
```

**Step 2: Products.jsx**

Replace the hardcoded 5-star rating (lines 384-393):
```jsx
{/* RATING */}
<div className="flex items-center gap-1 text-yellow-500 mt-3">
  <FaStar />
  <FaStar />
  <FaStar />
  <FaStar />
  <FaStar />
  <span className="text-gray-500 ml-2">
    (4.9)
  </span>
```

With:
```jsx
{/* RATING */}
<div className="flex items-center gap-1 text-yellow-500 mt-3">
  <FaStar />
  <span className="text-gray-700 font-semibold ml-1">
    {(product.averageRating || 0).toFixed(1)}
  </span>
  <span className="text-gray-500 ml-2">
    ({product.numReviews || 0})
  </span>
```

**Step 3: SearchResults.jsx**

Replace the hardcoded rating (lines 220-234):
```jsx
{/* RATING */}
<div className="flex items-center gap-1 text-yellow-500 mt-3">
  <FaStar />
  <FaStar />
  <FaStar />
  <FaStar />
  <FaStar />
  <span className="text-gray-500 ml-2">
    ({product.rating || 4.9})
  </span>
</div>
```

With:
```jsx
{/* RATING */}
<div className="flex items-center gap-1 text-yellow-500 mt-3">
  <FaStar />
  <span className="text-gray-700 font-semibold ml-1">
    {(product.averageRating || 0).toFixed(1)}
  </span>
  <span className="text-gray-500 ml-2">
    ({product.numReviews || 0})
  </span>
</div>
```

**Step 4: Commit**

```bash
git add src/pages/Home.jsx src/pages/Products.jsx src/pages/SearchResults.jsx
git commit -m "feat: replace hardcoded ratings with real data on all product pages"
```
