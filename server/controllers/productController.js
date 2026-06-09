const Product = require("../models/Product");

// ── SEARCH CACHE ──────────────────────────────────
const searchCache = new Map();
const CACHE_TTL = 60 * 1000; // 60 seconds
const MAX_CACHE_SIZE = 100;

function getCached(key) {
  const entry = searchCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL) {
    searchCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key, data) {
  // evict oldest entries when cache is full
  if (searchCache.size >= MAX_CACHE_SIZE) {
    const oldest = searchCache.keys().next().value;
    searchCache.delete(oldest);
  }
  searchCache.set(key, { data, timestamp: Date.now() });
}

// Invalidate cache when products change
function invalidateSearchCache() {
  searchCache.clear();
}
// ──────────────────────────────────────────────────

// GET ALL PRODUCTS
exports.getProducts = async (
  req,
  res
) => {
  try {
    const products =
      await Product.find().sort({
        createdAt: -1,
      });

    res.json(products);
  } catch (error) {
    res.status(500).json({
      message:
        "Server Error",
    });
  }
};

// GET SINGLE PRODUCT
exports.getProduct = async (
  req,
  res
) => {
  try {
    const product =
      await Product.findById(
        req.params.id
      );

    if (!product) {
      return res
        .status(404)
        .json({
          message:
            "Product not found",
        });
    }

    res.json(product);
  } catch (error) {
    res.status(500).json({
      message:
        "Server Error",
    });
  }
};

// ADD PRODUCT
exports.createProduct = async (
  req,
  res
) => {
  try {
    const {
      title,
      price,
      category,
      brand,
      description,
      images,
      stock,
      featured,
    } = req.body;

    const product =
      await Product.create({
        title,

        price,

        category,

        brand,

        description,

        images,

        stock,

        featured,
      });

    res.status(201).json(
      product
    );

    invalidateSearchCache();
  } catch (error) {
    res.status(500).json({
      message:
        "Server Error",
    });
  }
};

// UPDATE PRODUCT
exports.updateProduct = async (
  req,
  res
) => {
  try {
    const product =
      await Product.findById(
        req.params.id
      );

    if (!product) {
      return res
        .status(404)
        .json({
          message:
            "Product not found",
        });
    }

    const updatedProduct =
      await Product.findByIdAndUpdate(
        req.params.id,

        req.body,

        {
          new: true,
        }
      );

    res.json(updatedProduct);

    invalidateSearchCache();
  } catch (error) {
    res.status(500).json({
      message:
        "Server Error",
    });
  }
};

// DELETE PRODUCT
exports.deleteProduct = async (
  req,
  res
) => {
  try {
    const product =
      await Product.findById(
        req.params.id
      );

    if (!product) {
      return res
        .status(404)
        .json({
          message:
            "Product not found",
        });
    }

    await Product.findByIdAndDelete(
      req.params.id
    );

    invalidateSearchCache();

    res.json({
      message:
        "Product Deleted",
    });
  } catch (error) {
    res.status(500).json({
      message:
        "Server Error",
    });
  }
};
// SEARCH PRODUCTS (cached + text index fallback)
exports.searchProducts =
  async (req, res) => {
    try {
      const keyword =
        req.query.q?.trim() ||
        "";

      if (!keyword) {
        return res.json([]);
      }

      // CHECK CACHE
      const cacheKey = keyword.toLowerCase();
      const cached = getCached(cacheKey);
      if (cached) {
        return res.json(cached);
      }

      // TRY TEXT INDEX FIRST, FALLBACK TO REGEX
      let products;
      try {
        products = await Product.find({
          $text: { $search: keyword },
        })
          .sort({ score: { $meta: "textScore" } })
          .limit(50);
      } catch {
        // text index not available, use regex
        products = await Product.find({
          $or: [
            { title: { $regex: keyword, $options: "i" } },
            { category: { $regex: keyword, $options: "i" } },
            { brand: { $regex: keyword, $options: "i" } },
          ],
        })
          .sort({ createdAt: -1 })
          .limit(50);
      }

      // STORE IN CACHE
      setCache(cacheKey, products);

      res.json(products);
    } catch (error) {
      console.log(error);

      res.status(500).json({
        message:
          "Search Failed",
        error:
          error.message,
      });
    }
  };