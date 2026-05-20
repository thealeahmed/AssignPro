import express from "express";
import { auth } from "../middleware/auth.js";
import { Product } from "../models/Product.js";
import { User } from "../models/User.js";

const router = express.Router();

router.get("/", auth, async (req, res) => {
  const user = await User.findById(req.user._id).populate("cart.product");
  return res.json(user.cart);
});

router.post("/add", auth, async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const product = await Product.findById(productId);
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  const user = await User.findById(req.user._id);
  const idx = user.cart.findIndex((item) => item.product.toString() === productId);
  if (idx >= 0) {
    user.cart[idx].quantity += Number(quantity);
  } else {
    user.cart.push({ product: productId, quantity: Number(quantity) });
  }
  user.lastCartActivityAt = new Date();

  await user.save();
  await user.populate("cart.product");
  return res.json(user.cart);
});

router.post("/remove", auth, async (req, res) => {
  const { productId } = req.body;
  const user = await User.findById(req.user._id);
  user.cart = user.cart.filter((item) => item.product.toString() !== productId);
  user.lastCartActivityAt = new Date();
  await user.save();
  await user.populate("cart.product");
  return res.json(user.cart);
});

export default router;
