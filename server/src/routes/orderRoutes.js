import express from "express";
import { auth, adminOnly } from "../middleware/auth.js";
import { User } from "../models/User.js";
import { Order } from "../models/Order.js";

const router = express.Router();

router.post("/", auth, async (req, res) => {
  const user = await User.findById(req.user._id).populate("cart.product");
  if (user.cart.length === 0) {
    return res.status(400).json({ message: "Cart is empty" });
  }

  const items = user.cart.map((item) => ({
    product: item.product._id,
    name: item.product.name,
    price: item.product.price,
    quantity: item.quantity
  }));

  const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const couponMap = { SAVE10: 10, ACADEMIC15: 15, FIRST20: 20 };
  const discountPercent = couponMap[user.activeCoupon] || 0;
  const discountedTotal = Number((totalAmount * (1 - discountPercent / 100)).toFixed(2));

  const order = await Order.create({
    user: user._id,
    items,
    totalAmount: discountedTotal,
    trackingHistory: [{ status: "PENDING", note: "Order placed" }]
  });

  user.cart = [];
  user.activeCoupon = "";
  await user.save();

  return res.status(201).json(order);
});

router.get("/", auth, adminOnly, async (_req, res) => {
  const orders = await Order.find().populate("user", "name email").sort({ createdAt: -1 });
  return res.json(orders);
});

router.get("/mine", auth, async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  return res.json(orders);
});

router.post("/:id/checkout", auth, async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) return res.status(404).json({ message: "Order not found" });
  order.paymentStatus = "PAID";
  if (order.status === "PENDING") order.status = "PROCESSING";
  order.trackingHistory.push({ status: "PROCESSING", note: "Sandbox checkout successful" });
  await order.save();
  return res.json(order);
});

router.get("/:id/tracking", auth, async (req, res) => {
  const where = req.user.role === "ADMIN" ? { _id: req.params.id } : { _id: req.params.id, user: req.user._id };
  const order = await Order.findOne(where);
  if (!order) return res.status(404).json({ message: "Order not found" });
  return res.json({ status: order.status, paymentStatus: order.paymentStatus, trackingHistory: order.trackingHistory });
});

router.patch("/:id/status", auth, adminOnly, async (req, res) => {
  const { status, note = "" } = req.body;
  if (!["PENDING", "PROCESSING", "SHIPPED", "COMPLETED", "CANCELLED"].includes(status)) {
    return res.status(400).json({ message: "Invalid status" });
  }
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: "Order not found" });
  order.status = status;
  order.trackingHistory.push({ status, note: note || `Status changed to ${status}` });
  await order.save();
  return res.json(order);
});

export default router;
