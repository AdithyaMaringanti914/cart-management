import React from 'react';
import { useLocation, useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  CheckCircle2, 
  ShoppingBag, 
  Truck, 
  MapPin, 
  ArrowRight, 
  Calendar, 
  Clock, 
  ShieldCheck, 
  Copy 
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import type { OrderResponse } from '../types';

export const OrderConfirmationPage: React.FC = () => {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const location = useLocation();
  const { success } = useToast();

  const order = location.state?.order as OrderResponse | undefined;

  const copyOrderNumber = () => {
    const num = order?.orderNumber || orderNumber || '';
    if (num) {
      navigator.clipboard.writeText(num);
      success('Order number copied to clipboard');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-8">
      {/* 1. Success Hero Banner */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="bg-white rounded-3xl p-8 border border-border shadow-card text-center space-y-4"
      >
        <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-widest text-primary-accent">
            Order Confirmed & Locked
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-content tracking-tight">
            Thank You for Your Order!
          </h1>
          <p className="text-xs sm:text-sm text-content-secondary max-w-md mx-auto">
            Your grocery items have been reserved in FreshCart Inventory and our cold-chain team is preparing fulfillment.
          </p>
        </div>

        {/* Order Number Badge */}
        <div className="inline-flex items-center gap-2 bg-slate-50 border border-slate-200 px-4 py-2 rounded-2xl">
          <span className="text-xs text-content-secondary font-medium">Order Number:</span>
          <span className="font-mono text-xs font-black text-primary">
            {order?.orderNumber || orderNumber}
          </span>
          <button
            onClick={copyOrderNumber}
            className="p-1 hover:text-primary transition-colors text-content-secondary"
            title="Copy order number"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
        </div>
      </motion.div>

      {/* 2. Fulfillment Status Timeline */}
      <div className="bg-white rounded-3xl p-6 border border-border shadow-card">
        <h2 className="text-sm font-bold text-content mb-4 flex items-center gap-2">
          <Clock className="w-4 h-4 text-primary-accent" />
          <span>Fulfillment Status</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-emerald-950">Status: {order?.status || 'CONFIRMED'}</p>
              <p className="text-[11px] text-emerald-700">Stock reserved via Saga</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-border flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-primary text-white flex items-center justify-center font-bold">
              <Truck className="w-4 h-4 text-primary-accent" />
            </div>
            <div>
              <p className="font-bold text-content">Fulfillment Window</p>
              <p className="text-[11px] text-content-secondary">Within 45–60 Minutes</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-border flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-slate-800 text-white flex items-center justify-center font-bold">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-content">Payment Method</p>
              <p className="text-[11px] text-content-secondary">Cash / Card on Delivery</p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Order Details Snapshot */}
      {order && (
        <div className="bg-white rounded-3xl p-6 border border-border shadow-card space-y-6">
          <h2 className="text-sm font-bold text-content pb-3 border-b border-border flex items-center justify-between">
            <span>Ordered Items & Delivery Destination</span>
            <span className="text-xs text-content-secondary font-medium">
              Reservation: {order.reservationId || 'N/A'}
            </span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Delivery address */}
            <div className="space-y-2 text-xs">
              <h3 className="font-extrabold text-content flex items-center gap-1.5 text-primary">
                <MapPin className="w-4 h-4" /> Destination
              </h3>
              <div className="p-3 bg-slate-50 rounded-xl border border-border text-content-secondary space-y-0.5">
                <p className="font-bold text-content">{order.deliveryAddress.line1}</p>
                <p>{order.deliveryAddress.city}, {order.deliveryAddress.state} {order.deliveryAddress.postalCode}</p>
                <p className="text-[11px] text-content-muted">Contact: {order.deliveryAddress.phone}</p>
              </div>
            </div>

            {/* Total breakdown */}
            <div className="space-y-2 text-xs">
              <h3 className="font-extrabold text-content flex items-center gap-1.5 text-primary">
                <ShieldCheck className="w-4 h-4" /> Price Summary
              </h3>
              <div className="p-3 bg-slate-50 rounded-xl border border-border space-y-1">
                <div className="flex justify-between text-content-secondary">
                  <span>Subtotal:</span>
                  <span className="font-semibold text-content">${order.subtotal?.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-content-secondary">
                  <span>Tax (5%):</span>
                  <span className="font-semibold text-content">${order.taxAmount?.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-content-secondary">
                  <span>Delivery Fee:</span>
                  <span className="font-semibold text-content">
                    {order.deliveryFee === 0 ? 'FREE' : `$${order.deliveryFee?.toFixed(2)}`}
                  </span>
                </div>
                <div className="pt-2 border-t border-border flex justify-between font-black text-sm text-content">
                  <span>Total Paid:</span>
                  <span className="text-primary">${order.totalAmount?.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Items breakdown list */}
          <div className="pt-4 border-t border-border">
            <h3 className="font-extrabold text-xs text-content mb-3">Items in this Delivery</h3>
            <div className="divide-y divide-border/60">
              {order.items.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center font-bold text-[11px]">
                      ×{item.quantity}
                    </div>
                    <div>
                      <p className="font-bold text-content">{item.productName}</p>
                      <p className="text-[11px] text-content-secondary">SKU: {item.sku}</p>
                    </div>
                  </div>
                  <span className="font-extrabold text-content">
                    ${item.subtotal.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
        <Link
          to={`/track/${order?.orderNumber || orderNumber}`}
          className="w-full sm:w-auto px-6 py-3 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-light transition-colors flex items-center justify-center gap-2 shadow-md"
        >
          <Truck className="w-4 h-4 text-primary-accent" />
          <span>Track Live Delivery</span>
        </Link>
        <Link
          to="/"
          className="w-full sm:w-auto px-6 py-3 rounded-xl bg-white border border-border text-content text-xs font-bold hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 shadow-sm"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Continue Shopping</span>
        </Link>
        <Link
          to="/orders"
          className="w-full sm:w-auto px-6 py-3 rounded-xl bg-white border border-border text-content text-xs font-bold hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 shadow-sm"
        >
          <span>View All Orders</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
};
