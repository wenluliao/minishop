// src/pages/Orders.jsx

import {
  useEffect,
  useState,
} from "react";

import {
  FaBoxOpen,
  FaMapMarkerAlt,
  FaClock,
  FaTruck,
  FaCheckCircle,
  FaDownload,
  FaStar,
  FaShoppingBag,
  FaSpinner,
  FaFilter,
  FaTimes,
} from "react-icons/fa";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import toast from "react-hot-toast";

import API from "../services/api";

import { useCart } from "../context/CartContext";

export default function Orders() {
  const navigate = useNavigate();

  const { addToCart } =
    useCart();

  // STATES
  const [orders, setOrders] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [filterStatus, setFilterStatus] =
    useState("");

  const [startDate, setStartDate] =
    useState("");

  const [endDate, setEndDate] =
    useState("");

  // FETCH ORDERS
  const fetchOrders = async (params = {}) => {
    try {
      setLoading(true);

      const query = new URLSearchParams();

      if (params.status) {
        query.set("status", params.status);
      }

      if (params.startDate) {
        query.set("startDate", params.startDate);
      }

      if (params.endDate) {
        query.set("endDate", params.endDate);
      }

      const queryString = query.toString();
      const url = queryString
        ? `/orders/my-orders?${queryString}`
        : "/orders/my-orders";

      const { data } = await API.get(url);
      setOrders(data);
    } catch (error) {
      toast.error("Failed To Load Orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // HANDLE FILTER
  const handleFilter = () => {
    fetchOrders({
      status: filterStatus,
      startDate,
      endDate,
    });
  };

  // HANDLE RESET
  const handleReset = () => {
    setFilterStatus("");
    setStartDate("");
    setEndDate("");
    fetchOrders();
  };

  // CANCEL ORDER
const handleCancelOrder =
  async (id) => {
    const confirmCancel =
      window.confirm(
        "Cancel this order?"
      );

    if (!confirmCancel)
      return;

    try {
      await API.put(
        `/orders/cancel/${id}`
      );

      setOrders((prev) =>
        prev.map((order) =>
          order._id === id
            ? {
                ...order,
                status:
                  "Cancelled",
              }
            : order
        )
      );

      toast.success(
        "Order Cancelled"
      );
    } catch (error) {
      toast.error(
        error?.response?.data
          ?.message ||
          "Cancel Failed"
      );
    }
  };

  // REORDER
  const handleReorder = (
    order
  ) => {
   (order?.products || [])
  .forEach(
      (product) => {
        addToCart({
          id:
            product.productId,

          title:
            product.title,

          image:
            product.image,

          price:
            product.price,

          quantity:
            product.quantity,
        });
      }
    );

    toast.success(
      "Products Added To Cart"
    );

    navigate("/cart");
  };

  // STATUS COLOR
  const getStatusColor = (
    status
  ) => {
    switch (status) {
      case "Delivered":
        return "bg-green-100 text-green-700";

      case "Cancelled":
        return "bg-red-100 text-red-700";

      case "Shipped":
        return "bg-purple-100 text-purple-700";

      default:
        return "bg-blue-100 text-blue-700";
    }
  };

  // LOADING
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <FaSpinner className="animate-spin text-6xl text-blue-600 mx-auto mb-6" />

          <h2 className="text-4xl font-bold">
            Loading Orders...
          </h2>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 py-10 px-4 lg:px-6">
      <div className="max-w-7xl mx-auto">
        {/* HEADER */}
        <div className="flex flex-col lg:flex-row justify-between gap-6 mb-12">
          <div className="flex items-center gap-5">
            <FaBoxOpen className="text-5xl text-blue-600" />

            <div>
              <h1 className="text-5xl font-bold">
                My Orders
              </h1>

              <p className="text-gray-500 mt-2 text-lg">
                Track and manage all
                your purchases
              </p>
            </div>
          </div>

          <Link
            to="/products"
            className="bg-blue-600 text-white px-8 py-4 rounded-2xl hover:bg-blue-700 transition font-semibold flex items-center gap-3 w-fit"
          >
            <FaShoppingBag />

            Continue Shopping
          </Link>
        </div>

        {/* FILTER BAR */}
        <div className="bg-white rounded-[35px] shadow-xl p-8 mb-10">
          <div className="flex items-center gap-3 mb-6">
            <FaFilter className="text-blue-600 text-xl" />
            <h2 className="text-2xl font-bold">Filter Orders</h2>
          </div>

          <div className="flex flex-col lg:flex-row gap-5 items-end">
            {/* STATUS */}
            <div className="flex-1 w-full">
              <label className="block text-sm font-semibold text-gray-600 mb-2">
                Order Status
              </label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3 text-lg focus:border-blue-500 focus:outline-none transition"
              >
                <option value="">All</option>
                <option value="Processing">Processing</option>
                <option value="Shipped">Shipped</option>
                <option value="Out For Delivery">Out For Delivery</option>
                <option value="Delivered">Delivered</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            {/* START DATE */}
            <div className="flex-1 w-full">
              <label className="block text-sm font-semibold text-gray-600 mb-2">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3 text-lg focus:border-blue-500 focus:outline-none transition"
              />
            </div>

            {/* END DATE */}
            <div className="flex-1 w-full">
              <label className="block text-sm font-semibold text-gray-600 mb-2">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3 text-lg focus:border-blue-500 focus:outline-none transition"
              />
            </div>

            {/* BUTTONS */}
            <div className="flex gap-3">
              <button
                onClick={handleFilter}
                className="bg-blue-600 text-white px-8 py-3 rounded-2xl hover:bg-blue-700 transition font-semibold flex items-center gap-2"
              >
                <FaFilter />
                Filter
              </button>

              <button
                onClick={handleReset}
                className="border-2 border-gray-300 px-8 py-3 rounded-2xl hover:bg-gray-100 transition font-semibold flex items-center gap-2"
              >
                <FaTimes />
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* EMPTY */}
        {orders.length === 0 ? (
          <div className="bg-white rounded-[35px] shadow-xl p-16 text-center">
            <FaBoxOpen className="text-8xl text-blue-600 mx-auto mb-8" />

            <h2 className="text-4xl font-bold mb-4">
              {filterStatus || startDate || endDate
                ? "No Matching Orders"
                : "No Orders Yet"}
            </h2>

            <p className="text-gray-500 text-lg mb-10">
              {filterStatus || startDate || endDate
                ? "Try adjusting your filters."
                : "Start shopping to see your orders here."}
            </p>

            {filterStatus || startDate || endDate ? (
              <button
                onClick={handleReset}
                className="bg-blue-600 text-white px-8 py-4 rounded-2xl hover:bg-blue-700 transition text-lg font-semibold inline-flex items-center gap-3"
              >
                <FaTimes />
                Clear Filters
              </button>
            ) : (
              <Link
                to="/products"
                className="bg-blue-600 text-white px-8 py-4 rounded-2xl hover:bg-blue-700 transition text-lg font-semibold inline-flex items-center gap-3"
              >
                <FaShoppingBag />
                Start Shopping
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-10">
            {orders.map((order) => (
              <div
                key={order._id}
                className="bg-white rounded-[35px] shadow-xl overflow-hidden"
              >
                {/* TOP */}
                <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-8">
                  <div className="flex flex-col lg:flex-row justify-between gap-8">
                    <div>
                    <h2 className="text-3xl font-bold mb-4">
  Order #
  {order?._id?.slice(-6) ||
    "N/A"}
</h2>

                      <div className="flex items-center gap-3 text-lg">
                        <FaClock />

                        <span>
                          {order?.createdAt
  ? new Date(
      order.createdAt
    ).toLocaleString()
  : "N/A"}
                        </span>
                      </div>
                    </div>

                    {/* STATUS */}
                    <div className="flex items-center">
                      <span
                        className={`px-6 py-3 rounded-full font-bold ${getStatusColor(
                          order.status
                        )}`}
                      >
                        {
                          order?.status || "N/A"
                        }
                      </span>
                    </div>
                  </div>
                </div>

                {/* BODY */}
                <div className="p-8 grid lg:grid-cols-3 gap-10">
                  {/* PRODUCTS */}
                  <div className="lg:col-span-2">
                    <h3 className="text-2xl font-bold mb-8">
                      Ordered Products
                    </h3>

                    <div className="space-y-6">
                    {order?.products?.map(
                        (
                          product,
                          index
                        ) => (
                          <div
                            key={
                              index
                            }
                            className="flex flex-col md:flex-row gap-5 border-b pb-6"
                          >
                            {/* IMAGE */}
                           <img
  src={
    product?.image ||
    "https://via.placeholder.com/300x300?text=No+Image"
  }
                              alt={
                                product.title
                              }
                              className="w-full md:w-32 h-32 rounded-2xl object-cover"
                            />

                            {/* DETAILS */}
                            <div className="flex-1">
                              <h2 className="text-2xl font-bold">
                                {
                                  product.title
                                }
                              </h2>

                              <p className="text-gray-500 mt-3">
                                Quantity:{" "}
                                {
                                  product.quantity
                                }
                              </p>

                              <div className="flex items-center gap-2 mt-4 text-yellow-500">
                                <FaStar />
                                <FaStar />
                                <FaStar />
                                <FaStar />
                                <FaStar />
                              </div>
                            </div>

                            {/* PRICE */}
                            <div className="text-3xl font-bold text-blue-600">
                              ₹
                              {product.price *
                                product.quantity}
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>

                  {/* SHIPPING */}
                  <div>
                    <h3 className="text-2xl font-bold mb-8">
                      Shipping Details
                    </h3>

                    <div className="bg-gray-100 p-6 rounded-3xl space-y-5">
                      <div className="flex items-center gap-3">
                        <FaMapMarkerAlt className="text-blue-600 text-xl" />

                        <span className="font-bold text-lg">
                          {
                            order
                              .shipping
                              ?.fullName
                          }
                        </span>
                      </div>

                      <p>
                        {
                          order
                            .shipping
                            ?.phone
                        }
                      </p>

                      <p>
                        {
                          order
                            .shipping
                            ?.address
                        }
                      </p>

                      <p>
                        {
                          order
                            .shipping
                            ?.city
                        }
                        ,{" "}
                        {
                          order
                            .shipping
                            ?.state
                        }
                      </p>

                      <p>
                        {
                          order
                            .shipping
                            ?.pincode
                        }
                      </p>

                      {/* DELIVERY */}
                      <div className="flex items-center gap-3 bg-white p-4 rounded-2xl">
                        <FaTruck className="text-blue-600" />

                        <span className="font-semibold">
                          Estimated
                          Delivery:
                          2-4 Days
                        </span>
                      </div>

                      {/* TOTAL */}
                      <div className="border-t pt-5 flex justify-between text-3xl font-bold">
                        <span>Total</span>

                        <span className="text-blue-600">
                        ₹{order?.total || 0}
                        </span>
                      </div>
                    </div>

                    {/* ACTIONS */}
                    <div className="grid gap-4 mt-8">
                      {/* TRACK */}
                      <Link
                        to={`/track-order/${order._id}`}
                        className="bg-blue-600 text-white py-4 rounded-2xl hover:bg-blue-700 transition font-semibold flex items-center justify-center gap-3"
                      >
                        <FaTruck />

                        Track Order
                      </Link>

                      {/* REORDER */}
                      <button
                        onClick={() =>
                          handleReorder(
                            order
                          )
                        }
                        className="border-2 border-gray-300 py-4 rounded-2xl hover:bg-gray-100 transition font-semibold"
                      >
                        Reorder
                      </button>

                      {/* DOWNLOAD */}
                      <button className="border-2 border-gray-300 py-4 rounded-2xl hover:bg-gray-100 transition font-semibold flex items-center justify-center gap-3">
                        <FaDownload />

                        Download Invoice
                      </button>

                      {/* CANCEL */}
                      {order.status !==
                        "Cancelled" &&
                        order.status !==
                          "Delivered" && (
                          <button
                            onClick={() =>
                              handleCancelOrder(
                                order._id
                              )
                            }
                            className="bg-red-500 text-white py-4 rounded-2xl hover:bg-red-600 transition font-semibold"
                          >
                            Cancel Order
                          </button>
                        )}

                      {/* DELIVERED */}
                      {order.status ===
                        "Delivered" && (
                        <div className="bg-green-100 text-green-700 py-4 rounded-2xl font-bold flex items-center justify-center gap-3">
                          <FaCheckCircle />

                          Delivered
                          Successfully
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}