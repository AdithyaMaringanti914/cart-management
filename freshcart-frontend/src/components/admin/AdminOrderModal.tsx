import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  MapPin, 
  Phone, 
  Receipt, 
  Package, 
  ArrowRight, 
  RotateCcw, 
  Loader2, 
  ShieldCheck,
  CheckCircle2,
  Clock
} from 'lucide-react';
import type { OrderResponse } from '../../types';
import { OrderStatusBadge } from '../orders/OrderStatusBadge';
import { OrderTimeline } from '../orders/OrderTimeline';

interface AdminOrderModalProps {
  order: OrderResponse | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateStatus: (orderId: number, nextStatus: string, reason?: string) => Promise<void>;
  onCancelOrder: (orderId: number, reason: string) => Promise<void>;
}

export const AdminOrderModal: React.FC<AdminOrderModalProps> = ({
  order,
  isOpen,
  onClose,
  onUpdateStatus,
  onCancelOrder,
}) => {
  const [isUpdating, setIsUpdating] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  if (!isOpen || !order) return null;

  // Determine next logical status progression
  const getNextStatusAction = () => {
    switch (order.status) {
      case 'CONFIRMED':
        return {
          nextStatus: 'PROCESSING',
          label: 'Start Packing (Processing)',
          icon: Package,
          color: 'bg-blue-600 hover:bg-blue-700 text-white',
        };
      case 'PROCESSING':
        return {
          nextStatus: 'READY_FOR_DELIVERY',
          label: 'Stage for Dispatch (Ready)',
          icon: Clock,
          color: 'bg-purple-600 hover:bg-purple-700 text-white',
        };
      case 'READY_FOR_DELIVERY':
        return {
          nextStatus: 'OUT_FOR_DELIVERY',
          label: 'Dispatch to Driver (Out for Delivery)',
          icon: ArrowRight,
          color: 'bg-orange-600 hover:bg-orange-700 text-white',
        };
      case 'OUT_FOR_DELIVERY':
        return {
          nextStatus: 'DELIVERED',
          label: 'Confirm Final Delivery',
          icon: CheckCircle2,
          color: 'bg-primary hover:bg-primary-light text-white',
        };
      default:
        return null;
    }
  };

  const nextAction = getNextStatusAction();
  const isCancellable = ['PENDING', 'CONFIRMED', 'PROCESSING', 'READY_FOR_DELIVERY'].includes(order.status);

  const handleAdvanceStatus = async (status: string) => {
    try {
      setIsUpdating(true);
      await onUpdateStatus(order.id, status, `Fulfillment advanced to ${status} by admin`);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCancel = async () => {
    if (!cancelReason.trim()) return;
    try {
      setIsUpdating(true);
      await onCancelOrder(order.id, cancelReason);
      setShowCancelConfirm(false);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-border overflow-hidden my-auto max-h-[90vh] flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-border bg-slate-900 text-white shrink-0">
            <div>
              <div className="flex items-center gap-3">
                <span className="p-1 rounded-lg bg-white/10 text-primary-accent">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                <h3 className="font-extrabold text-white text-base sm:text-lg">
                  Order Management Console
                </h3>
                <OrderStatusBadge status={order.status} size="sm" />
              </div>
              <div className="flex items-center gap-2 mt-1 text-xs text-slate-300">
                <span className="font-mono font-bold text-primary-accent">{order.orderNumber}</span>
                <span>•</span>
                <span>Customer User ID: #{order.userId}</span>
                <span>•</span>
                <span>Placed on: {new Date(order.createdAt).toLocaleString()}</span>
              </div>
            </div>
            <button
              onClick={onClose}
              disabled={isUpdating}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
            {/* Status Advancement Banner */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-content-secondary uppercase tracking-wider block">
                  Current Stage
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <OrderStatusBadge status={order.status} size="md" />
                  <span className="text-xs text-content-secondary">
                    Last updated: {new Date(order.updatedAt).toLocaleTimeString()}
                  </span>
                </div>
              </div>

              {/* Next Action Button */}
              {nextAction ? (
                <button
                  onClick={() => handleAdvanceStatus(nextAction.nextStatus)}
                  disabled={isUpdating}
                  className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 ${nextAction.color}`}
                >
                  {isUpdating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <nextAction.icon className="w-4 h-4" />
                  )}
                  <span>{nextAction.label}</span>
                </button>
              ) : (
                <span className="text-xs font-bold text-content-secondary bg-slate-200/80 px-3 py-1.5 rounded-xl">
                  Terminal Lifecycle State
                </span>
              )}
            </div>

            {/* Timeline */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <OrderTimeline
                status={order.status}
                createdAt={order.createdAt}
                updatedAt={order.updatedAt}
                cancellationReason={order.cancellationReason}
                cancelledAt={order.cancelledAt}
              />
            </div>

            {/* Order Items */}
            <div>
              <h4 className="text-xs font-bold text-content-secondary uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Package className="w-4 h-4 text-primary" />
                Purchased Inventory Items ({order.items.length})
              </h4>
              <div className="border border-border rounded-2xl overflow-hidden divide-y divide-border bg-white">
                {order.items.map((item) => (
                  <div key={item.id} className="p-3 sm:p-4 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <p className="font-bold text-content text-sm">{item.productName}</p>
                      <p className="text-content-secondary text-[11px] mt-0.5">
                        SKU: <span className="font-mono font-semibold">{item.sku}</span> • Product ID: #{item.productId}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-content">
                        {item.quantity} × ${item.unitPrice.toFixed(2)}
                      </p>
                      <p className="font-black text-primary-dark">${item.subtotal.toFixed(2)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Customer & Financial Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <span className="font-bold text-content-secondary uppercase tracking-wider block flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-primary-accent" /> Customer Delivery Info
                </span>
                <p className="font-bold text-content pt-1">{order.deliveryAddress.line1}</p>
                <p className="text-content-secondary">
                  {order.deliveryAddress.city}, {order.deliveryAddress.state} {order.deliveryAddress.postalCode}
                </p>
                <p className="text-content-secondary flex items-center gap-1 pt-1">
                  <Phone className="w-3 h-3 text-slate-400" /> {order.deliveryAddress.phone}
                </p>
                {order.reservationId && (
                  <div className="mt-2 pt-2 border-t border-slate-200">
                    <span className="text-[10px] text-content-secondary font-mono block">
                      Reservation ID: {order.reservationId}
                    </span>
                  </div>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <span className="font-bold text-content-secondary uppercase tracking-wider block flex items-center gap-1">
                  <Receipt className="w-3.5 h-3.5 text-primary" /> Financial Overview
                </span>
                <div className="flex justify-between text-content-secondary pt-1">
                  <span>Subtotal</span>
                  <span>${order.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-content-secondary">
                  <span>Tax (8%)</span>
                  <span>${order.taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-content-secondary">
                  <span>Delivery Fee</span>
                  <span>${order.deliveryFee.toFixed(2)}</span>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-bold">
                    <span>Discount</span>
                    <span>-${order.discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-black text-content">
                  <span>Total Gross</span>
                  <span className="text-primary font-black">${order.totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Admin Cancellation Box */}
            {isCancellable && (
              <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-200">
                {!showCancelConfirm ? (
                  <div className="flex items-center justify-between">
                    <div>
                      <h5 className="text-xs font-bold text-rose-900">Admin Cancellation Override</h5>
                      <p className="text-[11px] text-rose-700">
                        Cancel order and release inventory hold immediately
                      </p>
                    </div>
                    <button
                      onClick={() => setShowCancelConfirm(true)}
                      className="px-3 py-1.5 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-100 text-xs font-bold transition-colors flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Cancel Order
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs font-bold text-rose-900">
                      Enter administrative reason for cancelling order {order.orderNumber}:
                    </p>
                    <input
                      type="text"
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="e.g., Damaged item in warehouse, Customer phone request..."
                      className="w-full text-xs p-2.5 rounded-xl border border-rose-300 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleCancel}
                        disabled={isUpdating || !cancelReason.trim()}
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors disabled:opacity-50 flex items-center gap-1.5"
                      >
                        {isUpdating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        Confirm Cancellation
                      </button>
                      <button
                        onClick={() => setShowCancelConfirm(false)}
                        className="px-3 py-2 rounded-xl text-xs font-bold text-content-secondary hover:bg-slate-100"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-4 sm:p-5 border-t border-border bg-slate-50 flex items-center justify-between shrink-0">
            <span className="text-[11px] text-content-secondary font-mono">
              Status changes propagate to customer order history instantly
            </span>
            <button
              onClick={onClose}
              disabled={isUpdating}
              className="px-6 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold transition-colors"
            >
              Close Console
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
