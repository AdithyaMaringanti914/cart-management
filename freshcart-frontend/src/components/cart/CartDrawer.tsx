import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, Truck } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { Link } from 'react-router-dom';

export const CartDrawer: React.FC = () => {
  const { cart, isCartDrawerOpen, closeCartDrawer, updateQuantity, removeItem, clearCart } = useCart();

  const freeDeliveryThreshold = 50.0;
  const progressPercent = Math.min(100, Math.round((cart.subtotal / freeDeliveryThreshold) * 100));
  const amountToFree = Math.max(0, +(freeDeliveryThreshold - cart.subtotal).toFixed(2));

  return (
    <AnimatePresence>
      {isCartDrawerOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCartDrawer}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-screen max-w-md bg-surface shadow-2xl flex flex-col"
            >
              {/* Drawer Header */}
              <div className="p-4 bg-primary text-white flex items-center justify-between border-b border-primary-light">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-primary-accent" />
                  <h2 className="text-base font-bold">Your FreshCart ({cart.items.reduce((s, i) => s + i.quantity, 0)})</h2>
                </div>
                <button
                  onClick={closeCartDrawer}
                  className="p-1 rounded-lg hover:bg-primary-light transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Free delivery tier progress bar */}
              <div className="bg-primary-subtle/50 px-4 py-3 border-b border-border">
                <div className="flex items-center justify-between text-xs font-semibold mb-1">
                  <span className="flex items-center gap-1 text-primary">
                    <Truck className="w-3.5 h-3.5" />
                    {amountToFree === 0 ? 'Free Express Delivery unlocked!' : `Add $${amountToFree} for Free Delivery`}
                  </span>
                  <span className="text-content-secondary">{progressPercent}%</span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-primary-accent h-full transition-all duration-300 rounded-full"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Cart Items List */}
              <div className="flex-1 overflow-y-auto p-4 divide-y divide-border">
                {cart.items.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                    <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-content-muted">
                      <ShoppingBag className="w-8 h-8" />
                    </div>
                    <h3 className="text-base font-bold text-content">Your cart is empty</h3>
                    <p className="text-xs text-content-secondary max-w-xs">
                      Explore our farm-fresh fruits, organic dairy, artisan bakery and pantry favorites.
                    </p>
                    <button
                      onClick={closeCartDrawer}
                      className="mt-2 px-5 py-2.5 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary-light transition-colors"
                    >
                      Start Shopping
                    </button>
                  </div>
                ) : (
                  cart.items.map((item) => (
                    <div key={item.sku} className="py-3 flex gap-3 items-center">
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="w-16 h-16 object-contain rounded-lg bg-slate-50 p-1 border border-border shrink-0"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=300&q=80';
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-bold text-content truncate">{item.productName}</h4>
                        <p className="text-[11px] text-content-secondary">
                          ${item.unitPrice.toFixed(2)} {item.unit ? `/ ${item.unit}` : ''}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center border border-border rounded-lg overflow-hidden bg-slate-50">
                            <button
                              onClick={() => updateQuantity(item.sku, item.quantity - 1)}
                              className="p-1 hover:bg-slate-200 text-content-secondary transition-colors"
                              title="Decrease"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-bold text-content">{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.sku, item.quantity + 1)}
                              className="p-1 hover:bg-slate-200 text-content-secondary transition-colors"
                              title="Increase"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <button
                            onClick={() => removeItem(item.sku)}
                            className="text-slate-400 hover:text-rose-500 transition-colors p-1"
                            title="Remove"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-sm font-extrabold text-content">
                          ${item.subtotal.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Drawer Footer with Checkout */}
              {cart.items.length > 0 && (
                <div className="p-4 bg-slate-50 border-t border-border space-y-3">
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between text-content-secondary">
                      <span>Subtotal</span>
                      <span className="font-semibold text-content">${cart.subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-content-secondary">
                      <span>Estimated Tax (5%)</span>
                      <span className="font-semibold text-content">${cart.taxAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-content-secondary">
                      <span>Delivery Fee</span>
                      <span className="font-semibold text-content">
                        {cart.deliveryFee === 0 ? (
                          <span className="text-emerald-600 font-bold uppercase text-[10px]">FREE</span>
                        ) : (
                          `$${cart.deliveryFee.toFixed(2)}`
                        )}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-border flex justify-between text-sm font-extrabold text-content">
                      <span>Estimated Total</span>
                      <span className="text-primary text-base">${cart.totalAmount.toFixed(2)}</span>
                    </div>
                  </div>

                  <Link
                    to="/checkout"
                    onClick={closeCartDrawer}
                    className="w-full py-3 bg-primary-accent hover:bg-primary-accentHover text-primary-dark font-extrabold text-sm rounded-xl shadow-md flex items-center justify-center gap-2 transition-all active:scale-98"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <div className="flex items-center justify-between text-[11px] text-content-muted pt-1">
                    <button
                      onClick={clearCart}
                      className="hover:text-rose-500 transition-colors"
                    >
                      Clear shopping cart
                    </button>
                    <span>Secure 256-bit checkout</span>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
