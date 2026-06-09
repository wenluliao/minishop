// src/context/WishlistContext.jsx

import { createContext, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import API from "../services/api";
import toast from "react-hot-toast";
import { useAuth } from "./AuthContext";

const WishlistContext = createContext();

export const WishlistProvider = ({ children }) => {
  const [wishlistItems, setWishlistItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();
  const { user } = useAuth();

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

  useEffect(() => {
    fetchWishlist();
  }, [user]);

  const addToWishlist = async (productId) => {
    if (!user) {
      toast.error("Please login to save items");
      navigate("/auth");
      return;
    }

    try {
      const { data } = await API.post("/wishlist", { productId });
      setWishlistItems(data.items || []);
      toast.success("Added To Wishlist");
    } catch (error) {
      console.log(error);
      toast.error("Add Failed");
    }
  };

  const removeFromWishlist = async (productId) => {
    try {
      const { data } = await API.delete(`/wishlist/${productId}`);
      setWishlistItems(data.items || []);
      toast.success("Removed From Wishlist");
    } catch (error) {
      console.log(error);
      toast.error("Remove Failed");
    }
  };

  const isInWishlist = (productId) => {
    return wishlistItems.some(
      (item) => item.product?._id === productId
    );
  };

  const wishlistCount = wishlistItems.length;

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        loading,
        addToWishlist,
        removeFromWishlist,
        isInWishlist,
        wishlistCount,
        fetchWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);
