# Order Export Feature Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add Excel/CSV export to admin order management for financial reconciliation.

**Architecture:** Server-side file generation via new `/orders/export` API endpoint. Backend queries MongoDB with date range filter, generates Excel/CSV using SheetJS (xlsx), streams file to client. Frontend adds date pickers and export button to existing AdminOrders page.

**Tech Stack:** Express.js (CommonJS), Mongoose, xlsx (SheetJS), React 19, Tailwind CSS 4

---

### Task 1: Install xlsx dependency

**Files:**
- Modify: `server/package.json`

**Step 1: Install xlsx package**

Run:
```bash
cd E:/L1/workspace/Minishop-task13-claude/server && npm install xlsx
```

**Step 2: Verify installation**

Run:
```bash
node -e "const XLSX = require('xlsx'); console.log('xlsx version:', XLSX.version)"
```
Expected: prints xlsx version number

**Step 3: Commit**

```bash
git add server/package.json server/package-lock.json
git commit -m "feat: add xlsx dependency for order export"
```

---

### Task 2: Implement exportOrders controller

**Files:**
- Modify: `server/controllers/orderController.js` (append new export at end of file)

**Step 1: Add xlsx require at top of file**

At the top of `server/controllers/orderController.js`, after the existing requires (line 6, after `const crypto = require("crypto");`), add:

```javascript
const XLSX = require("xlsx");
```

**Step 2: Add exportOrders function at end of file**

Append after the last export (`exports.verifyRazorpayPayment`):

```javascript
//
// EXPORT ORDERS
//
exports.exportOrders = async (req, res) => {
  try {
    const { startDate, endDate, format } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        message: "Start date and end date are required",
      });
    }

    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    const orders = await Order.find({
      createdAt: { $gte: start, $lte: end },
    })
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    const rows = orders.map((order) => ({
      "Order ID": order._id.toString(),
      "Order Date": new Date(order.createdAt).toLocaleDateString(),
      "Customer Name": order.shipping?.fullName || "",
      Phone: order.shipping?.phone || "",
      Address: [
        order.shipping?.address,
        order.shipping?.city,
        order.shipping?.state,
      ]
        .filter(Boolean)
        .join(", "),
      Pincode: order.shipping?.pincode || "",
      Products:
        order.products
          ?.map((p) => `${p.title} x${p.quantity || 1}`)
          .join(", ") || "",
      "Items Count": order.itemsCount || 0,
      "Total Amount": order.total || 0,
      "Payment Method": order.paymentMethod || "",
      "Payment Status": order.paymentStatus || "",
      "Order Status": order.status || "",
      "Delivered At": order.deliveredAt
        ? new Date(order.deliveredAt).toLocaleDateString()
        : "",
      "Cancelled At": order.cancelledAt
        ? new Date(order.cancelledAt).toLocaleDateString()
        : "",
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Orders");

    // Auto-size columns
    const colWidths = Object.keys(rows[0] || {}).map((key) => ({
      wch: Math.max(
        key.length,
        ...rows.map((r) => String(r[key] || "").length)
      ),
    }));
    worksheet["!cols"] = colWidths;

    const fileFormat = format === "csv" ? "csv" : "xlsx";
    const mimeType =
      fileFormat === "csv"
        ? "text/csv"
        : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    const fileName = `orders_${startDate}_to_${endDate}.${fileFormat}`;

    const buffer = XLSX.write(workbook, {
      type: "buffer",
      bookType: fileFormat,
    });

    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    res.setHeader("Content-Type", mimeType);
    res.send(Buffer.from(buffer));
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Export Failed" });
  }
};
```

**Step 3: Commit**

```bash
git add server/controllers/orderController.js
git commit -m "feat: add exportOrders controller for Excel/CSV export"
```

---

### Task 3: Add export route

**Files:**
- Modify: `server/routes/orderRoutes.js`

**Step 1: Import exportOrders in destructured import**

In `server/routes/orderRoutes.js`, add `exportOrders` to the destructured require at line 18-29:

```javascript
const {
  createOrder,
  getMyOrders,
  getOrders,
  updateOrderStatus,
  cancelOrder,
  getLatestOrder,
  trackOrder,
  searchOrders,
  createRazorpayOrder,
  verifyRazorpayPayment,
  exportOrders,
} = require("../controllers/orderController");
```

**Step 2: Add export route in ADMIN ROUTES section**

Add the export route BEFORE the `GET /` (Get All Orders) route — around line 95, after the search route:

