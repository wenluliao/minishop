# Toast Notification Enhancement Design

## Date
2026-06-09

## Problem
User action feedback is not obvious enough. Specifically:
1. Duplicate toasts on add-to-cart (CartContext + calling page both fire toast)
2. Missing toasts on some actions (logout)
3. Inconsistent error handling (Products.jsx uses state-based error UI)
4. Plain toast styling with no visual differentiation

## Solution

### Fix Duplicate Toasts
- Keep toast calls in CartContext only (it performs the API calls)
- Remove duplicate toast calls from: Home.jsx, Products.jsx, ProductDetails.jsx, SearchResults.jsx
- Orders.jsx handleReorder: remove outer toast, rely on CartContext

### Add Missing Toasts
- Add toast.success on logout (AuthContext or Navbar/Profile)
- Skip toast for quantity +/- (too frequent, local-only operations)

### Unify Error Handling
- Products.jsx: replace state-based error UI with toast.error

### Enhance Toast Styling
- Add success/error icons via Toaster global config
- Color-code: success (green), error (red)
- Translate all toast messages to Chinese

### Scope
~15 files: main.jsx, CartContext.jsx, AuthContext.jsx, Navbar.jsx, Home.jsx, Products.jsx, ProductDetails.jsx, SearchResults.jsx, Checkout.jsx, Orders.jsx, OrderSuccess.jsx, Profile.jsx, Contact.jsx, Cart.jsx, admin pages

### Out of Scope
- Custom confirm dialogs (keep window.confirm)
- Custom toast components (use react-hot-toast built-in features)
