// src/components/reviews/ReviewList.jsx

import {
  useState,
} from "react";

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

  const [editingReview, setEditingReview] =
    useState(null);

  const [showForm, setShowForm] =
    useState(false);

  // Check if current user already reviewed
  const userReview = reviews.find(
    (r) => r.user?._id === user?._id
  );

  const canWrite =
    user && !userReview && !showForm;

  const handleDelete =
    async (reviewId) => {
      if (
        !confirm(
          "Delete this review?"
        )
      )
        return;

      try {
        await API.delete(
          `/reviews/${reviewId}`
        );
        toast.success(
          "Review deleted"
        );
        onRefresh();
      } catch (error) {
        toast.error(
          "Failed to delete review"
        );
      }
    };

  const handleEditComplete =
    () => {
      setEditingReview(null);
      onRefresh();
    };

  const handleSubmitComplete =
    () => {
      setShowForm(false);
      onRefresh();
    };

  const formatDate = (dateString) => {
    return new Date(
      dateString
    ).toLocaleDateString("en-US", {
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
        className={
          star <= rating
            ? "text-yellow-400"
            : "text-gray-300"
        }
      />
    ));

  return (
    <div className="mt-16">
      {/* SECTION TITLE */}
      <h2 className="text-4xl font-bold mb-8">
        Customer Reviews
      </h2>

      {/* RATING SUMMARY */}
      {summary && summary.count > 0 && (
        <div className="bg-white rounded-[30px] p-8 shadow-lg mb-10 flex flex-col sm:flex-row gap-8 items-center">
          {/* Left: Average */}
          <div className="text-center sm:border-r sm:pr-10">
            <div className="text-6xl font-bold text-blue-600">
              {summary.avgRating}
            </div>
            <div className="flex justify-center mt-2 text-xl">
              {renderStars(
                Math.round(
                  summary.avgRating
                )
              )}
            </div>
            <div className="text-gray-500 mt-2">
              {summary.count} review
              {summary.count !== 1
                ? "s"
                : ""}
            </div>
          </div>

          {/* Right: Distribution */}
          <div className="flex-1 w-full">
            {[5, 4, 3, 2, 1].map(
              (star) => {
                const count =
                  summary.distribution[
                    star
                  ] || 0;
                const pct =
                  summary.count > 0
                    ? Math.round(
                        (count /
                          summary.count) *
                          100
                      )
                    : 0;
                return (
                  <div
                    key={star}
                    className="flex items-center gap-3 mb-2"
                  >
                    <span className="w-8 text-sm font-semibold">
                      {star}
                    </span>
                    <FaStar className="text-yellow-400 text-sm" />
                    <div className="flex-1 bg-gray-200 rounded-full h-3 overflow-hidden">
                      <div
                        className="bg-yellow-400 h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${pct}%`,
                        }}
                      />
                    </div>
                    <span className="w-10 text-sm text-gray-500 text-right">
                      {pct}%
                    </span>
                  </div>
                );
              }
            )}
          </div>
        </div>
      )}

      {/* WRITE REVIEW BUTTON */}
      {canWrite && (
        <button
          onClick={() =>
            setShowForm(true)
          }
          className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-semibold hover:bg-blue-700 transition mb-8 text-lg"
        >
          Write a Review
        </button>
      )}

      {/* LOGIN PROMPT */}
      {!user && (
        <div className="bg-gray-50 rounded-2xl p-6 text-center text-gray-500 mb-8">
          Please{" "}
          <a
            href="/auth"
            className="text-blue-600 font-semibold hover:underline"
          >
            log in
          </a>{" "}
          to write a review.
        </div>
      )}

      {/* REVIEW FORM (create) */}
      {showForm && (
        <div className="mb-8">
          <ReviewForm
            productId={productId}
            onReviewSubmitted={
              handleSubmitComplete
            }
            onCancel={() =>
              setShowForm(false)
            }
          />
        </div>
      )}

      {/* EDIT FORM */}
      {editingReview && (
        <div className="mb-8">
          <ReviewForm
            productId={productId}
            existingReview={
              editingReview
            }
            onReviewSubmitted={
              handleEditComplete
            }
            onCancel={() =>
              setEditingReview(null)
            }
          />
        </div>
      )}

      {/* REVIEWS LIST */}
      {reviews.length === 0 ? (
        <div className="text-center py-16 text-gray-400 text-xl">
          No reviews yet. Be the first
          to review this product!
        </div>
      ) : (
        <div className="space-y-6">
          {reviews.map((review) => (
            <div
              key={review._id}
              className="bg-white rounded-[25px] p-6 shadow-md"
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-4">
                  <img
                    src={
                      review.user
                        ?.avatar ||
                      "https://i.pravatar.cc/300"
                    }
                    alt={
                      review.user
                        ?.name ||
                      "User"
                    }
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <div>
                    <div className="font-bold text-lg">
                      {review.user
                        ?.name ||
                        "Anonymous"}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex text-sm">
                        {renderStars(
                          review.rating
                        )}
                      </div>
                      <span className="text-gray-400 text-sm">
                        {formatDate(
                          review.createdAt
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Edit/Delete own review */}
                {user &&
                  review.user?._id ===
                    user._id &&
                  !editingReview && (
                    <div className="flex gap-2">
                      <button
                        onClick={() =>
                          setEditingReview(
                            review
                          )
                        }
                        className="text-blue-600 hover:text-blue-800 font-semibold text-sm"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() =>
                          handleDelete(
                            review._id
                          )
                        }
                        className="text-red-500 hover:text-red-700 font-semibold text-sm"
                      >
                        Delete
                      </button>
                    </div>
                  )}
              </div>

              {/* Comment */}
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