```javascript
// Export Orders
router.get(
  "/export",
  protect,
  adminOnly,
  exportOrders
);
```

Important: This MUST come before `router.get("/", ...)` to avoid route conflict.

**Step 3: Commit**

```bash
git add server/routes/orderRoutes.js
git commit -m "feat: add /orders/export route"
```

---

### Task 4: Add export UI to AdminOrders page

**Files:**
- Modify: `src/pages/admin/AdminOrders.jsx`

**Step 1: Add FaFileExport and FaFileCSV to icon imports**

Update the import from `react-icons/fa` at line 4-9:

```javascript
import {
  FaBoxOpen,
  FaTruck,
  FaSyncAlt,
  FaRupeeSign,
  FaFileExport,
} from "react-icons/fa";
```

**Step 2: Add export state variables**

After the existing `useState` declarations (after line 30), add:

```javascript
const [exportStartDate, setExportStartDate] = useState("");
const [exportEndDate, setExportEndDate] = useState("");
const [exportFormat, setExportFormat] = useState("xlsx");
const [exporting, setExporting] = useState(false);
```

**Step 3: Add handleExport function**

After the `fetchOrders` function (after the `useEffect`), add:

```javascript
//
// EXPORT ORDERS
//
const handleExport = async () => {
  if (!exportStartDate || !exportEndDate) {
    toast.error("Please select start and end dates");
    return;
  }

  try {
    setExporting(true);

    const response = await API.get("/orders/export", {
      params: {
        startDate: exportStartDate,
        endDate: exportEndDate,
        format: exportFormat,
      },
      responseType: "blob",
    });

    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `orders_${exportStartDate}_to_${exportEndDate}.${exportFormat}`
    );
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);

    toast.success("Orders exported successfully");
  } catch (error) {
    console.log(error);
    toast.error("Export failed");
  } finally {
    setExporting(false);
  }
};
```

**Step 4: Add export panel in the JSX**

In the return JSX, after the `{/* DASHBOARD */}` grid section (after line 285, before `{/* SEARCH */}`), add:

```jsx
{/* EXPORT */}
<div className="bg-white rounded-3xl shadow p-6 mb-8">
  <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
    <FaFileExport />
    Export Orders
  </h3>

  <div className="flex flex-wrap items-end gap-4">
    <div>
      <label className="block text-sm text-gray-500 mb-1">
        Start Date
      </label>
      <input
        type="date"
        value={exportStartDate}
        onChange={(e) => setExportStartDate(e.target.value)}
        className="border-2 border-gray-200 px-4 py-3 rounded-xl outline-none focus:border-blue-500"
      />
    </div>

    <div>
      <label className="block text-sm text-gray-500 mb-1">
        End Date
      </label>
      <input
        type="date"
        value={exportEndDate}
        onChange={(e) => setExportEndDate(e.target.value)}
        className="border-2 border-gray-200 px-4 py-3 rounded-xl outline-none focus:border-blue-500"
      />
    </div>

    <div>
      <label className="block text-sm text-gray-500 mb-1">
        Format
      </label>
      <select
        value={exportFormat}
        onChange={(e) => setExportFormat(e.target.value)}
        className="border-2 border-gray-200 px-4 py-3 rounded-xl outline-none focus:border-blue-500"
      >
        <option value="xlsx">Excel (.xlsx)</option>
        <option value="csv">CSV (.csv)</option>
      </select>
    </div>

    <button
      onClick={handleExport}
      disabled={exporting}
      className="bg-green-600 text-white px-6 py-3 rounded-2xl flex items-center gap-2 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <FaFileExport />
      {exporting ? "Exporting..." : "Export"}
    </button>
  </div>
</div>
```

**Step 5: Commit**

```bash
git add src/pages/admin/AdminOrders.jsx
git commit -m "feat: add export UI with date pickers to AdminOrders page"
```

---

### Task 5: Manual Verification

**Step 1: Start backend server**
```bash
cd E:/L1/workspace/Minishop-task13-claude/server && npm run dev
```

**Step 2: Start frontend dev server**
```bash
cd E:/L1/workspace/Minishop-task13-claude && npm run dev
```

**Step 3: Verify in browser**
1. Login as admin
2. Navigate to Admin Orders page
3. Verify export panel appears with date pickers, format selector, and export button
4. Select a date range and click Export
5. Verify file downloads with correct name and format
6. Open the file and verify column headers and data are correct
