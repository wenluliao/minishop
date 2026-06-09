// src/main.jsx

import React from "react";

import ReactDOM from "react-dom/client";

import { BrowserRouter } from "react-router-dom";

import App from "./App";

import "./index.css";

// CONTEXTS
import { CartProvider } from "./context/CartContext";

import { AuthProvider } from "./context/AuthContext";

// TOAST
import { Toaster } from "react-hot-toast";

ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <React.StrictMode>
    {/* ONLY ONE ROUTER */}
    <BrowserRouter>
      {/* AUTH CONTEXT */}
      <AuthProvider>
        {/* CART CONTEXT */}
        <CartProvider>
          {/* APP */}
          <App />

          {/* TOAST */}
          <Toaster
            position="top-right"
            reverseOrder={false}
            toastOptions={{
              duration: 3000,

              style: {
                borderRadius: "12px",

                background: "#1f2937",

                color: "#f9fafb",

                padding: "14px 20px",

                fontSize: "15px",

                fontWeight: "500",

                boxShadow:
                  "0 10px 25px rgba(0,0,0,0.2)",
              },

              success: {
                iconTheme: {
                  primary: "#10b981",

                  secondary: "#ecfdf5",
                },

                style: {
                  background: "#065f46",

                  color: "#ecfdf5",

                  border:
                    "1px solid #059669",
                },
              },

              error: {
                iconTheme: {
                  primary: "#ef4444",

                  secondary: "#fef2f2",
                },

                style: {
                  background: "#991b1b",

                  color: "#fef2f2",

                  border:
                    "1px solid #dc2626",
                },
              },
            }}
          />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);