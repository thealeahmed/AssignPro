import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: { type: [orderItemSchema], required: true },
    totalAmount: { type: Number, required: true },
    paymentStatus: {
      type: String,
      enum: ["PENDING", "PAID", "FAILED"],
      default: "PENDING"
    },
    status: {
      type: String,
      enum: ["PENDING", "PROCESSING", "SHIPPED", "COMPLETED", "CANCELLED"],
      default: "PENDING"
    },
    trackingHistory: {
      type: [
        {
          status: { type: String, required: true },
          note: { type: String, default: "" },
          at: { type: Date, default: Date.now }
        }
      ],
      default: []
    },
    // Client requirements/files
    requirementFiles: {
      type: [
        {
          fileName: { type: String, required: true },
          fileUrl: { type: String, required: true },
          uploadedAt: { type: Date, default: Date.now },
          fileSize: { type: Number }
        }
      ],
      default: []
    },
    // Freelancer deliverables/completed work
    deliveryFiles: {
      type: [
        {
          fileName: { type: String, required: true },
          fileUrl: { type: String, required: true },
          uploadedAt: { type: Date, default: Date.now },
          fileSize: { type: Number },
          uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
        }
      ],
      default: []
    },
    // Shipping address
    shippingAddress: {
      fullName: String,
      address: String,
      city: String,
      postalCode: String,
      country: { type: String, default: "USA" }
    },
    paymentMethod: String
  },
  { timestamps: true }
);

export const Order = mongoose.model("Order", orderSchema);
