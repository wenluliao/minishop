// src/components/reviews/ReviewForm.jsx

import {
  useState,
} from "react";

import { FaStar } from "react-icons/fa";

import toast from "react-hot-toast";

import API from "../../services/api";

export default function ReviewForm({
  productId,
  existingReview,
  onReviewSubmitted,
  onCancel,
}) {
  const [rating, setRating] =
    useState(
      existingReview?.rating || 0
    );

  const [hoveredRating, setHoveredRating] =
    useState(0);

  const [comment, setComment] =
    useState(
      existingReview?.comment || ""
    );

  const [submitting, setSubmitting] =
    useState(false);

  const isEditing = !!existingReview;

  const handleSubmit =
    async (e) => {
      e.preventDefault();

      if (rating === 0) {
        toast.error(
          "Please select a rating"
        );
        return;
      }

      if (!comment.trim()) {
        toast.error(
          "Please write a comment"
        );
        return;
      }

      try {
        setSubmitting(true);

        if (isEditing) {
          await API.put(
            `/reviews/${existingReview._id}`,
            { rating, comment }
          );
          toast.success(
            "Review updated!"
          );
        } else {
          await API.post(
            "/reviews",
            {
              product: productId,
              rating,
              comment,
            }
          );
          toast.success(
            "Review posted!"
          );
        }

        onReviewSubmitted();
      } catch (error) {
        toast.error(
          error.response?.data
            ?.message ||
            "Failed to submit review"
        );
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
        {isEditing
          ? "Edit Your Review"
          : "Write a Review"}
      </h3>

      {/* STAR RATING */}
      <div className="flex items-center gap-2 mb-6">
        <span className="font-semibold mr-2">
          Rating:
        </span>
        {[1, 2, 3, 4, 5].map(
          (star) => (
            <FaStar
              key={star}
              className={`text-3xl cursor-pointer transition ${
                star <=
                (hoveredRating ||
                  rating)
                  ? "text-yellow-400"
                  : "text-gray-300"
              }`}
              onMouseEnter={() =>
                setHoveredRating(star)
              }
              onMouseLeave={() =>
                setHoveredRating(0)
              }
              onClick={() =>
                setRating(star)
              }
            />
          )
        )}
        {rating > 0 && (
          <span className="ml-3 text-gray-500">
            {rating}/5
          </span>
        )}
      </div>

      {/* COMMENT */}
      <textarea
        value={comment}
        onChange={(e) =>
          setComment(e.target.value)
        }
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
