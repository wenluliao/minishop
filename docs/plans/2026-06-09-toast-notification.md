# Toast Notification Enhancement — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Eliminate duplicate toasts, add missing feedback, enhance toast styling with icons/colors, and translate all messages to Chinese.

**Architecture:** All changes are in-place edits to existing files. No new files or components needed. Toast styling is centralized in `main.jsx` via `<Toaster>` config. Duplicate toasts are removed by keeping them only in `CartContext.jsx` (the single source of truth for cart API calls). All toast messages are translated from English to Chinese.

**Tech Stack:** React 19, react-hot-toast 2.6, Tailwind CSS 4, React Router 7

---

### Task 1: Enhance Global Toast Styling

**Files:**
- Modify: `src/main.jsx:35-53`

**Step 1: Update `<Toaster>` config with color-coded success/error styles**

Replace the existing `<Toaster>` block (lines 35-53) with:

```jsx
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
      boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
    },
    success: {
      iconTheme: {
        primary: "#10b981",
        secondary: "#ecfdf5",
      },
      style: {
        background: "#065f46",
        color: "#ecfdf5",
        border: "1px solid #059669",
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
        border: "1px solid #dc2626",
      },
    },
  }}
/>
```

**Step 2: Verify app builds**

Run: `cd E:/L1/workspace/Minishop-task15-qwen && npm run build`
Expected: Build succeeds, no errors.

**Step 3: Commit**

```bash
git add src/main.jsx
git commit -m "style: enhance toast styling with color-coded success/error themes"
```

---

### Task 2: Fix CartContext — Translate Messages to Chinese

**Files:**
- Modify: `src/context/CartContext.jsx:102-110,129-137,153-161`

**Step 1: Update all toast messages in CartContext.jsx**

Change these messages:

| Location | Old | New |
|----------|-----|-----|
| `addToCart` success (line 103) | `"Added To Cart"` | `"已加入购物车"` |
| `addToCart` error (line 109) | `"Add Failed"` | `"加购失败"` |
| `removeFromCart` success (line 130) | `"Removed From Cart"` | `"已从购物车移除"` |
| `removeFromCart` error (line 137) | `"Remove Failed"` | `"移除失败"` |
| `clearCart` success (line 154) | `"Cart Cleared"` | `"购物车已清空"` |
| `clearCart` error (line 161) | `"Clear Failed"` | `"清空购物车失败"` |

**Step 2: Commit**

```bash
git add src/context/CartContext.jsx
git commit -m "fix: translate CartContext toast messages to Chinese"
```

---

### Task 3: Remove Duplicate Toasts from Home.jsx

**Files:**
- Modify: `src/pages/Home.jsx:75-101`

**Step 1: Simplify handleAddToCart to remove duplicate toast**

Replace the `handleAddToCart` function (lines 75-101) with:

```jsx
const handleAddToCart = (product) => {
  addToCart({
    id: product._id,
    title: product.title,
    price: product.price,
    image: product.images?.[0],
    quantity: 1,
  });
};
```

Also translate the error toast on fetch (line 54): `"Failed To Load Products"` → `"加载商品失败"`

**Step 2: Remove unused `toast` import if no other toast calls remain**

After removing the toast calls from `handleAddToCart`, check if `toast` is still used elsewhere in the file. The fetch error toast at line 53-54 still uses it, so keep the import.

**Step 3: Commit**

```bash
git add src/pages/Home.jsx
git commit -m "fix: remove duplicate add-to-cart toast from Home page"
```

---

### Task 4: Remove Duplicate Toasts from Products.jsx

**Files:**
- Modify: `src/pages/Products.jsx:148-167`

**Step 1: Simplify handleAddToCart**

Replace the `handleAddToCart` function (lines 148-167) with:

```jsx
const handleAddToCart = (product) => {
  addToCart({
    id: product._id,
    title: product.title,
    price: product.price,
    image: product.images?.[0],
    quantity: 1,
  });
};
```

**Step 2: Replace state-based error UI with toast**

In the fetch catch block (around line 68), change from:
```jsx
setError("Failed to load products");
```
to:
```jsx
toast.error("加载商品失败");
```

