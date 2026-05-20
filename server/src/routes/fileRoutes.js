import express from "express";
import { auth } from "../middleware/auth.js";
import { Order } from "../models/Order.js";
import { User } from "../models/User.js";
import fs from "fs";
import path from "path";

const router = express.Router();

// Create uploads directory if it doesn't exist
const uploadsDir = "./uploads";
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Upload requirement file for an order
router.post("/:orderId/upload-requirement", auth, async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Only client can upload requirements
    if (order.user.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (!req.files || Object.keys(req.files).length === 0) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const file = req.files.file;
    const fileName = `${Date.now()}_${file.name}`;
    const filePath = path.join(uploadsDir, fileName);
    const fileUrl = `/uploads/${fileName}`;

    await file.mv(filePath);

    // Add to requirement files
    order.requirementFiles.push({
      fileName: file.name,
      fileUrl,
      fileSize: file.size
    });

    await order.save();

    res.json({
      success: true,
      file: {
        fileName: file.name,
        fileUrl,
        uploadedAt: new Date(),
        fileSize: file.size
      }
    });
  } catch (error) {
    console.error("File upload error:", error);
    res.status(500).json({ message: error.message });
  }
});

// Upload delivery file for completed order
router.post("/:orderId/upload-delivery", auth, async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId).populate("user");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Admin or seller can upload delivery
    const user = await User.findById(req.user.id);
    if (user.role !== "ADMIN" && order.user._id.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized to upload delivery" });
    }

    if (!req.files || Object.keys(req.files).length === 0) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const file = req.files.file;
    const fileName = `${Date.now()}_${file.name}`;
    const filePath = path.join(uploadsDir, fileName);
    const fileUrl = `/uploads/${fileName}`;

    await file.mv(filePath);

    // Add to delivery files
    order.deliveryFiles.push({
      fileName: file.name,
      fileUrl,
      fileSize: file.size,
      uploadedBy: req.user.id
    });

    // Update status
    if (order.status !== "COMPLETED") {
      order.status = "COMPLETED";
      order.trackingHistory.push({
        status: "COMPLETED",
        note: "Work delivered",
        at: new Date()
      });
    }

    await order.save();

    res.json({
      success: true,
      file: {
        fileName: file.name,
        fileUrl,
        uploadedAt: new Date(),
        fileSize: file.size
      }
    });
  } catch (error) {
    console.error("File upload error:", error);
    res.status(500).json({ message: error.message });
  }
});

// Delete requirement file
router.delete("/:orderId/requirement-file/:fileIndex", auth, async (req, res) => {
  try {
    const { orderId, fileIndex } = req.params;
    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.user.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const file = order.requirementFiles[fileIndex];
    if (file && file.fileUrl) {
      const filePath = path.join(uploadsDir, path.basename(file.fileUrl));
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    order.requirementFiles.splice(fileIndex, 1);
    await order.save();

    res.json({ success: true, message: "File deleted" });
  } catch (error) {
    console.error("File delete error:", error);
    res.status(500).json({ message: error.message });
  }
});

// Delete delivery file
router.delete("/:orderId/delivery-file/:fileIndex", auth, async (req, res) => {
  try {
    const { orderId, fileIndex } = req.params;
    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const user = await User.findById(req.user.id);
    if (user.role !== "ADMIN" && order.user.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const file = order.deliveryFiles[fileIndex];
    if (file && file.fileUrl) {
      const filePath = path.join(uploadsDir, path.basename(file.fileUrl));
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    order.deliveryFiles.splice(fileIndex, 1);
    await order.save();

    res.json({ success: true, message: "File deleted" });
  } catch (error) {
    console.error("File delete error:", error);
    res.status(500).json({ message: error.message });
  }
});

export default router;
