export type Product = {
  _id: string;
  name: string;
  description: string;
  seoTitle?: string;
  seoDescription?: string;
  metaKeywords?: string;
  price: number;
  stock: number;
  category?: string;
  imageUrl?: string;
  brand?: string;
  seo?: {
    pageTitle?: string;
    metaDescription?: string;
    metaKeywords?: string;
    canonicalUrl?: string;
    robotsTag?: string;
    seoSlug?: string;
    schemaMarkup?: any;
    openGraphTags?: {
      title?: string;
      description?: string;
      image?: string;
      type?: string;
      url?: string;
    };
    twitterCardTags?: {
      title?: string;
      description?: string;
      image?: string;
      card?: string;
    };
  };
};

export type CartItem = { product: Product; quantity: number };

export type Tracking = { status: string; note: string; at?: string };

export type Order = {
  _id: string;
  status: string;
  paymentStatus?: string;
  totalAmount: number;
  trackingHistory?: Tracking[];
  createdAt?: string;
  requirementFiles?: any[];
  deliveryFiles?: any[];
};

export type AppUser = { _id: string; name: string; email: string; role: "ADMIN" | "USER" | "SELLER"; isActive: boolean };

