import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  ChevronRight, 
  MapPin, 
  Copy, 
  Check, 
  Package, 
  RotateCcw,
  Sparkles,
  Truck
} from 'lucide-react';
import type { OrderResponse } from '../../types';
import { OrderStatusBadge } from './OrderStatusBadge';
import { OrderTimeline } from './OrderTimeline';

interface OrderCardProps {
  order: OrderResponse;
  onViewDetails: (order: OrderResponse) => void;
  onCancelRequest: (order: OrderResponse) => void;
}

export const OrderCard: React.FC<OrderCardProps> = ({
  order,
  onViewDetails,
  onCancelRequest,
}) => {
  const [copied, setCopied] = useState(false);
  const [showTimeline, setShowTimeline] = useState(false);

  const handleCopyOrderNumber = () => {
    navigator.clipboard.writeText(order.orderNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isCancellable = ['PENDING', 'CONFIRMED', 'PROCESSING', 'READY_FOR_DELIVERY'].includes(order.status);

  return (
    <div className="bg-white rounded-2xl border border-border shadow-xs hover:shadow-card transition-all overflow-hidden">
      {/* Top Meta Bar (Amazon-style Order Card Header) */}
      <div className="bg-slate-50/90 border-b border-border px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-6 text-content-secondary">
          <div>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Order Placed
            </span>
            <span className="font-bold text-content">
              {new Date(order.createdAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
          </div>

          <div>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Total
            </span>
            <span className="font-extrabold text-primary-dark">
              ${order.totalAmount.toFixed(2)}
            </span>
          </div>

          <div className="hidden sm:block">
            <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Ship To
            </span>
            <span className="font-semibold text-content flex items-center gap-1">
              <MapPin className="w-3 h-3 text-primary-accent" />
              {order.deliveryAddress.city}, {order.deliveryAddress.state}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="text-right">
            <span className="block text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Order #
            </span>
            <span className="font-mono font-bold text-content text-xs">
              {order.orderNumber}
            </span>
          </div>
          <button
            onClick={handleCopyOrderNumber}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-content transition-colors"
            title="Copy order number"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Card Body */}
      <div className="p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-3">
              <OrderStatusBadge status={order.status} size="md" />
              {order.status === 'DELIVERED' && (
                <span className="text-xs font-bold text-primary flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> Package delivered safely
                </span>
              )}
            </div>
            <p className="text-xs text-content-secondary mt-1.5">
              Contains {order.items.reduce((acc, it) => acc + it.quantity, 0)} items ({order.items.length} unique products)
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <Link
              to={`/track/${order.orderNumber}`}
              className="px-3 py-1.5 rounded-xl bg-primary-subtle text-primary hover:bg-primary hover:text-white text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Track Delivery</span>
            </Link>
            <button
              onClick={() => setShowTimeline(!showTimeline)}
              className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-content hover:bg-slate-50 transition-colors"
            >
              {showTimeline ? 'Hide Tracking' : 'Quick Status'}
            </button>
            <button
              onClick={() => onViewDetails(order)}
              className="px-4 py-1.5 rounded-xl bg-primary text-white hover:bg-primary-light text-xs font-bold transition-all shadow-xs flex items-center gap-1"
            >
              <span>View Details</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            {isCancellable && (
              <button
                onClick={() => onCancelRequest(order)}
                className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold transition-colors flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Cancel</span>
              </button>
            )}
          </div>
        </div>

        {/* Expandable Tracking Timeline */}
        {showTimeline && (
          <div className="mt-4 pt-3 pb-2 border-b border-slate-100">
            <OrderTimeline
              status={order.status}
              createdAt={order.createdAt}
              updatedAt={order.updatedAt}
              cancellationReason={order.cancellationReason}
              cancelledAt={order.cancelledAt}
            />
          </div>
        )}

        {/* Items Summary Preview */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          {order.items.slice(0, 3).map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50/60 border border-slate-200/60"
            >
              <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center text-sm border border-slate-200 shrink-0">
                <Package className="w-5 h-5 text-primary/70" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-content truncate">{item.productName}</p>
                <p className="text-[11px] text-content-secondary">
                  Qty: <span className="font-semibold text-content">{item.quantity}</span> • ${item.unitPrice.toFixed(2)} each
                </p>
              </div>
              <span className="text-xs font-black text-content shrink-0">
                ${item.subtotal.toFixed(2)}
              </span>
            </div>
          ))}
          {order.items.length > 3 && (
            <div
              onClick={() => onViewDetails(order)}
              className="flex items-center justify-center p-2.5 rounded-xl bg-slate-100 border border-dashed border-slate-300 text-xs font-bold text-content-secondary hover:text-primary cursor-pointer transition-colors"
            >
              +{order.items.length - 3} more items in this order
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
