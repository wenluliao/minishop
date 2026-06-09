import { Link } from "react-router-dom";
import { FaHeart, FaShoppingCart, FaHeartBroken, FaSpinner } from "react-icons/fa";
import toast from "react-hot-toast";
import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";

export default function Wishlist() {
  const { wishlistItems, loading, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();

  // HANDLE ADD TO CART
  const handleAddToCart = (product) => {
    addToCart({
      id: product._id,
      title: product.title,
      price: product.price,
      image: product.images?.[0],
      quantity: 1,
    });
  };

  // LOADING
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <FaSpinner className="text-5xl text-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-7xl mx-auto">
        {/* HEADER */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-extrabold mb-4">
            My <span className="text-red-500">Wishlist</span>
          </h1>
          <p className="text-gray-500 text-lg">
            {wishlistItems.length} {wishlistItems.length === 1 ? "item" : "items"} saved
          </p>
        </div>

        {/* EMPTY STATE */}
        {wishlistItems.length === 0 ? (
          <div className="text-center py-20">
            <FaHeartBroken className="text-8xl text-gray-300 mx-auto mb-6" />
            <h2 className="text-3xl font-bold text-gray-400 mb-4">
              Your wishlist is empty
            </h2>
            <p className="text-gray-400 mb-8">
              Start adding products you love!
            </p>
            <Link
              to="/products"
              className="bg-blue-600 text-white px-8 py-4 rounded-2xl hover:bg-blue-700 transition font-semibold shadow-lg"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          /* PRODUCT GRID */
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {wishlistItems.map((item) => {
              const product = item.product;
              if (!product) return null;

              return (
                <div
                  key={product._id}
                  className="bg-white rounded-[30px] overflow-hidden shadow-xl hover:shadow-2xl transition"
                >
                  {/* IMAGE */}
                  <div className="relative group overflow-hidden">
                    <Link to={`/product/${product._id}`}>
                      <img
                        src={product.images?.[0]}
                        alt={product.title}
                        className="w-full h-72 object-cover group-hover:scale-110 transition duration-500"
                      />
                    </Link>

                    {/* REMOVE */}
                    <button
                      onClick={() => toggleWishlist(product._id)}
                      className="absolute top-4 right-4 bg-white w-11 h-11 rounded-full flex items-center justify-center shadow-lg text-red-500 hover:bg-red-500 hover:text-white transition"
                    >
                      <FaHeart />
                    </button>
                  </div>

                  {/* CONTENT */}
                  <div className="p-6">
                    <p className="text-blue-600 font-semibold mb-2">
                      {product.category}
                    </p>

                    <Link
                      to={`/product/${product._id}`}
                      className="text-xl font-bold hover:text-blue-600 transition line-clamp-2"
                    >
                      {product.title}
                    </Link>

                    <p className="text-gray-500 mt-2">
                      Brand: {product.brand}
                    </p>

                    <div className="flex items-center justify-between mt-4">
                      <span className="text-2xl font-extrabold text-blue-600">
                        ₹{product.price?.toLocaleString()}
                      </span>

                      <button
                        onClick={() => handleAddToCart(product)}
                        className="bg-blue-600 text-white px-5 py-3 rounded-xl hover:bg-blue-700 transition flex items-center gap-2 font-semibold"
                      >
                        <FaShoppingCart />
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
