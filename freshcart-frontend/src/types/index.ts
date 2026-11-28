// FreshCart TypeScript Domain Types

export interface Product {
  id: number;
  name: string;
  description: string;
  sku: string;
  price: number;
  stockQuantity: number;
  category: string;
  imageUrl: string;
  unit: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
  // UI merchandising enhancements
  originalPrice?: number;
  discountPercent?: number;
  rating?: number;
  reviewsCount?: number;
  isDeal?: boolean;
  isBestSeller?: boolean;
  isFreshPick?: boolean;
}

export interface PageResponse<T> {
  content: T[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: 'CUSTOMER' | 'ADMIN';
  enabled: boolean;
  createdAt?: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: User;
}

export interface CartItem {
  id?: number;
  productId?: number;
  sku: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  imageUrl?: string;
  unit?: string;
}

export interface CartResponse {
  id?: number;
  userId?: number;
  items: CartItem[];
  subtotal: number;
  taxAmount: number;
  deliveryFee: number;
  discountAmount: number;
  totalAmount: number;
}

export interface CategoryInfo {
  id: string;
  name: string;
  iconName: string;
  imageUrl: string;
  itemCount: string;
  accentBg: string;
}

export interface FilterOptions {
  category?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  sortBy?: 'featured' | 'price-asc' | 'price-desc' | 'name';
}

export interface DeliveryAddressDto {
  line1: string;
  city: string;
  state: string;
  postalCode: string;
  phone: string;
}

export interface CheckoutRequest {
  deliveryAddress: DeliveryAddressDto;
}

export interface OrderItemResponse {
  id: number;
  productId: number;
  sku: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface OrderResponse {
  id: number;
  orderNumber: string;
  userId: number;
  subtotal: number;
  taxAmount: number;
  deliveryFee: number;
  discountAmount: number;
  totalAmount: number;
  status:
    | 'PENDING'
    | 'CONFIRMED'
    | 'PROCESSING'
    | 'READY_FOR_DELIVERY'
    | 'OUT_FOR_DELIVERY'
    | 'DELIVERED'
    | 'CANCELLED'
    | 'FAILED';
  reservationId?: string;
  deliveryAddress: DeliveryAddressDto;
  items: OrderItemResponse[];
  createdAt: string;
  updatedAt: string;
  cancelledAt?: string;
  cancellationReason?: string;
}

export interface SavedAddress {
  id: string;
  fullName: string;
  line1: string;
  city: string;
  state: string;
  postalCode: string;
  phone: string;
  isDefault: boolean;
  type?: 'Home' | 'Work' | 'Other';
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'ORDER_PLACED' | 'ORDER_PROCESSING' | 'ORDER_DISPATCHED' | 'ORDER_DELIVERED' | 'ORDER_CANCELLED' | 'SYSTEM';
  orderNumber?: string;
  link?: string;
}


