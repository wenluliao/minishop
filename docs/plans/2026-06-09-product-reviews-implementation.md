# Product Reviews - Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a review system to the product detail page where logged-in users can view, create, edit, and delete reviews with 1-5 star ratings.

**Architecture:** Independent `Review` Mongoose model linked to Product and User via ObjectId. Express REST API for CRUD operations. Two React components (ReviewForm + ReviewList) integrated into the existing ProductDetails page, replacing hardcoded rating data.

**Tech Stack:** Express, Mongoose, React, Tailwind CSS, react-icons, react-hot-toast, axios

---

### Task 1: Create Review Model

**Files:**
- Create: `server/models/Review.js`

**Step 1: Create the Review model**

```js
// server/models/Review.js

const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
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
      maxlength: 1000,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// One review per user per product
reviewSchema.index({ product: 1, user: 1 }, { unique: true });

module.exports = mongoose.model("Review", reviewSchema);
```

**Step 2: Verify file created**

Run: `cat server/models/Review.js | head -5`
Expected: File exists with the schema definition.

**Step 3: Commit**

```bash
git add server/models/Review.js
git commit -m "feat: add Review model with compound unique index"
```

---

### Task 2: Create Review Controller

**Files:**
- Create: `server/controllers/reviewController.js`

**Step 1: Create the controller with all 5 endpoints**

```js
// server/controllers/reviewController.js

const Review = require("../models/Review");

// GET ALL REVIEWS FOR A PRODUCT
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

// GET RATING SUMMARY FOR A PRODUCT
exports.getReviewSummary = async (req, res) => {
  try {
    const reviews = await Review.find({ product: req.params.productId });

    const count = reviews.length;
    const avgRating = count > 0
      ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / count) * 10) / 10
      : 0;

    // Distribution: how many reviews per star level
    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviews.forEach((r) => {
      distribution[r.rating]++;
    });

    res.json({ avgRating, count, distribution });
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
};

// CREATE REVIEW
exports.createReview = async (req, res) => {
  try {
    const { product, rating, comment } = req.body;

    // Check if user already reviewed this product
    const existing = await Review.findOne({
      product,
      user: req.user._id,
    });

    if (existing) {
      return res.status(400).json({
        message: "You have already reviewed this product. Edit your existing review instead.",
      });
    }

    const review = await Review.create({
      product,
      user: req.user._id,
      rating,
      comment,
    });

    // Populate user info for the response
    await review.populate("user", "name avatar");

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
};

// UPDATE REVIEW
exports.updateReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    // Only the review author can update
    if (review.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const { rating, comment } = req.body;
    review.rating = rating;
    review.comment = comment;
    await review.save();

    await review.populate("user", "name avatar");

    res.json(review);
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
};

// DELETE REVIEW
exports.deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    // Only the review author can delete
    if (review.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    await Review.findByIdAndDelete(req.params.id);

    res.json({ message: "Review deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
};
```

**Step 2: Verify file created**

Run: `cat server/controllers/reviewController.js | head -5`
Expected: File exists with `getProductReviews` export.

**Step 3: Commit**

```bash
git add server/controllers/reviewController.js
git commit -m "feat: add review controller with CRUD + summary endpoints"
```

---

### Task 3: Create Review Routes & Register in Server

**Files:**
- Create: `server/routes/reviewRoutes.js`
- Modify: `server/server.js`

**Step 1: Create review routes file**

```js
// server/routes/reviewRoutes.js

const express = require("express");
const router = express.Router();

const {
  getProductReviews,
  getReviewSummary,
  createReview,
  updateReview,
  deleteReview,
} = require("../controllers/reviewController");

const protect = require("../middleware/authMiddleware");

// PUBLIC - get reviews and summary for a product
router.get("/product/:productId", getProductReviews);
router.get("/summary/:productId", getReviewSummary);

// PROTECTED - create, update, delete
router.post("/", protect, createReview);
router.put("/:id", protect, updateReview);
router.delete("/:id", protect, deleteReview);

module.exports = router;
```

**Step 2: Register routes in server.js**

Add the require at the top with other route imports (around line 15):

```js
const reviewRoutes = require("./routes/reviewRoutes");
```

