import { createContext, useContext, useEffect, useState } from "react";
import API from "../services/api";
import toast from "react-hot-toast";

const WishlistContext = createContext();

export const WishlistProvider = ({ children }) => {
  const [wishlistItems, setWishlistItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // FETCH WISHLIST
  const fetchWishlist = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setWishlistItems([]);
        setLoading(false);
        return;
      }

      const { data } = await API.get("/wishlist");
      setWishlistItems(data.items || []);
    } catch (error) {
      console.log(error);
      setWishlistItems([]);
    } finally {
      setLoading(false);
    }
  };

  // LOAD ON MOUNT
  useEffect(() => {
    fetchWishlist();
  }, []);

  // CHECK IF IN WISHLIST
  const isInWishlist = (productId) => {
    return wishlistItems.some(
      (item) => (item.product?._id || item.product) === productId
    );
  };

  // TOGGLE WISHLIST
  const toggleWishlist = async (productId) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        toast.error("Please login to add to wishlist");
        return;
      }

      if (isInWishlist(productId)) {
        const { data } = await API.delete(`/wishlist/${productId}`);
        setWishlistItems(data.items || []);
        toast.success("Removed From Wishlist");
      } else {
        const { data } = await API.post("/wishlist", { productId });
        setWishlistItems(data.items || []);
        toast.success("Added To Wishlist");
      }
    } catch (error) {
      console.log(error);
      toast.error("Wishlist update failed");
    }
  };

  // WISHLIST COUNT
  const wishlistCount = wishlistItems.length;

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        loading,
        wishlistCount,
        isInWishlist,
        toggleWishlist,
        fetchWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);