Then remove the `error` state variable (line 36-38: `const [error, setError] = useState("");`) and remove the error UI block (lines 184-199: the `if (error) { return ... }` block).

**Step 3: Commit**

```bash
git add src/pages/Products.jsx
git commit -m "fix: remove duplicate toast, replace error UI with toast in Products"
```

---

### Task 5: Remove Duplicate Toasts from ProductDetails.jsx

**Files:**
- Modify: `src/pages/ProductDetails.jsx:158-184`

**Step 1: Simplify handleAddToCart**

Replace the `handleAddToCart` function (lines 158-184) with:

```jsx
const handleAddToCart = async () => {
  await addToCart({
    id: product._id,
    title: product.title,
    price: product.price,
    image: product.images?.[0],
    quantity,
  });
};
```

Also translate the fetch error toast (line 90): `"Product Not Found"` → `"商品不存在"`

**Step 2: Commit**

```bash
git add src/pages/ProductDetails.jsx
git commit -m "fix: remove duplicate add-to-cart toast from ProductDetails"
```

---

### Task 6: Remove Duplicate Toasts from SearchResults.jsx

**Files:**
- Modify: `src/pages/SearchResults.jsx:77-103`

**Step 1: Simplify handleAddToCart**

Replace the `handleAddToCart` function (lines 77-103) with:

```jsx
const handleAddToCart = (product) => {
  addToCart({
    id: product._id,
    title: product.title,
    price: product.price,
    image: product.images?.[0],
    quantity: 1,
  });
};
```

Also translate the search error toast (line 66): `"Search Failed"` → `"搜索失败"`

**Step 2: Commit**

```bash
git add src/pages/SearchResults.jsx
git commit -m "fix: remove duplicate add-to-cart toast from SearchResults"
```

---

### Task 7: Translate Auth.jsx Toast Messages

**Files:**
- Modify: `src/pages/Auth.jsx:85-86,99-103,133-134,147-151`

**Step 1: Translate all messages**

| Old | New |
|-----|-----|
| `"Registration Successful"` | `"注册成功"` |
| `error.response?.data?.message \|\| "Registration Failed"` | `error.response?.data?.message \|\| "注册失败"` |
| `"Login Successful"` | `"登录成功"` |
| `error.response?.data?.message \|\| "Invalid Credentials"` | `error.response?.data?.message \|\| "账号或密码错误"` |

**Step 2: Commit**

```bash
git add src/pages/Auth.jsx
git commit -m "fix: translate Auth page toast messages to Chinese"
```

---

### Task 8: Add Logout Toast + Translate Profile.jsx

**Files:**
- Modify: `src/components/Navbar.jsx:75-87`
- Modify: `src/pages/Profile.jsx:210-211`

**Step 1: Add toast to Navbar handleLogout**

Add `import toast from "react-hot-toast";` to Navbar.jsx imports.

In the `handleLogout` function (line 75-87), add `toast.success("已退出登录");` after `logout();` and before `navigate("/auth");`:

```jsx
const handleLogout = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  logout();
  toast.success("已退出登录");
  navigate("/auth");
};
```

**Step 2: Translate Profile.jsx toast messages**

| Old | New |
|-----|-----|
| `"Failed To Load Profile"` | `"加载个人资料失败"` |
| `"Profile Updated"` | `"资料已更新"` |
| `"Update Failed"` | `"更新失败"` |

**Step 3: Add toast to Profile logout button**

The Profile.jsx logout button (line 210-211) calls `logout` directly. Wrap it in an inline handler:

```jsx
onClick={() => {
  logout();
  toast.success("已退出登录");
}}
```

**Step 4: Commit**

```bash
git add src/components/Navbar.jsx src/pages/Profile.jsx
git commit -m "fix: add logout toast feedback, translate Profile messages to Chinese"
```

---

### Task 9: Translate Checkout.jsx Toast Messages

**Files:**
- Modify: `src/pages/Checkout.jsx`

**Step 1: Translate all messages**

| Old | New |
|-----|-----|
| `"Coupon Applied"` | `"优惠券已使用"` |
| `"Invalid Coupon"` | `"无效的优惠券"` |
| `"Cart Is Empty"` | `"购物车为空"` |
| `"Order Placed Successfully"` | `"下单成功"` |
| `"Payment Successful"` | `"支付成功"` |
| `"Payment Verification Failed"` | `"支付验证失败"` |
| `error.response?.data?.message \|\| "Order Failed"` | `error.response?.data?.message \|\| "下单失败"` |

