// src/context/CartContext.jsx

import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import API from "../services/api";

import toast from "react-hot-toast";

const CartContext =
  createContext();

export const CartProvider = ({
  children,
}) => {
  // STATES
  const [cartItems, setCartItems] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  //
  // FETCH CART
  //
  const fetchCart =
    async () => {
      try {
        const token =
          localStorage.getItem(
            "token"
          );

        // NO TOKEN
        if (!token) {
          setCartItems([]);

          setLoading(false);

          return;
        }

        // FETCH
        const { data } =
          await API.get("/cart");

        setCartItems(
          data.items || []
        );
      } catch (error) {
        console.log(error);

        setCartItems([]);
      } finally {
        setLoading(false);
      }
    };

  //
  // LOAD CART
  //
  useEffect(() => {
    fetchCart();
  }, []);

  //
  // ADD TO CART
  //
  const addToCart =
    async (product) => {
      try {
        const { data } =
          await API.post(
            "/cart",
            {
              productId:
                product.id,

              title:
                product.title,

              price:
                product.price,

              image:
                product.image,

              quantity:
                product.quantity ||
                1,
            }
          );

        setCartItems(
          data.items
        );
      } catch (error) {
        console.log(error);

        toast.error(
          "Add Failed"
        );
      }
    };

  //
  // REMOVE FROM CART
  //
  const removeFromCart =
    async (id) => {
      // SAVE SNAPSHOT FOR ROLLBACK
      const prevItems =
        [...cartItems];

      try {
        // OPTIMISTIC UPDATE: REMOVE LOALLY FIRST
        setCartItems(
          (prev) =>
            prev.filter(
              (item) =>
                item.productId !==
                id
            )
        );

        toast.success(
          "Removed From Cart"
        );

        // THEN CALL API
        await API.delete(
          `/cart/${id}`
        );
      } catch (error) {
        console.log(error);

        // ROLLBACK ON FAILURE
        setCartItems(
          prevItems
        );

        toast.error(
          "Remove Failed"
        );
      }
    };

  //
  // CLEAR CART
  //
  const clearCart =
    async () => {
      try {
        await API.delete(
          "/cart"
        );

        setCartItems([]);

        toast.success(
          "Cart Cleared"
        );
      } catch (error) {
        console.log(error);

        toast.error(
          "Clear Failed"
        );
      }
    };

  //
  // INCREASE QUANTITY
  //
  const increaseQty =
    async (id) => {
      try {
        // USE FUNCTIONAL UPDATE TO AVOID STALE CLOSURE
        setCartItems(
          (prevItems) =>
            prevItems.map(
              (item) =>
                item.productId ===
                id
                  ? {
                      ...item,

                      quantity:
                        item.quantity +
                        1,
                    }
                  : item
            )
        );

        // PERSIST TO BACKEND
        await API.put(
          `/cart/${id}`,
          {
            action:
              "increase",
          }
        );
      } catch (error) {
        console.log(error);

        // ROLLBACK ON ERROR
        setCartItems(
          (prevItems) =>
            prevItems.map(
              (item) =>
                item.productId ===
                id
                  ? {
                      ...item,

                      quantity:
                        item.quantity -
                        1,
                    }
                  : item
            )
        );

        toast.error(
          "Update Failed"
        );
      }
    };

  //
  // DECREASE QUANTITY
  //
  const decreaseQty =
    async (id) => {
      // GUARD: CAN'T GO BELOW 1
      const targetItem =
        cartItems.find(
          (item) =>
            item.productId === id
        );

      if (
        !targetItem ||
        targetItem.quantity <= 1
      ) {
        return;
      }

      try {
        // USE FUNCTIONAL UPDATE TO AVOID STALE CLOSURE
        setCartItems(
          (prevItems) =>
            prevItems.map(
              (item) =>
                item.productId ===
                  id &&
                item.quantity > 1
                  ? {
                      ...item,

                      quantity:
                        item.quantity -
                        1,
                    }
                  : item
            )
        );

        // PERSIST TO BACKEND
        await API.put(
          `/cart/${id}`,
          {
            action:
              "decrease",
          }
        );
      } catch (error) {
        console.log(error);

        // ROLLBACK ON ERROR
        setCartItems(
          (prevItems) =>
            prevItems.map(
              (item) =>
                item.productId ===
                id
                  ? {
                      ...item,

                      quantity:
                        item.quantity +
                        1,
                    }
                  : item
            )
        );

        toast.error(
          "Update Failed"
        );
      }
    };

  //
  // TOTAL PRICE
  //
  const totalPrice =
    cartItems.reduce(
      (
        total,
        item
      ) =>
        total +
        item.price *
          item.quantity,

      0
    );

  //
  // TOTAL ITEMS
  //
  const totalItems =
    cartItems.reduce(
      (
        total,
        item
      ) =>
        total +
        item.quantity,

      0
    );

  return (
    <CartContext.Provider
      value={{
        cartItems,

        loading,

        addToCart,

        removeFromCart,

        clearCart,

        increaseQty,

        decreaseQty,

        totalPrice,

        totalItems,

        fetchCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart =
  () =>
    useContext(
      CartContext
    );