Add the route registration after the other `app.use` lines (around line 53):

```js
app.use("/api/reviews", reviewRoutes);
```

**Step 3: Verify routes work**

Run: `cd server && node -e "require('./routes/reviewRoutes')"`
Expected: No error (module loads successfully).

**Step 4: Commit**

```bash
git add server/routes/reviewRoutes.js server/server.js
git commit -m "feat: add review routes and register in server"
```

---

### Task 4: Create ReviewForm Component

**Files:**
- Create: `src/components/reviews/ReviewForm.jsx`

**Step 1: Create the review form with star rating picker**

```jsx
// src/components/reviews/ReviewForm.jsx

import { useState } from "react";
import { FaStar } from "react-icons/fa";
import toast from "react-hot-toast";
import API from "../../services/api";

export default function ReviewForm({
  productId,
  existingReview,
  onReviewSubmitted,
  onCancel,
}) {
  const [rating, setRating] = useState(existingReview?.rating || 0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState(existingReview?.comment || "");
  const [submitting, setSubmitting] = useState(false);

  const isEditing = !!existingReview;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (rating === 0) {
      toast.error("Please select a rating");
      return;
    }

    if (!comment.trim()) {
      toast.error("Please write a comment");
      return;
    }

    try {
      setSubmitting(true);

      if (isEditing) {
        await API.put(`/reviews/${existingReview._id}`, { rating, comment });
        toast.success("Review updated!");
      } else {
        await API.post("/reviews", { product: productId, rating, comment });
        toast.success("Review posted!");
      }

      onReviewSubmitted();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to submit review");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-gray-50 rounded-[25px] p-8"
    >
      <h3 className="text-2xl font-bold mb-6">
        {isEditing ? "Edit Your Review" : "Write a Review"}
      </h3>

      {/* STAR RATING */}
      <div className="flex items-center gap-2 mb-6">
        <span className="font-semibold mr-2">Rating:</span>
        {[1, 2, 3, 4, 5].map((star) => (
          <FaStar
            key={star}
            className={`text-3xl cursor-pointer transition ${
              star <= (hoveredRating || rating)
                ? "text-yellow-400"
                : "text-gray-300"
            }`}
            onMouseEnter={() => setHoveredRating(star)}
            onMouseLeave={() => setHoveredRating(0)}
            onClick={() => setRating(star)}
          />
        ))}
        {rating > 0 && (
          <span className="ml-3 text-gray-500">{rating}/5</span>
        )}
      </div>

      {/* COMMENT */}
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Share your experience with this product..."
        maxLength={1000}
        rows={4}
        className="w-full border-2 border-gray-200 rounded-2xl p-4 text-lg focus:border-blue-500 focus:outline-none resize-none"
      />
      <div className="text-right text-sm text-gray-400 mb-6">
        {comment.length}/1000
      </div>

      {/* BUTTONS */}
      <div className="flex gap-4">
        <button
          type="submit"
          disabled={submitting}
          className="bg-blue-600 text-white px-8 py-3 rounded-2xl font-semibold hover:bg-blue-700 transition disabled:opacity-50"
        >
          {submitting
            ? "Submitting..."
            : isEditing
            ? "Update Review"
            : "Post Review"}
        </button>

        {isEditing && (
          <button
            type="button"
            onClick={onCancel}
            className="border-2 border-gray-300 px-8 py-3 rounded-2xl font-semibold hover:bg-gray-100 transition"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
```

**Step 2: Verify file created**

Run: Verify the file exists at `src/components/reviews/ReviewForm.jsx`

**Step 3: Commit**

```bash
git add src/components/reviews/ReviewForm.jsx
git commit -m "feat: add ReviewForm component with star rating picker"
```

---

### Task 5: Create ReviewList Component

**Files:**
- Create: `src/components/reviews/ReviewList.jsx`

**Step 1: Create the review list with summary header**

