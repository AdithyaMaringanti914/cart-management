import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  RefreshCw, 
  Truck, 
  MapPin, 
  Phone, 
  Receipt, 
  Package, 
  Calendar, 
  Clock, 
  Copy, 
  Check, 
  AlertCircle
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useNotifications } from '../context/NotificationContext';
import { orderService } from '../services/orderService';
import type { OrderResponse } from '../types';
import { OrderStatusBadge } from '../components/orders/OrderStatusBadge';
import { TrackingTimeline } from '../components/tracking/TrackingTimeline';

export const TrackingPage: React.FC = () => {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const { showToast } = useToast();
  const { addNotification } = useNotifications();

  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [copied, setCopied] = useState(false);
  const [pollError, setPollError] = useState<string | null>(null);

  // Ref to track previous status to trigger notifications
  const prevStatusRef = useRef<string | null>(null);
  const isFetchingRef = useRef(false);

  // Terminal states where polling should permanently stop
  const isTerminalState = useCallback((status?: string) => {
    return status === 'DELIVERED' || status === 'CANCELLED' || status === 'FAILED';
  }, []);

  const fetchOrderData = useCallback(async (isBackground: boolean = false) => {
    if (!orderNumber || isFetchingRef.current) return;

    try {
      isFetchingRef.current = true;
      if (!isBackground) {
        setLoading(true);
      } else {
        setIsRefreshing(true);
      }

      const freshOrder = await orderService.getOrderByNumber(orderNumber);

      // Check if status changed during background poll to send an in-app notification
      if (
        prevStatusRef.current &&
        prevStatusRef.current !== freshOrder.status
      ) {
        let notifType: 'ORDER_PROCESSING' | 'ORDER_DISPATCHED' | 'ORDER_DELIVERED' | 'ORDER_CANCELLED' = 'ORDER_PROCESSING';
        if (freshOrder.status === 'OUT_FOR_DELIVERY') notifType = 'ORDER_DISPATCHED';
        else if (freshOrder.status === 'DELIVERED') notifType = 'ORDER_DELIVERED';
        else if (freshOrder.status === 'CANCELLED') notifType = 'ORDER_CANCELLED';

        addNotification({
          title: `Order Status: ${freshOrder.status.replace(/_/g, ' ')}`,
          message: `Order #${freshOrder.orderNumber} has advanced to ${freshOrder.status}.`,
          type: notifType,
          orderNumber: freshOrder.orderNumber,
          link: `/track/${freshOrder.orderNumber}`,
        });

        showToast(`Order status updated to ${freshOrder.status.replace(/_/g, ' ')}`, 'info');
      }

      prevStatusRef.current = freshOrder.status;
      setOrder(freshOrder);
      setLastUpdated(new Date());
      setPollError(null);
    } catch (err: unknown) {
      const msg = (err as Error)?.message || 'Failed to retrieve order tracking information.';
      if (!order) {
        setPollError(msg);
      } else {
        // Preserve last good order state on temporary background error
        setPollError('Live update temporarily unavailable. Retrying soon...');
      }
    } finally {
      isFetchingRef.current = false;
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [orderNumber, order, addNotification, showToast]);

  // Initial load
  useEffect(() => {
    fetchOrderData(false);
  }, [orderNumber]);

  // Automatic Polling Engine (every 12 seconds)
  useEffect(() => {
    if (!order || isTerminalState(order.status)) {
      return;
    }

    const intervalId = setInterval(() => {
      fetchOrderData(true);
    }, 12000);

    return () => clearInterval(intervalId);
  }, [order?.status, fetchOrderData, isTerminalState]);

  const handleManualRefresh = () => {
    fetchOrderData(true);
  };

  const copyOrderNumber = () => {
    if (order?.orderNumber) {
      navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Calculate estimated delivery window
  const getDeliveryWindow = (createdAt: string, status: string) => {
    if (status === 'DELIVERED') {
      return 'Completed & Delivered';
    }
    if (status === 'CANCELLED' || status === 'FAILED') {
      return 'Fulfillment Terminated';
    }

    const orderTime = new Date(createdAt);
    const startEstimate = new Date(orderTime.getTime() + 45 * 60 * 1000);
    const endEstimate = new Date(orderTime.getTime() + 65 * 60 * 1000);

    const formatTime = (d: Date) =>
      d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

    return `Today between ${formatTime(startEstimate)} – ${formatTime(endEstimate)} (Express 60 min)`;
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl p-8 border border-border shadow-xs animate-pulse space-y-6">
          <div className="h-6 bg-slate-100 rounded-lg w-1/3" />
          <div className="h-16 bg-slate-50 rounded-2xl" />
          <div className="h-32 bg-slate-100 rounded-2xl" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="h-28 bg-slate-50 rounded-2xl" />
            <div className="h-28 bg-slate-50 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black text-content">Order Not Found</h2>
        <p className="text-xs text-content-secondary mt-2 max-w-sm mx-auto">
          {pollError || `We couldn't locate order #${orderNumber} in your FreshCart account.`}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/orders"
            className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-light transition-all shadow-md"
          >
            Go to Your Orders
          </Link>
          <button
            onClick={() => fetchOrderData(false)}
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-content hover:bg-slate-100 transition-colors"
          >
            Retry Search
          </button>
        </div>
      </div>
    );
  }

  const pollingActive = !isTerminalState(order.status);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* 1. Breadcrumbs & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-content-secondary">
          <Link to="/orders" className="hover:text-primary transition-colors flex items-center gap-1 font-semibold">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Orders
          </Link>
          <span>/</span>
          <span className="font-bold text-content">Live Delivery Tracking</span>
        </div>

        {/* Polling & Refresh Toolbar */}
        <div className="flex items-center gap-3">
          {pollingActive ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span>Live status auto-refreshing</span>
            </div>
          ) : (
            <div className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-[11px] font-semibold">
              Final status achieved
            </div>
          )}

          <button
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-content transition-colors shadow-2xs disabled:opacity-50"
            title="Refresh order status"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-primary' : ''}`} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {pollError && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center justify-between">
          <span>{pollError}</span>
          <button
            onClick={() => setPollError(null)}
            className="text-amber-900 font-bold hover:underline ml-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 2. Primary Tracking Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-card space-y-6">
        {/* Order Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-border">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-content tracking-tight">
                Order Tracking
              </h1>
              <OrderStatusBadge status={order.status} size="md" />
            </div>
            <div className="flex items-center gap-2 mt-1.5 text-xs text-content-secondary">
              <span className="font-mono font-bold text-content">{order.orderNumber}</span>
              <button
                onClick={copyOrderNumber}
                className="p-1 hover:text-primary transition-colors text-slate-400"
                title="Copy order number"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {new Date(order.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
            </div>
          </div>

          {/* Delivery ETA Pill */}
          <div className="p-3.5 rounded-2xl bg-primary-subtle/40 border border-primary/20 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-primary-accent flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-primary uppercase tracking-wider block">
                Estimated Delivery Window
              </span>
              <span className="text-xs font-black text-primary-dark block leading-tight">
                {getDeliveryWindow(order.createdAt, order.status)}
              </span>
            </div>
          </div>
        </div>

        {/* 3. Milestone Timeline Component */}
        <TrackingTimeline
          status={order.status}
          createdAt={order.createdAt}
          updatedAt={order.updatedAt}
          cancellationReason={order.cancellationReason}
          cancelledAt={order.cancelledAt}
        />

        {/* Footer notice with timestamp */}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-content-secondary">
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            {lastUpdated ? (
              <span>Last checked at {lastUpdated.toLocaleTimeString()}</span>
            ) : (
              <span>Last updated at {new Date(order.updatedAt).toLocaleTimeString()}</span>
            )}
          </span>
          <span className="font-mono text-slate-400 text-[10px]">
            Reservation ID: {order.reservationId || 'N/A'}
          </span>
        </div>
      </div>

      {/* 4. Delivery Address & Summary Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Shipping Destination */}
        <div className="bg-white rounded-3xl p-6 border border-border shadow-xs space-y-3">
          <h3 className="text-xs font-bold text-content-secondary uppercase tracking-wider flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-primary-accent" />
            Delivery Destination
          </h3>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
            <p className="font-extrabold text-content text-sm">{order.deliveryAddress.line1}</p>
            <p className="text-content-secondary">
              {order.deliveryAddress.city}, {order.deliveryAddress.state} {order.deliveryAddress.postalCode}
            </p>
            <p className="text-content-secondary flex items-center gap-1 pt-2 font-medium">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              {order.deliveryAddress.phone}
            </p>
          </div>
          <p className="text-[11px] text-content-secondary leading-snug">
            Courier leaves items at your doorstep if unattended. Direct driver messaging is active during out-for-delivery stage.
          </p>
        </div>

        {/* Financial Summary */}
        <div className="bg-white rounded-3xl p-6 border border-border shadow-xs space-y-3">
          <h3 className="text-xs font-bold text-content-secondary uppercase tracking-wider flex items-center gap-1.5">
            <Receipt className="w-4 h-4 text-primary" />
            Payment & Price Summary
          </h3>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
            <div className="flex justify-between text-content-secondary">
              <span>Subtotal ({order.items.reduce((s, it) => s + it.quantity, 0)} items)</span>
              <span>${order.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-content-secondary">
              <span>Estimated Tax (8%)</span>
              <span>${order.taxAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-content-secondary">
              <span>Express Delivery Fee</span>
              <span>{order.deliveryFee === 0 ? <span className="text-primary font-bold">FREE</span> : `$${order.deliveryFee.toFixed(2)}`}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600 font-bold">
                <span>Discount</span>
                <span>-${order.discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-black text-content">
              <span>Total Paid</span>
              <span className="text-primary font-black text-base">${order.totalAmount.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Items in this Delivery */}
      <div className="bg-white rounded-3xl p-6 border border-border shadow-xs space-y-4">
        <h3 className="text-sm font-black text-content flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Package className="w-4 h-4 text-primary" />
            Items in this Delivery ({order.items.length})
          </span>
          <span className="text-xs text-content-secondary font-medium">
            Total quantity: {order.items.reduce((s, it) => s + it.quantity, 0)} units
          </span>
        </h3>

        <div className="divide-y divide-border border border-border rounded-2xl overflow-hidden bg-white">
          {order.items.map((item) => (
            <div key={item.id} className="p-4 flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center font-bold text-base text-primary border border-slate-200 shrink-0">
                  🛒
                </div>
                <div>
                  <h4 className="font-bold text-content text-sm">{item.productName}</h4>
                  <p className="text-content-secondary text-[11px] mt-0.5">
                    SKU: <span className="font-mono">{item.sku}</span> • Qty: <span className="font-bold text-content">{item.quantity}</span> × ${item.unitPrice.toFixed(2)}
                  </p>
                </div>
              </div>
              <span className="font-black text-content text-sm">
                ${item.subtotal.toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
