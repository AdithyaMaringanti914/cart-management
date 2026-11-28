import React from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  MapPin, 
  Phone, 
  Receipt, 
  Package, 
  Calendar,
  AlertCircle,
  Truck
} from 'lucide-react';
import type { OrderResponse } from '../../types';
import { OrderStatusBadge } from './OrderStatusBadge';
import { OrderTimeline } from './OrderTimeline';

interface OrderDetailsModalProps {
  order: OrderResponse | null;
  isOpen: boolean;
  onClose: () => void;
  onCancelRequest?: (order: OrderResponse) => void;
}

export const OrderDetailsModal: React.FC<OrderDetailsModalProps> = ({
  order,
  isOpen,
  onClose,
  onCancelRequest,
}) => {
  if (!isOpen || !order) return null;

  const isCancellable = ['PENDING', 'CONFIRMED', 'PROCESSING', 'READY_FOR_DELIVERY'].includes(order.status);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-border overflow-hidden my-auto max-h-[90vh] flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-border bg-slate-50/80 shrink-0">
            <div>
              <div className="flex items-center gap-3">
                <h3 className="font-extrabold text-content text-base sm:text-lg">Order Details</h3>
                <OrderStatusBadge status={order.status} size="sm" />
              </div>
              <div className="flex items-center gap-2 mt-1 text-xs text-content-secondary">
                <span className="font-mono font-bold text-slate-700">{order.orderNumber}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(order.createdAt).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-content-secondary hover:bg-slate-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
            {/* Fulfillment Timeline */}
            <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200">
              <h4 className="text-xs font-bold text-content-secondary uppercase tracking-wider mb-2">
                Fulfillment Status
              </h4>
              <OrderTimeline
                status={order.status}
                createdAt={order.createdAt}
                updatedAt={order.updatedAt}
                cancellationReason={order.cancellationReason}
                cancelledAt={order.cancelledAt}
              />
            </div>

            {/* Line Items */}
            <div>
              <h4 className="text-xs font-bold text-content-secondary uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Package className="w-4 h-4 text-primary" />
                Ordered Items ({order.items.length})
              </h4>
              <div className="divide-y divide-border border border-border rounded-2xl overflow-hidden bg-white">
                {order.items.map((item) => (
                  <div key={item.id} className="p-3.5 sm:p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center font-bold text-xs text-primary border border-slate-200 shrink-0">
                        🛒
                      </div>
                      <div>
                        <h5 className="text-xs sm:text-sm font-bold text-content">{item.productName}</h5>
                        <p className="text-[11px] text-content-secondary">
                          SKU: <span className="font-mono">{item.sku}</span> • Qty: <span className="font-bold text-content">{item.quantity}</span> × ${item.unitPrice.toFixed(2)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs sm:text-sm font-black text-content">
                        ${item.subtotal.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Delivery and Payment Address */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-xs font-bold text-content-secondary uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-primary-accent" />
                  Delivery Address
                </span>
                <p className="text-xs text-content font-semibold">{order.deliveryAddress.line1}</p>
                <p className="text-xs text-content-secondary">
                  {order.deliveryAddress.city}, {order.deliveryAddress.state} {order.deliveryAddress.postalCode}
                </p>
                <p className="text-xs text-content-secondary flex items-center gap-1 pt-1">
                  <Phone className="w-3 h-3 text-slate-400" />
                  {order.deliveryAddress.phone}
                </p>
              </div>

              {/* Price Breakdown */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-xs font-bold text-content-secondary uppercase tracking-wider flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5 text-primary" />
                  Order Summary
                </span>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-content-secondary">
                    <span>Subtotal</span>
                    <span>${order.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-content-secondary">
                    <span>Estimated Tax (8%)</span>
                    <span>${order.taxAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-content-secondary">
                    <span>Delivery Fee</span>
                    <span>{order.deliveryFee === 0 ? <span className="text-primary font-bold">FREE</span> : `$${order.deliveryFee.toFixed(2)}`}</span>
                  </div>
                  {order.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-bold">
                      <span>Discount</span>
                      <span>-${order.discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-border flex justify-between text-sm font-black text-content">
                    <span>Total Paid</span>
                    <span className="text-primary text-base font-black">${order.totalAmount.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            {order.reservationId && (
              <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 rounded-xl text-[11px] text-content-secondary font-mono">
                <AlertCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Inventory Reservation ID: {order.reservationId}</span>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-4 sm:p-5 border-t border-border bg-slate-50 flex items-center justify-between gap-3 shrink-0 flex-wrap">
            <div className="flex items-center gap-2">
              <Link
                to={`/track/${order.orderNumber}`}
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-primary text-white hover:bg-primary-light text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
              >
                <Truck className="w-3.5 h-3.5 text-primary-accent" />
                <span>Track Live Delivery</span>
              </Link>
              {isCancellable && onCancelRequest && (
                <button
                  onClick={() => onCancelRequest(order)}
                  className="px-4 py-2.5 rounded-xl border border-rose-300 text-rose-600 hover:bg-rose-50 text-xs font-bold transition-colors"
                >
                  Cancel Order
                </button>
              )}
            </div>
            <button
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold transition-colors"
            >
              Close
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