```jsx
// src/components/reviews/ReviewList.jsx

import { useState } from "react";
import { FaStar } from "react-icons/fa";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";
import API from "../../services/api";
import ReviewForm from "./ReviewForm";

export default function ReviewList({
  reviews,
  summary,
  productId,
  onRefresh,
}) {
  const { user } = useAuth();
  const [editingReview, setEditingReview] = useState(null);
  const [showForm, setShowForm] = useState(false);

  // Check if current user has already reviewed
  const userReview = reviews.find((r) => r.user?._id === user?._id);
  const canWrite = user && !userReview && !showForm;

  const handleDelete = async (reviewId) => {
    if (!confirm("Delete this review?")) return;

    try {
      await API.delete(`/reviews/${reviewId}`);
      toast.success("Review deleted");
      onRefresh();
    } catch (error) {
      toast.error("Failed to delete review");
    }
  };

  const handleEditComplete = () => {
    setEditingReview(null);
    onRefresh();
  };

  const handleSubmitComplete = () => {
    setShowForm(false);
    onRefresh();
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Star display helper
  const renderStars = (rating) =>
    [1, 2, 3, 4, 5].map((star) => (
      <FaStar
        key={star}
        className={star <= rating ? "text-yellow-400" : "text-gray-300"}
      />
    ));

  return (
    <div className="mt-16">
      {/* SECTION TITLE */}
      <h2 className="text-4xl font-bold mb-8">Customer Reviews</h2>

      {/* RATING SUMMARY */}
      {summary && summary.count > 0 && (
        <div className="bg-white rounded-[30px] p-8 shadow-lg mb-10 flex flex-col sm:flex-row gap-8 items-center">
          {/* Left: Average */}
          <div className="text-center sm:border-r sm:pr-10">
            <div className="text-6xl font-bold text-blue-600">
              {summary.avgRating}
            </div>
            <div className="flex justify-center mt-2 text-xl">
              {renderStars(Math.round(summary.avgRating))}
            </div>
            <div className="text-gray-500 mt-2">
              {summary.count} review{summary.count !== 1 ? "s" : ""}
            </div>
          </div>

          {/* Right: Distribution */}
          <div className="flex-1 w-full">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = summary.distribution[star] || 0;
              const pct = summary.count > 0
                ? Math.round((count / summary.count) * 100)
                : 0;
              return (
                <div key={star} className="flex items-center gap-3 mb-2">
                  <span className="w-8 text-sm font-semibold">{star}</span>
                  <FaStar className="text-yellow-400 text-sm" />
                  <div className="flex-1 bg-gray-200 rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-yellow-400 h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-10 text-sm text-gray-500 text-right">
                    {pct}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* WRITE REVIEW BUTTON / LOGIN PROMPT */}
      {canWrite && (
        <button
          onClick={() => setShowForm(true)}
          className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-semibold hover:bg-blue-700 transition mb-8 text-lg"
        >
          Write a Review
        </button>
      )}

      {!user && (
        <div className="bg-gray-50 rounded-2xl p-6 text-center text-gray-500 mb-8">
          Please <a href="/auth" className="text-blue-600 font-semibold hover:underline">log in</a> to write a review.
        </div>
      )}

      {/* REVIEW FORM */}
      {showForm && (
        <div className="mb-8">
          <ReviewForm
            productId={productId}
            onReviewSubmitted={handleSubmitComplete}
            onCancel={() => setShowForm(false)}
          />
        </div>
      )}

      {/* EDIT FORM */}
      {editingReview && (
        <div className="mb-8">
          <ReviewForm
            productId={productId}
            existingReview={editingReview}
            onReviewSubmitted={handleEditComplete}
            onCancel={() => setEditingReview(null)}
          />
        </div>
      )}

      {/* REVIEWS LIST */}
      {reviews.length === 0 ? (
        <div className="text-center py-16 text-gray-400 text-xl">
          No reviews yet. Be the first to review this product!
        </div>
      ) : (
        <div className="space-y-6">
          {reviews.map((review) => (
            <div
              key={review._id}
              className="bg-white rounded-[25px] p-6 shadow-md"
            >
              {/* Header: user info + date */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-4">
                  <img
                    src={review.user?.avatar || "https://i.pravatar.cc/300"}
                    alt={review.user?.name || "User"}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <div>
                    <div className="font-bold text-lg">
                      {review.user?.name || "Anonymous"}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex text-sm">
                        {renderStars(review.rating)}
                      </div>
                      <span className="text-gray-400 text-sm">
                        {formatDate(review.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Edit/Delete for own review */}
                {user && review.user?._id === user._id && !editingReview && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditingReview(review)}
                      className="text-blue-600 hover:text-blue-800 font-semibold text-sm"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(review._id)}
                      className="text-red-500 hover:text-red-700 font-semibold text-sm"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>

              {/* Comment text */}
              <p className="text-gray-700 text-lg leading-8">
                {review.comment}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

**Step 2: Verify file created**

Run: Verify the file exists at `src/components/reviews/ReviewList.jsx`

**Step 3: Commit**

```bash
git add src/components/reviews/ReviewList.jsx
git commit -m "feat: add ReviewList component with rating summary and CRUD actions"
```

---

### Task 6: Integrate Reviews into ProductDetails Page

**Files:**
- Modify: `src/pages/ProductDetails.jsx`

**Step 1: Add review imports and state**

Add these imports at the top of ProductDetails.jsx (after existing imports around line 29-31):

```jsx
import ReviewList from "../components/reviews/ReviewList";
import { useAuth } from "../context/AuthContext";
```

Add state variables inside the component (after the existing state declarations around line 55):

```jsx
const { user } = useAuth();

