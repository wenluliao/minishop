const express = require("express");

const router =
  express.Router();

const protect = require(
  "../middleware/authMiddleware"
);

const {
  getCart,
  addToCart,
  removeFromCart,
  clearCart,
  updateQuantity,
} = require(
  "../controllers/cartController"
);

// GET CART
router.get(
  "/",
  protect,
  getCart
);

// ADD TO CART
router.post(
  "/",
  protect,
  addToCart
);

// UPDATE QUANTITY
router.put(
  "/:id",
  protect,
  updateQuantity
);

// REMOVE ITEM
router.delete(
  "/:id",
  protect,
  removeFromCart
);

// CLEAR CART
router.delete(
  "/",
  protect,
  clearCart
);

module.exports = router;