**Step 2: Commit**

```bash
git add src/pages/Checkout.jsx
git commit -m "fix: translate Checkout toast messages to Chinese"
```

---

### Task 10: Translate Orders.jsx + Fix Reorder Duplicate Toasts

**Files:**
- Modify: `src/pages/Orders.jsx`

**Step 1: Translate messages and fix reorder duplicate toasts**

| Old | New |
|-----|-----|
| `"Failed To Load Orders"` | `"加载订单失败"` |
| `"Order Cancelled"` | `"订单已取消"` |
| `error?.response?.data?.message \|\| "Cancel Failed"` | `error?.response?.data?.message \|\| "取消订单失败"` |

**Step 2: Fix handleReorder duplicate toasts**

The `handleReorder` function (lines 108-138) calls `addToCart` for each product (which fires a toast per product from CartContext) AND then fires its own `toast.success("Products Added To Cart")`. This creates N+1 toasts.

Fix: Remove the `toast.success("Products Added To Cart")` line and instead add a single toast that summarizes the action:

```jsx
const handleReorder = (order) => {
  (order?.products || []).forEach((product) => {
    addToCart({
      id: product.productId,
      title: product.title,
      image: product.image,
      price: product.price,
      quantity: product.quantity,
    });
  });
  toast.success(`${order?.products?.length || 0} 件商品已加入购物车`);
  navigate("/cart");
};
```

Wait — this still creates N+1 toasts (N from CartContext + 1 from here). Better approach: suppress CartContext toasts for batch operations. But that's complex. Simplest fix: remove the outer toast and let CartContext handle each one.

Actually, the cleanest approach is to remove the `toast.success` from `handleReorder` entirely, since CartContext's `addToCart` already fires one toast per product. For a reorder of 3 items, the user sees 3 "已加入购物车" toasts — which is acceptable (react-hot-toast stacks them).

```jsx
const handleReorder = (order) => {
  (order?.products || []).forEach((product) => {
    addToCart({
      id: product.productId,
      title: product.title,
      image: product.image,
      price: product.price,
      quantity: product.quantity,
    });
  });
  navigate("/cart");
};
```

**Step 3: Commit**

```bash
git add src/pages/Orders.jsx
git commit -m "fix: translate Orders toast messages, fix reorder duplicate toasts"
```

---

### Task 11: Translate OrderSuccess.jsx + TrackOrder.jsx

**Files:**
- Modify: `src/pages/OrderSuccess.jsx`
- Modify: `src/pages/TrackOrder.jsx`

**Step 1: Translate OrderSuccess.jsx messages**

| Old | New |
|-----|-----|
| `error.response?.data?.message \|\| "Failed To Load Order"` | `error.response?.data?.message \|\| "加载订单失败"` |
| `"Order ID Copied"` | `"订单号已复制"` |
| `"Copy Failed"` | `"复制失败"` |
| `"Order Cancelled"` | `"订单已取消"` |
| `error.response?.data?.message \|\| "Cancel Failed"` | `error.response?.data?.message \|\| "取消订单失败"` |

**Step 2: Translate TrackOrder.jsx messages**

| Old | New |
|-----|-----|
| `error?.response?.data?.message \|\| "Failed To Load Tracking"` | `error?.response?.data?.message \|\| "加载物流信息失败"` |

**Step 3: Commit**

```bash
git add src/pages/OrderSuccess.jsx src/pages/TrackOrder.jsx
git commit -m "fix: translate OrderSuccess and TrackOrder toast messages to Chinese"
```

---

### Task 12: Translate Contact.jsx + Categories.jsx

**Files:**
- Modify: `src/pages/Contact.jsx`
- Modify: `src/pages/Categories.jsx`

**Step 1: Translate Contact.jsx**

| Old | New |
|-----|-----|
| `"Message Sent Successfully"` | `"消息已发送"` |

**Step 2: Translate Categories.jsx**

| Old | New |
|-----|-----|
| `"Failed To Load Categories"` | `"加载分类失败"` |