const [reviews, setReviews] = useState([]);
const [reviewSummary, setReviewSummary] = useState(null);
```

**Step 2: Add fetch functions**

Add the review fetching logic inside the component, after existing state:

```jsx
// Fetch reviews
const fetchReviews = async () => {
  try {
    const [reviewsRes, summaryRes] = await Promise.all([
      API.get(`/reviews/product/${id}`),
      API.get(`/reviews/summary/${id}`),
    ]);
    setReviews(reviewsRes.data);
    setReviewSummary(summaryRes.data);
  } catch (error) {
    console.error("Failed to fetch reviews:", error);
  }
};

// Fetch reviews on mount (after product loads)
useEffect(() => {
  if (id) {
    fetchReviews();
  }
}, [id]);
```

**Step 3: Replace hardcoded rating display**

Replace the hardcoded RATING section in the JSX (lines ~251-267):

```jsx
{/* RATING */}
<div className="flex items-center gap-4 mb-6">
  <div className="flex items-center text-yellow-500 text-lg">
    <FaStar />
    <span className="ml-2 font-bold">
      {reviewSummary?.avgRating || "—"}
    </span>
  </div>
  <span className="text-gray-500">
    ({reviewSummary?.count || 0} Reviews)
  </span>
</div>
```

**Step 4: Add ReviewList between product card and Related Products**

Insert the ReviewList component after the closing `</div>` of the main product card (line ~420) and before the Related Products section (line ~422):

```jsx
{/* REVIEWS */}
<ReviewList
  reviews={reviews}
  summary={reviewSummary}
  productId={id}
  onRefresh={fetchReviews}
/>
```

**Step 5: Verify the page renders**

Start the dev server and navigate to a product detail page. Verify:
- Rating shows "—" and "0 Reviews" (since no reviews exist yet)
- "Write a Review" button appears when logged in
- Login prompt appears when not logged in
- Related Products still renders below

**Step 6: Commit**

```bash
git add src/pages/ProductDetails.jsx
git commit -m "feat: integrate review components into product details page"
```

---

### Task 7: End-to-End Verification

**Step 1: Start the servers**

```bash
cd server && npm start
# In another terminal:
npm run dev
```

**Step 2: Test the full flow manually**

1. Navigate to a product detail page while logged in
2. Verify "Write a Review" button appears
3. Click it, pick 4 stars, write a comment, submit
4. Verify the review appears in the list immediately
5. Verify the rating summary updates (shows 4.0, 1 review, 100% on 4-star)
6. Click "Edit" on your review, change to 5 stars, update
7. Verify the summary updates to 5.0
8. Click "Delete", confirm
9. Verify the review disappears and summary resets
10. Verify the product page rating section shows real data (or "—" if no reviews)
11. Log out, verify you see login prompt instead of write button
12. Verify you can still see existing reviews as a guest

**Step 3: Final commit if any fixes needed**

```bash
git add -A
git commit -m "fix: resolve any e2e issues found during verification"
```
