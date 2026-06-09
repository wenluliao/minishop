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
