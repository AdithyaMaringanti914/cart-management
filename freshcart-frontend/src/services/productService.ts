import { api } from './api';
import type { Product, PageResponse } from '../types';

// Curated high-res grocery photography fallbacks for unmatched or missing items
const PRODUCT_IMAGE_FALLBACKS: Record<string, string> = {
  'Produce': 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=600&q=80',
  'Dairy': 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=600&q=80',
  'Bakery': 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80',
  'Pantry': 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=600&q=80',
  'Beverages': 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=600&q=80',
  'Snacks': 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?auto=format&fit=crop&w=600&q=80',
};

export const productService = {
  /**
   * Fetch paginated products from live Product Service via Gateway
   */
  async getProducts(params?: {
    page?: number;
    size?: number;
    category?: string;
    search?: string;
  }): Promise<PageResponse<Product>> {
    const response = await api.get<PageResponse<Product>>('/api/products', { params });
    const data = response.data;
    
    // Enrich items with merchandising data
    const enrichedContent = data.content.map((p, idx) => {
      const hasDiscount = idx % 2 === 0;
      const originalPrice = hasDiscount ? +(p.price * 1.25).toFixed(2) : undefined;
      const discountPercent = hasDiscount ? 20 : undefined;
      
      return {
        ...p,
        originalPrice,
        discountPercent,
        rating: +(4.5 + (idx % 5) * 0.1).toFixed(1),
        reviewsCount: 45 + (idx * 17) % 250,
        isDeal: hasDiscount,
        isBestSeller: idx < 3,
        isFreshPick: p.category.toLowerCase().includes('produce'),
        imageUrl: p.imageUrl || PRODUCT_IMAGE_FALLBACKS[p.category] || PRODUCT_IMAGE_FALLBACKS['Produce']
      };
    });

    return {
      ...data,
      content: enrichedContent
    };
  },

  /**
   * Fetch single product by ID
   */
  async getProductById(id: number): Promise<Product> {
    const response = await api.get<Product>(`/api/products/${id}`);
    const p = response.data;
    return {
      ...p,
      imageUrl: p.imageUrl || PRODUCT_IMAGE_FALLBACKS[p.category] || PRODUCT_IMAGE_FALLBACKS['Produce']
    };
  },

  /**
   * Fetch single product by SKU
   */
  async getProductBySku(sku: string): Promise<Product> {
    const response = await api.get<Product>(`/api/products/sku/${sku}`);
    const p = response.data;
    return {
      ...p,
      imageUrl: p.imageUrl || PRODUCT_IMAGE_FALLBACKS[p.category] || PRODUCT_IMAGE_FALLBACKS['Produce']
    };
  }
};
