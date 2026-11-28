import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { CartItem, Product, CartResponse } from '../types';
import { cartService } from '../services/cartService';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

interface CartContextType {
  cart: CartResponse;
  totalItems: number;
  isCartDrawerOpen: boolean;
  openCartDrawer: () => void;
  closeCartDrawer: () => void;
  addToCart: (product: Product, quantity?: number) => Promise<void>;
  updateQuantity: (sku: string, quantity: number) => Promise<void>;
  removeItem: (sku: string) => Promise<void>;
  clearCart: () => Promise<void>;
  getItemQuantity: (sku: string) => number;
  isLoading: boolean;
}

const initialCart: CartResponse = {
  items: [],
  subtotal: 0,
  taxAmount: 0,
  deliveryFee: 0,
  discountAmount: 0,
  totalAmount: 0,
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartResponse>(() => {
    const saved = localStorage.getItem('freshcart_guest_cart');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return initialCart;
      }
    }
    return initialCart;
  });

  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { isAuthenticated } = useAuth();
  const { success, error } = useToast();

  // Recalculate totals for local guest cart
  const recalculateCart = (items: CartItem[]): CartResponse => {
    const subtotal = +items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0).toFixed(2);
    const taxAmount = +(subtotal * 0.05).toFixed(2);
    const deliveryFee = subtotal === 0 ? 0 : subtotal >= 50 ? 0 : 5.0;
    const totalAmount = +(subtotal + taxAmount + deliveryFee).toFixed(2);
    return {
      items,
      subtotal,
      taxAmount,
      deliveryFee,
      discountAmount: 0,
      totalAmount,
    };
  };

  // Sync with backend if authenticated
  const fetchBackendCart = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await cartService.getCart();
      setCart(data);
    } catch (err) {
      console.warn('Backend cart not initialized yet, using local cart state');
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchBackendCart();
    }
  }, [isAuthenticated, fetchBackendCart]);

  // Persist guest cart locally
  useEffect(() => {
    if (!isAuthenticated) {
      localStorage.setItem('freshcart_guest_cart', JSON.stringify(cart));
    }
  }, [cart, isAuthenticated]);

  const openCartDrawer = () => setIsCartDrawerOpen(true);
  const closeCartDrawer = () => setIsCartDrawerOpen(false);

  const addToCart = async (product: Product, quantity = 1) => {
    setIsLoading(true);
    try {
      if (isAuthenticated) {
        const updated = await cartService.addToCart(product.sku, quantity);
        setCart(updated);
      } else {
        // Optimistic guest cart
        setCart((prev) => {
          const existing = prev.items.find((item) => item.sku === product.sku);
          let newItems: CartItem[];
          if (existing) {
            newItems = prev.items.map((item) =>
              item.sku === product.sku
                ? {
                    ...item,
                    quantity: item.quantity + quantity,
                    subtotal: +(item.unitPrice * (item.quantity + quantity)).toFixed(2),
                  }
                : item
            );
          } else {
            const newItem: CartItem = {
              productId: product.id,
              sku: product.sku,
              productName: product.name,
              unitPrice: product.price,
              quantity,
              subtotal: +(product.price * quantity).toFixed(2),
              imageUrl: product.imageUrl,
              unit: product.unit,
            };
            newItems = [...prev.items, newItem];
          }
          return recalculateCart(newItems);
        });
      }
      success(`Added ${product.name} to cart`);
      openCartDrawer();
    } catch (err) {
      error(`Failed to add item to cart`);
    } finally {
      setIsLoading(false);
    }
  };

  const updateQuantity = async (sku: string, quantity: number) => {
    setIsLoading(true);
    try {
      if (isAuthenticated) {
        const updated = await cartService.updateQuantity(sku, quantity);
        setCart(updated);
      } else {
        setCart((prev) => {
          let newItems: CartItem[];
          if (quantity <= 0) {
            newItems = prev.items.filter((item) => item.sku !== sku);
          } else {
            newItems = prev.items.map((item) =>
              item.sku === sku
                ? {
                    ...item,
                    quantity,
                    subtotal: +(item.unitPrice * quantity).toFixed(2),
                  }
                : item
            );
          }
          return recalculateCart(newItems);
        });
      }
    } catch (err) {
      error('Failed to update quantity');
    } finally {
      setIsLoading(false);
    }
  };

  const removeItem = async (sku: string) => {
    setIsLoading(true);
    try {
      if (isAuthenticated) {
        const updated = await cartService.removeItem(sku);
        setCart(updated);
      } else {
        setCart((prev) => {
          const newItems = prev.items.filter((item) => item.sku !== sku);
          return recalculateCart(newItems);
        });
      }
      success('Item removed from cart');
    } catch (err) {
      error('Failed to remove item');
    } finally {
      setIsLoading(false);
    }
  };

  const clearCart = async () => {
    setIsLoading(true);
    try {
      if (isAuthenticated) {
        const updated = await cartService.clearCart();
        setCart(updated);
      } else {
        setCart(initialCart);
      }
      success('Cart cleared');
    } catch (err) {
      error('Failed to clear cart');
    } finally {
      setIsLoading(false);
    }
  };

  const getItemQuantity = (sku: string): number => {
    const item = cart.items.find((i) => i.sku === sku);
    return item ? item.quantity : 0;
  };

  const totalItems = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        totalItems,
        isCartDrawerOpen,
        openCartDrawer,
        closeCartDrawer,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        getItemQuantity,
        isLoading,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
