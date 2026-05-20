import express from "express";
import { auth, adminOnly } from "../middleware/auth.js";
import { User } from "../models/User.js";
import { Product } from "../models/Product.js";
import { Order } from "../models/Order.js";

const router = express.Router();

router.get("/me/profile", auth, async (req, res) => {
  const user = await User.findById(req.user._id).select("-password").populate("wishlist");
  return res.json(user);
});

router.get("/me/wishlist", auth, async (req, res) => {
  const user = await User.findById(req.user._id).populate("wishlist");
  return res.json(user.wishlist);
});

router.post("/me/wishlist/add", auth, async (req, res) => {
  const { productId } = req.body;
  const product = await Product.findById(productId);
  if (!product) return res.status(404).json({ message: "Product not found" });

  const user = await User.findById(req.user._id);
  if (!user.wishlist.some((id) => id.toString() === productId)) {
    user.wishlist.push(product._id);
    await user.save();
  }
  await user.populate("wishlist");
  return res.json(user.wishlist);
});

router.post("/me/wishlist/remove", auth, async (req, res) => {
  const { productId } = req.body;
  const user = await User.findById(req.user._id);
  user.wishlist = user.wishlist.filter((id) => id.toString() !== productId);
  await user.save();
  await user.populate("wishlist");
  return res.json(user.wishlist);
});

router.get("/", auth, adminOnly, async (_req, res) => {
  const users = await User.find().select("-password").sort({ createdAt: -1 });
  return res.json(users);
});

router.patch("/:id/role", auth, adminOnly, async (req, res) => {
  const { role } = req.body;
  if (!["ADMIN", "USER"].includes(role)) {
    return res.status(400).json({ message: "Invalid role" });
  }
  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select("-password");
  if (!user) return res.status(404).json({ message: "User not found" });
  return res.json(user);
});

router.patch("/:id/status", auth, adminOnly, async (req, res) => {
  const { isActive } = req.body;
  const user = await User.findByIdAndUpdate(req.params.id, { isActive: Boolean(isActive) }, { new: true }).select(
    "-password"
  );
  if (!user) return res.status(404).json({ message: "User not found" });
  return res.json(user);
});

router.get("/:id/orders", auth, adminOnly, async (req, res) => {
  const orders = await Order.find({ user: req.params.id }).sort({ createdAt: -1 });
  return res.json(orders);
});

export default router;
