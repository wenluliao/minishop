// server/routes/reviewRoutes.js

const express = require("express");

const router = express.Router();

const {
  getProductReviews,
  getReviewSummary,
  createReview,
  updateReview,
  deleteReview,
} = require(
  "../controllers/reviewController"
);

const protect = require(
  "../middleware/authMiddleware"
);

// PUBLIC - get reviews and summary
router.get(
  "/product/:productId",
  getProductReviews
);

router.get(
  "/summary/:productId",
  getReviewSummary
);

// PROTECTED - create, update, delete
router.post(
  "/",
  protect,
  createReview
);

router.put(
  "/:id",
  protect,
  updateReview
);

router.delete(
  "/:id",
  protect,
  deleteReview
);

module.exports = router;
