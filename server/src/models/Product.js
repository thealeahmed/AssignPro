import mongoose from "mongoose";

const seoSchema = new mongoose.Schema({
  pageTitle: { type: String, default: "" },
  metaDescription: { type: String, default: "" },
  metaKeywords: { type: String, default: "" },
  canonicalUrl: { type: String, default: "" },
  robotsTag: { type: String, default: "index, follow" },
  seoSlug: { type: String, default: "" },
  schemaMarkup: { type: mongoose.Schema.Types.Mixed, default: {} },
  openGraphTags: {
    title: { type: String, default: "" },
    description: { type: String, default: "" },
    image: { type: String, default: "" },
    type: { type: String, default: "product" },
    url: { type: String, default: "" }
  },
  twitterCardTags: {
    title: { type: String, default: "" },
    description: { type: String, default: "" },
    image: { type: String, default: "" },
    card: { type: String, default: "summary_large_image" }
  }
}, { _id: false });

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    seoTitle: { type: String, default: "" },
    seoDescription: { type: String, default: "" },
    metaKeywords: { type: String, default: "" },
    seo: { type: seoSchema, default: () => ({}) },
    brand: { type: String, default: "Generic" },
    rating: { type: Number, min: 0, max: 5, default: 4.5 },
    views: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
    price: { type: Number, required: true, min: 0 },
    imageUrl: { type: String, default: "" },
    stock: { type: Number, required: true, min: 0, default: 0 },
    category: { type: String, default: "" }
  },
  { timestamps: true }
);

export const Product = mongoose.model("Product", productSchema);
