// src/pages/Wishlist.jsx

import {
  Link,
} from "react-router-dom";

import {
  FaHeart,
  FaShoppingCart,
  FaTrash,
  FaExclamationTriangle,
} from "react-icons/fa";

import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";

export default function Wishlist() {
  const {
    wishlistItems,
    removeFromWishlist,
    loading,
  } = useWishlist();

  const { addToCart } = useCart();

  //
  // LOADING STATE
  //
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-3xl font-bold">
        Loading...
      </div>
    );
  }

  //
  // EMPTY STATE
  //
  if (wishlistItems.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-6 text-center">
        <FaHeart className="text-8xl text-gray-300 mb-8" />

        <h1 className="text-4xl font-bold mb-4">
          Your Wishlist Is Empty
        </h1>

        <p className="text-gray-500 text-lg mb-8 max-w-md">
          Save products you love and come back to them later.
        </p>

        <Link
          to="/products"
          className="bg-blue-600 text-white px-8 py-4 rounded-2xl hover:bg-blue-700 transition text-lg font-semibold shadow-lg"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* TITLE */}
        <h1 className="text-4xl font-bold mb-8">
          My Wishlist ({wishlistItems.length}{" "}
          {wishlistItems.length === 1 ? "item" : "items"})
        </h1>

        {/* GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {wishlistItems.map((item) => {
            const product = item.product;
            const isDiscontinued = !product;
            const isOutOfStock = product && product.stock === 0;

            return (
              <div
                key={item._id}
                className="bg-white rounded-3xl shadow-lg overflow-hidden flex flex-col"
              >
                {/* IMAGE */}
                <Link to={isDiscontinued ? "#" : `/product/${product._id}`}>
                  <div className="relative h-64 overflow-hidden">
                    {isDiscontinued ? (
                      <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                        <FaExclamationTriangle className="text-6xl text-orange-400" />
                      </div>
                    ) : (
                      <img
                        src={product.images?.[0]}
                        alt={product.title}
                        className="w-full h-full object-cover hover:scale-105 transition duration-500"
                      />
                    )}

                    {/* STATUS BADGE */}
                    {isDiscontinued ? (
                      <span className="absolute top-4 left-4 bg-orange-500 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg">
                        Discontinued
                      </span>
                    ) : isOutOfStock ? (
                      <span className="absolute top-4 left-4 bg-red-600 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg">
                        Out Of Stock
                      </span>
                    ) : null}
                  </div>
                </Link>

                {/* CONTENT */}
                <div className="p-6 flex-1 flex flex-col">
                  {/* TITLE */}
                  <Link
                    to={isDiscontinued ? "#" : `/product/${product._id}`}
                    className="text-lg font-bold text-gray-800 hover:text-blue-600 transition line-clamp-2 mb-2"
                  >
                    {isDiscontinued ? "Product Unavailable" : product.title}
                  </Link>

                  {/* BRAND */}
                  {!isDiscontinued && (
                    <p className="text-sm text-gray-500 mb-3">
                      {product.brand}
                    </p>
                  )}

                  {/* PRICE */}
                  {!isDiscontinued && (
                    <p className="text-2xl font-bold text-blue-600 mb-4">
                      ₹{product.price.toLocaleString()}
                    </p>
                  )}

                  {/* SPACER */}
                  <div className="flex-1" />

                  {/* ACTIONS */}
                  <div className="flex gap-3 mt-4">
                    {/* ADD TO CART */}
                    <button
                      onClick={() => {
                        if (!isDiscontinued && !isOutOfStock) {
                          addToCart({
                            id: product._id,
                            title: product.title,
                            price: product.price,
                            image: product.images?.[0],
                            quantity: 1,
                          });
                        }
                      }}
                      disabled={isDiscontinued || isOutOfStock}
                      className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition ${
                        isDiscontinued || isOutOfStock
                          ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                          : "bg-blue-600 text-white hover:bg-blue-700 shadow-lg"
                      }`}
                    >
                      <FaShoppingCart />
                      {isOutOfStock
                        ? "Out Of Stock"
                        : isDiscontinued
                          ? "Unavailable"
                          : "Add To Cart"}
                    </button>

                    {/* REMOVE */}
                    <button
                      onClick={() => removeFromWishlist(product._id)}
                      className="bg-red-100 text-red-500 p-3 rounded-xl hover:bg-red-500 hover:text-white transition"
                    >
                      <FaTrash />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
