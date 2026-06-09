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
            position="top-center"
            reverseOrder={false}
            gutter={10}
            toastOptions={{
              duration: 3000,

              style: {
                borderRadius: "16px",
                background: "#111827",
                color: "#fff",
                padding: "16px 20px",
                fontSize: "15px",
                fontWeight: "500",
                boxShadow: "0 10px 40px rgba(0,0,0,0.2)",
                maxWidth: "420px",
              },

              success: {
                duration: 3000,
                style: {
                  background: "#065f46",
                  color: "#fff",
                },
                iconTheme: {
                  primary: "#34d399",
                  secondary: "#065f46",
                },
              },

              error: {
                duration: 4000,
                style: {
                  background: "#991b1b",
                  color: "#fff",
                },
                iconTheme: {
                  primary: "#fca5a5",
                  secondary: "#991b1b",
                },
              },
            }}
          />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);