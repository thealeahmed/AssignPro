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
};

export type AppUser = { _id: string; name: string; email: string; role: string; isActive: boolean };

