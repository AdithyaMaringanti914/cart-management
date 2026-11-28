import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  MapPin, 
  Truck, 
  CreditCard, 
  Banknote, 
  ShieldCheck, 
  Lock, 
  ArrowLeft, 
  CheckCircle2, 
  ShoppingBag, 
  Loader2,
  AlertCircle
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { orderService } from '../services/orderService';
import type { DeliveryAddressDto, OrderResponse } from '../types';

export const CheckoutPage: React.FC = () => {
  const { cart, clearCart, isLoading: isCartLoading } = useCart();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  // Address form fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+1-555-0199');
  const [line1, setLine1] = useState('742 Evergreen Terrace');
  const [city, setCity] = useState('Springfield');
  const [state, setState] = useState('IL');
  const [postalCode, setPostalCode] = useState('62701');

  // Delivery & Payment options
  const [deliveryOption, setDeliveryOption] = useState<'express' | 'standard'>('express');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'card'>('cod');

  // Card details placeholder state
  const [cardNumber, setCardNumber] = useState('•••• •••• •••• 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvv, setCardCvv] = useState('123');

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Pre-fill name from auth profile
  useEffect(() => {
    if (user?.fullName) {
      setFullName(user.fullName);
    }
  }, [user]);

  // Auth Guard: redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      navigate('/login?redirect=/checkout', { replace: true, state: { from: location } });
    }
  }, [isAuthenticated, isAuthLoading, navigate, location]);

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return; // Prevent duplicate clicks

    // Validation
    if (!line1.trim() || !city.trim() || !state.trim() || !postalCode.trim() || !phone.trim()) {
      setErrorMessage('Please fill in all required delivery address fields.');
      toastError('Please complete your delivery address.');
      return;
    }

    if (cart.items.length === 0) {
      setErrorMessage('Your shopping cart is empty. Please add items before checking out.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const deliveryAddress: DeliveryAddressDto = {
      line1: line1.trim(),
      city: city.trim(),
      state: state.trim(),
      postalCode: postalCode.trim(),
      phone: phone.trim(),
    };

    try {
      const orderResponse: OrderResponse = await orderService.checkout({ deliveryAddress });
      
      // Clear local / session cart state
      await clearCart();
      success(`Order placed successfully! Order #${orderResponse.orderNumber}`);

      // Navigate to order confirmation
      navigate(`/order-confirmation/${orderResponse.orderNumber}`, {
        state: { order: orderResponse },
        replace: true,
      });
    } catch (err: any) {
      console.error('Checkout failed:', err);
      const apiMsg =
        err.response?.data?.message ||
        'Order placement failed. Please verify item stock or address details and try again.';
      setErrorMessage(apiMsg);
      toastError(apiMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // If still checking auth state
  if (isAuthLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <p className="text-xs text-content-secondary font-medium">Checking authentication...</p>
      </div>
    );
  }

  // If empty cart
  if (cart.items.length === 0 && !isCartLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-content-muted mx-auto">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black text-content">Your Cart is Empty</h2>
        <p className="text-xs text-content-secondary max-w-md mx-auto">
          You don't have any items in your FreshCart to checkout. Browse our farm-fresh catalog to begin.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white font-bold text-xs rounded-xl hover:bg-primary-light transition-colors shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Grocery Catalog</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* 1. Checkout Header Breadcrumb */}
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="p-2 rounded-xl bg-white border border-border hover:bg-slate-50 transition-colors text-content-secondary"
            title="Return to store"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-content tracking-tight flex items-center gap-2">
              <span>Checkout</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary-subtle text-primary font-bold">
                Secure SSL
              </span>
            </h1>
            <p className="text-xs text-content-secondary">
              Review your items and enter cold-chain delivery details
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
          <Lock className="w-4 h-4 text-emerald-600" />
          <span>256-Bit Encrypted Checkout</span>
        </div>
      </div>

      {/* Error Alert if any */}
      {errorMessage && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-rose-800 text-xs font-medium"
        >
          <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block">Checkout Problem Encountered:</span>
            <span>{errorMessage}</span>
          </div>
        </motion.div>
      )}

      {/* 2. Main Checkout Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Side: Delivery Details, Shipping Options, Payment Selection */}
        <form onSubmit={handleSubmitOrder} className="lg:col-span-7 space-y-6">
          {/* Section 1: Delivery Address */}
          <div className="bg-white rounded-3xl p-6 border border-border shadow-card space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-border">
              <div className="w-8 h-8 rounded-xl bg-primary-subtle text-primary flex items-center justify-center font-bold">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-content">1. Delivery Address</h2>
                <p className="text-[11px] text-content-secondary">Where should our cold-chain courier drop off your groceries?</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-content mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Jane Doe"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-border rounded-xl text-xs font-medium text-content focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-content mb-1">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-border rounded-xl text-xs font-medium text-content focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-content mb-1">Street Address (Line 1) *</label>
                <input
                  type="text"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="House number, street name, apartment or suite"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-border rounded-xl text-xs font-medium text-content focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-content mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Springfield"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-border rounded-xl text-xs font-medium text-content focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-content mb-1">State *</label>
                  <input
                    type="text"
                    required
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="IL"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-border rounded-xl text-xs font-medium text-content focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-content mb-1">ZIP Code *</label>
                  <input
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="62701"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-border rounded-xl text-xs font-medium text-content focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Delivery Option */}
          <div className="bg-white rounded-3xl p-6 border border-border shadow-card space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-border">
              <div className="w-8 h-8 rounded-xl bg-primary-subtle text-primary flex items-center justify-center font-bold">
                <Truck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-content">2. Delivery Method</h2>
                <p className="text-[11px] text-content-secondary">Choose your preferred fulfillment window</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                onClick={() => setDeliveryOption('express')}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                  deliveryOption === 'express'
                    ? 'border-primary bg-primary-subtle/20 shadow-sm'
                    : 'border-border bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-extrabold text-xs text-primary flex items-center gap-1.5">
                    <CheckCircle2 className={`w-4 h-4 ${deliveryOption === 'express' ? 'text-primary-accent' : 'text-slate-300'}`} />
                    FreshCart Express (Under 60 Min)
                  </span>
                  <span className="text-xs font-bold text-content">
                    {cart.deliveryFee === 0 ? 'FREE' : `$${cart.deliveryFee.toFixed(2)}`}
                  </span>
                </div>
                <p className="text-[11px] text-content-secondary">
                  Packed in insulated thermal bags directly from the nearest regional cold-storage hub.
                </p>
              </div>

              <div
                onClick={() => setDeliveryOption('standard')}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                  deliveryOption === 'standard'
                    ? 'border-primary bg-primary-subtle/20 shadow-sm'
                    : 'border-border bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-extrabold text-xs text-content flex items-center gap-1.5">
                    <CheckCircle2 className={`w-4 h-4 ${deliveryOption === 'standard' ? 'text-primary-accent' : 'text-slate-300'}`} />
                    Scheduled Next Day
                  </span>
                  <span className="text-xs font-bold text-emerald-600">FREE</span>
                </div>
                <p className="text-[11px] text-content-secondary">
                  Tomorrow morning slot (8:00 AM – 11:00 AM). Zero carbon batched delivery.
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: Payment Method UI */}
          <div className="bg-white rounded-3xl p-6 border border-border shadow-card space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-border">
              <div className="w-8 h-8 rounded-xl bg-primary-subtle text-primary flex items-center justify-center font-bold">
                <CreditCard className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-content">3. Payment Selection</h2>
                <p className="text-[11px] text-content-secondary">Safe, touchless payment upon delivery or card tokenization</p>
              </div>
            </div>

            <div className="space-y-3">
              {/* Option 1: Cash / Card on Delivery */}
              <div
                onClick={() => setPaymentMethod('cod')}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                  paymentMethod === 'cod'
                    ? 'border-primary bg-primary-subtle/20 shadow-sm'
                    : 'border-border bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Banknote className="w-5 h-5 text-emerald-600" />
                    <div>
                      <p className="text-xs font-extrabold text-content">Cash / Card on Delivery</p>
                      <p className="text-[11px] text-content-secondary">Pay securely with card, cash, or contactless mobile reader when your courier arrives.</p>
                    </div>
                  </div>
                  <CheckCircle2 className={`w-5 h-5 shrink-0 ${paymentMethod === 'cod' ? 'text-primary-accent' : 'text-slate-300'}`} />
                </div>
              </div>

              {/* Option 2: Credit / Debit Card (Placeholder UI) */}
              <div
                onClick={() => setPaymentMethod('card')}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                  paymentMethod === 'card'
                    ? 'border-primary bg-primary-subtle/20 shadow-sm'
                    : 'border-border bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <CreditCard className="w-5 h-5 text-primary" />
                    <div>
                      <p className="text-xs font-extrabold text-content">Credit or Debit Card (Test Mode)</p>
                      <p className="text-[11px] text-content-secondary">Simulated card authorization tokenized through Spring Cloud Gateway.</p>
                    </div>
                  </div>
                  <CheckCircle2 className={`w-5 h-5 shrink-0 ${paymentMethod === 'card' ? 'text-primary-accent' : 'text-slate-300'}`} />
                </div>

                {paymentMethod === 'card' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="pt-3 border-t border-border/80 space-y-3"
                  >
                    <div>
                      <label className="block text-[11px] font-bold text-content mb-1">Card Number</label>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-border rounded-xl text-xs font-mono text-content focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-content mb-1">Expiration</label>
                        <input
                          type="text"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-border rounded-xl text-xs font-mono text-content focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-content mb-1">Security Code (CVV)</label>
                        <input
                          type="password"
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-border rounded-xl text-xs font-mono text-content focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Submit Button (Visible only on small screens) */}
          <div className="lg:hidden">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-primary-accent hover:bg-primary-accentHover text-primary-dark font-black text-sm rounded-2xl shadow-lg flex items-center justify-center gap-2 transition-transform active:scale-98 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Reserving Stock & Placing Order...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-5 h-5" />
                  <span>Place Your Order • ${cart.totalAmount.toFixed(2)}</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Right Side: Order Summary Sticky Sidebar */}
        <div className="lg:col-span-5 sticky top-24 space-y-4">
          <div className="bg-white rounded-3xl p-6 border border-border shadow-card space-y-4">
            <h3 className="text-base font-extrabold text-content pb-3 border-b border-border flex items-center justify-between">
              <span>Order Summary</span>
              <span className="text-xs font-semibold text-content-secondary">
                {cart.items.reduce((s, i) => s + i.quantity, 0)} items
              </span>
            </h3>

            {/* Items Mini-List */}
            <div className="divide-y divide-border/60 max-h-60 overflow-y-auto pr-1">
              {cart.items.map((item) => (
                <div key={item.sku} className="py-2.5 flex items-center gap-3">
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="w-12 h-12 object-contain rounded-lg bg-slate-50 p-1 border border-border shrink-0"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=200&q=80';
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-content truncate">{item.productName}</p>
                    <p className="text-[11px] text-content-secondary">
                      Qty: {item.quantity} × ${item.unitPrice.toFixed(2)}
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-content shrink-0">
                    ${item.subtotal.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            {/* Calculations Breakdown */}
            <div className="pt-3 border-t border-border space-y-2 text-xs">
              <div className="flex justify-between text-content-secondary">
                <span>Items Subtotal</span>
                <span className="font-semibold text-content">${cart.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-content-secondary">
                <span>Estimated Sales Tax (5%)</span>
                <span className="font-semibold text-content">${cart.taxAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-content-secondary">
                <span>Delivery Fulfillment</span>
                <span className="font-semibold text-content">
                  {cart.deliveryFee === 0 ? (
                    <span className="text-emerald-600 font-extrabold uppercase text-[10px]">FREE</span>
                  ) : (
                    `$${cart.deliveryFee.toFixed(2)}`
                  )}
                </span>
              </div>
              <div className="pt-3 border-t border-border flex justify-between items-baseline">
                <span className="text-sm font-black text-content">Order Total</span>
                <span className="text-xl font-black text-primary">${cart.totalAmount.toFixed(2)}</span>
              </div>
            </div>

            {/* Desktop Place Order CTA Button */}
            <div className="hidden lg:block pt-2">
              <button
                type="button"
                onClick={handleSubmitOrder}
                disabled={isSubmitting}
                className="w-full py-3.5 bg-primary-accent hover:bg-primary-accentHover text-primary-dark font-black text-sm rounded-xl shadow-lg flex items-center justify-center gap-2 transition-transform active:scale-98 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Processing Checkout Saga...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-5 h-5" />
                    <span>Place Your Order</span>
                  </>
                )}
              </button>
            </div>

            {/* Guarantees */}
            <div className="pt-3 border-t border-border/80 text-[11px] text-content-secondary space-y-1.5">
              <div className="flex items-center gap-1.5 text-slate-500">
                <CheckCircle2 className="w-3.5 h-3.5 text-primary-accent" />
                <span>Distributed Saga inventory locking</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-500">
                <CheckCircle2 className="w-3.5 h-3.5 text-primary-accent" />
                <span>No cancellation penalties before dispatch</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
