
export interface Category {
  id: string;
  name: string;
  slug?: string;
  thumb?: string;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  sale_price: number;
  sku: string;
  description: string;
  meta_description: string;
  slug: string;
  thumb: string;
  quantity: number;
  hidden: boolean;
  track_stock: boolean;
  created_at: string;
  updated_at: string;
  store_id?: string;
}

export interface StoreConfig {
  apiKey: string;
  baseUrl: string;
}