**Step 3: Commit**

```bash
git add src/pages/Contact.jsx src/pages/Categories.jsx
git commit -m "fix: translate Contact and Categories toast messages to Chinese"
```

---

### Task 13: Translate All Admin Pages

**Files:**
- Modify: `src/pages/admin/AddProduct.jsx`
- Modify: `src/pages/admin/EditProduct.jsx`
- Modify: `src/pages/admin/AdminProducts.jsx`
- Modify: `src/pages/admin/AdminOrders.jsx`
- Modify: `src/pages/admin/AdminUsers.jsx`
- Modify: `src/pages/admin/AdminCategories.jsx`
- Modify: `src/pages/admin/AdminDashboard.jsx`
- Modify: `src/pages/admin/AdminAI.jsx`

**Step 1: Translate all admin toast messages**

**AddProduct.jsx:**
| Old | New |
|-----|-----|
| `"Product Added Successfully"` | `"商品添加成功"` |
| `error.response?.data?.message \|\| "Failed To Add Product"` | `error.response?.data?.message \|\| "添加商品失败"` |

**EditProduct.jsx:**
| Old | New |
|-----|-----|
| `"Failed To Load Product"` | `"加载商品失败"` |
| `"Product Updated"` | `"商品已更新"` |
| `error.response?.data?.message \|\| "Update Failed"` | `error.response?.data?.message \|\| "更新失败"` |

**AdminProducts.jsx:**
| Old | New |
|-----|-----|
| `"Failed To Load Products"` | `"加载商品列表失败"` |
| `"Product Deleted"` | `"商品已删除"` |
| `error.response?.data?.message \|\| "Delete Failed"` | `error.response?.data?.message \|\| "删除失败"` |
| `"AI Failed"` | `"AI 操作失败"` |

**AdminOrders.jsx:**
| Old | New |
|-----|-----|
| `error.response?.data?.message \|\| "Failed To Load Orders"` | `error.response?.data?.message \|\| "加载订单列表失败"` |
| `"Order Updated"` | `"订单已更新"` |
| `"Update Failed"` | `"更新失败"` |

**AdminUsers.jsx:**
| Old | New |
|-----|-----|
| `error.response?.data?.message \|\| "Failed To Load Users"` | `error.response?.data?.message \|\| "加载用户列表失败"` |
| `"User Deleted"` | `"用户已删除"` |
| `error.response?.data?.message \|\| "Delete Failed"` | `error.response?.data?.message \|\| "删除失败"` |

**AdminCategories.jsx:**
| Old | New |
|-----|-----|
| `"Failed To Load Categories"` | `"加载分类失败"` |
| `"Category Updated"` | `"分类已更新"` |
| `"Category Added"` | `"分类已添加"` |
| `"Save Failed"` | `"保存失败"` |
| `"Category Deleted"` | `"分类已删除"` |
| `"Delete Failed"` | `"删除失败"` |

**AdminDashboard.jsx:**
| Old | New |
|-----|-----|
| `"Failed To Load Dashboard"` | `"加载仪表盘失败"` |

**AdminAI.jsx:**
| Old | New |
|-----|-----|
| `data.message \|\| "Success"` | `data.message \|\| "AI 操作成功"` |
| `error.response?.data?.message \|\| "AI Command Failed"` | `error.response?.data?.message \|\| "AI 命令执行失败"` |

**Step 2: Commit**

```bash
git add src/pages/admin/
git commit -m "fix: translate all admin page toast messages to Chinese"
```

---

### Task 14: Final Verification

**Step 1: Build the project**

Run: `cd E:/L1/workspace/Minishop-task15-qwen && npm run build`
Expected: Build succeeds with no errors.

**Step 2: Check for any remaining English toast messages**

Run: `grep -rn "toast\.success\|toast\.error" src/ --include="*.jsx" | grep -v "node_modules"`

Verify all messages are in Chinese. If any English messages remain, fix them.

**Step 3: Verify no duplicate toasts remain**

Check that `addToCart` callers (Home, Products, ProductDetails, SearchResults) do NOT have their own `toast.success` — only CartContext should.

**Step 4: Final commit if any fixes needed**

```bash
git add -A
git commit -m "fix: final cleanup of toast notifications"
```
