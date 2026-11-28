import { api } from './api';
import type { CheckoutRequest, OrderResponse, PageResponse } from '../types';

export interface AdminOrdersFilter {
  status?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: string;
}

export const orderService = {
  /**
   * Submit checkout with delivery address and trigger distributed Saga
   */
  async checkout(request: CheckoutRequest): Promise<OrderResponse> {
    const response = await api.post<OrderResponse>('/api/orders/checkout', request);
    return response.data;
  },

  /**
   * Fetch paginated orders for authenticated customer
   */
  async getUserOrders(page: number = 0, size: number = 10): Promise<PageResponse<OrderResponse>> {
    const response = await api.get<PageResponse<OrderResponse>>('/api/orders', {
      params: { page, size },
    });
    return response.data;
  },

  /**
   * Fetch specific order details by ID
   */
  async getOrderById(orderId: number): Promise<OrderResponse> {
    const response = await api.get<OrderResponse>(`/api/orders/${orderId}`);
    return response.data;
  },

  /**
   * Fetch order details by orderNumber (resolves order ID from user's orders or platform orders)
   */
  async getOrderByNumber(orderNumber: string): Promise<OrderResponse> {
    const cleanNumber = orderNumber.trim().toUpperCase();

    // 1. Check user orders
    try {
      const userOrders = await this.getUserOrders(0, 100);
      const matched = userOrders.content.find(
        (o) => o.orderNumber.trim().toUpperCase() === cleanNumber
      );
      if (matched) {
        // Fetch freshest details by ID
        return await this.getOrderById(matched.id);
      }
    } catch {
      // Fall through to admin check or error
    }

    // 2. Check admin orders if user has admin privileges
    try {
      const adminOrders = await this.getAllOrders({ size: 100 });
      const matchedAdmin = adminOrders.content.find(
        (o) => o.orderNumber.trim().toUpperCase() === cleanNumber
      );
      if (matchedAdmin) {
        return await this.getOrderById(matchedAdmin.id);
      }
    } catch {
      // ignore
    }

    throw new Error(`Order ${orderNumber} was not found in your FreshCart account.`);
  },

  /**
   * Cancel order and release reserved stock
   */
  async cancelOrder(orderId: number, reason: string = 'Customer requested cancellation'): Promise<OrderResponse> {
    const response = await api.post<OrderResponse>(`/api/orders/${orderId}/cancel`, { reason });
    return response.data;
  },

  /**
   * ADMIN: Fetch all platform orders with optional status filter and pagination
   */
  async getAllOrders(filters?: AdminOrdersFilter): Promise<PageResponse<OrderResponse>> {
    const params: Record<string, unknown> = {
      page: filters?.page ?? 0,
      size: filters?.size ?? 20,
      sortBy: filters?.sortBy ?? 'createdAt',
      sortDir: filters?.sortDir ?? 'desc',
    };
    if (filters?.status && filters.status !== 'ALL') {
      params.status = filters.status;
    }
    const response = await api.get<PageResponse<OrderResponse>>('/api/admin/orders', { params });
    return response.data;
  },

  /**
   * ADMIN: Fetch order details by ID
   */
  async getAdminOrderById(orderId: number): Promise<OrderResponse> {
    const response = await api.get<OrderResponse>(`/api/admin/orders/${orderId}`);
    return response.data;
  },

  /**
   * ADMIN: Advance or update order status
   */
  async updateOrderStatus(orderId: number, status: string, reason?: string): Promise<OrderResponse> {
    const response = await api.put<OrderResponse>(`/api/admin/orders/${orderId}/status`, {
      status,
      reason: reason || `Status advanced to ${status} by admin`,
    });
    return response.data;
  },
};

