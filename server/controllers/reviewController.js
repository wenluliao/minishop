// server/controllers/reviewController.js

const Review = require("../models/Review");

// GET ALL REVIEWS FOR A PRODUCT
exports.getProductReviews = async (
  req,
  res
) => {
  try {
    const reviews =
      await Review.find({
        product:
          req.params.productId,
      })
        .populate("user", "name avatar")
        .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (error) {
    res.status(500).json({
      message: "Server Error",
    });
  }
};

// GET RATING SUMMARY FOR A PRODUCT
exports.getReviewSummary = async (
  req,
  res
) => {
  try {
    const reviews =
      await Review.find({
        product:
          req.params.productId,
      });

    const count = reviews.length;

    const avgRating =
      count > 0
        ? Math.round(
            (reviews.reduce(
              (sum, r) =>
                sum + r.rating,
              0
            ) /
              count) *
              10
          ) / 10
        : 0;

    const distribution = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    reviews.forEach((r) => {
      distribution[r.rating]++;
    });

    res.json({
      avgRating,
      count,
      distribution,
    });
  } catch (error) {
    res.status(500).json({
      message: "Server Error",
    });
  }
};

// CREATE REVIEW
exports.createReview = async (
  req,
  res
) => {
  try {
    const {
      product,
      rating,
      comment,
    } = req.body;

    // Check if user already reviewed
    const existing =
      await Review.findOne({
        product,
        user: req.user._id,
      });

    if (existing) {
      return res.status(400).json({
        message:
          "You have already reviewed this product. Edit your existing review instead.",
      });
    }

    const review =
      await Review.create({
        product,
        user: req.user._id,
        rating,
        comment,
      });

    await review.populate(
      "user",
      "name avatar"
    );

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({
      message: "Server Error",
    });
  }
};

// UPDATE REVIEW
exports.updateReview = async (
  req,
  res
) => {
  try {
    const review =
      await Review.findById(
        req.params.id
      );

    if (!review) {
      return res
        .status(404)
        .json({
          message:
            "Review not found",
        });
    }

    // Only the review author can update
    if (
      review.user.toString() !==
      req.user._id.toString()
    ) {
      return res
        .status(403)
        .json({
          message:
            "Not authorized",
        });
    }

    const { rating, comment } =
      req.body;

    review.rating = rating;
    review.comment = comment;
    await review.save();

    await review.populate(
      "user",
      "name avatar"
    );

    res.json(review);
  } catch (error) {
    res.status(500).json({
      message: "Server Error",
    });
  }
};

// DELETE REVIEW
exports.deleteReview = async (
  req,
  res
) => {
  try {
    const review =
      await Review.findById(
        req.params.id
      );

    if (!review) {
      return res
        .status(404)
        .json({
          message:
            "Review not found",
        });
    }

    // Only the review author can delete
    if (
      review.user.toString() !==
      req.user._id.toString()
    ) {
      return res
        .status(403)
        .json({
          message:
            "Not authorized",
        });
    }

    await Review.findByIdAndDelete(
      req.params.id
    );

    res.json({
      message: "Review deleted",
    });
  } catch (error) {
    res.status(500).json({
      message: "Server Error",
    });
  }
};
