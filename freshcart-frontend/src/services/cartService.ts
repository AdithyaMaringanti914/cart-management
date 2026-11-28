import { api } from './api';
import type { CartResponse } from '../types';

export const cartService = {
  /**
   * Get active shopping cart from Order Service via Gateway
   */
  async getCart(): Promise<CartResponse> {
    const response = await api.get<CartResponse>('/api/cart');
    return response.data;
  },

  /**
   * Add SKU to cart
   */
  async addToCart(sku: string, quantity: number = 1): Promise<CartResponse> {
    const response = await api.post<CartResponse>('/api/cart/items', { sku, quantity });
    return response.data;
  },

  /**
   * Update SKU quantity in cart
   */
  async updateQuantity(sku: string, quantity: number): Promise<CartResponse> {
    const response = await api.put<CartResponse>(`/api/cart/items/${sku}`, { quantity });
    return response.data;
  },

  /**
   * Remove item from cart
   */
  async removeItem(sku: string): Promise<CartResponse> {
    const response = await api.delete<CartResponse>(`/api/cart/items/${sku}`);
    return response.data;
  },

  /**
   * Clear entire cart
   */
  async clearCart(): Promise<CartResponse> {
    const response = await api.delete<CartResponse>('/api/cart');
    return response.data;
  }
};
