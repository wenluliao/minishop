const Cart = require("../models/Cart");
const Product = require("../models/Product");

//
// GET CART
//
exports.getCart =
  async (req, res) => {
    try {
      let cart =
        await Cart.findOne({
          user: req.user._id,
        });

      // CREATE EMPTY CART
      if (!cart) {
        cart =
          await Cart.create({
            user: req.user._id,

            items: [],
          });
      }

      res.json(cart);
    } catch (error) {
      console.log(error);

      res.status(500).json({
        message:
          "Server Error",
      });
    }
  };

//
// ADD TO CART
//
exports.addToCart =
  async (req, res) => {
    try {
      const {
        productId,
        title,
        price,
        image,
        quantity,
      } = req.body;

      const requestedQty = quantity || 1;

      // 库存检查
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({
          message: "商品不存在",
        });
      }

      let cart = await Cart.findOne({ user: req.user._id });
      if (!cart) {
        cart = await Cart.create({ user: req.user._id, items: [] });
      }

      const existingItem = cart.items.find(
        (item) => item.productId.toString() === productId
      );
      const currentQty = existingItem ? existingItem.quantity : 0;
      const newQty = currentQty + requestedQty;

      if (newQty > product.stock) {
        return res.status(400).json({
          message: `库存不足：「${product.title}」库存仅剩 ${product.stock} 件，购物车已有 ${currentQty} 件，无法再添加 ${requestedQty} 件`,
          availableStock: product.stock,
          currentCartQty: currentQty,
        });
      }

      if (existingItem) {
        existingItem.quantity = newQty;
      } else {
        cart.items.push({
          productId,
          title,
          price,
          image,
          quantity: requestedQty,
        });
      }

      await cart.save();
      res.json(cart);
    } catch (error) {
      console.log(error);

      res.status(500).json({
        message:
          "Server Error",
      });
    }
  };

//
// REMOVE ITEM
//
exports.removeFromCart =
  async (req, res) => {
    try {
      const cart =
        await Cart.findOne({
          user: req.user._id,
        });

      if (!cart) {
        return res
          .status(404)
          .json({
            message:
              "Cart Not Found",
          });
      }

      cart.items =
        cart.items.filter(
          (item) =>
            item.productId.toString() !==
            req.params.id
        );

      await cart.save();

      res.json(cart);
    } catch (error) {
      console.log(error);

      res.status(500).json({
        message:
          "Server Error",
      });
    }
  };

//
// CLEAR CART
//
exports.clearCart =
  async (req, res) => {
    try {
      const cart =
        await Cart.findOne({
          user: req.user._id,
        });

      if (!cart) {
        return res
          .status(404)
          .json({
            message:
              "Cart Not Found",
          });
      }

      cart.items = [];

      await cart.save();

      res.json({
        message:
          "Cart Cleared",
      });
    } catch (error) {
      console.log(error);

      res.status(500).json({
        message:
          "Server Error",
      });
    }
  };