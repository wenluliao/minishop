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
