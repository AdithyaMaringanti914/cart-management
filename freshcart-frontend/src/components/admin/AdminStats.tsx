import React from 'react';
import { 
  ShoppingBag, 
  DollarSign, 
  Truck, 
  CheckCircle2, 
  TrendingUp,
  Package
} from 'lucide-react';
import type { OrderResponse } from '../../types';

interface AdminStatsProps {
  orders: OrderResponse[];
}

export const AdminStats: React.FC<AdminStatsProps> = ({ orders }) => {
  // Aggregate KPIs
  const totalOrders = orders.length;
  const totalRevenue = orders
    .filter((o) => o.status !== 'CANCELLED' && o.status !== 'FAILED')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const activeOrders = orders.filter((o) =>
    ['PENDING', 'CONFIRMED', 'PROCESSING', 'READY_FOR_DELIVERY', 'OUT_FOR_DELIVERY'].includes(o.status)
  ).length;

  const deliveredOrders = orders.filter((o) => o.status === 'DELIVERED').length;
  const cancelledOrders = orders.filter((o) => o.status === 'CANCELLED' || o.status === 'FAILED').length;

  // Status breakdown percentages
  const statuses = [
    { key: 'CONFIRMED', label: 'Confirmed', count: orders.filter((o) => o.status === 'CONFIRMED').length, color: 'bg-emerald-500' },
    { key: 'PROCESSING', label: 'Processing', count: orders.filter((o) => o.status === 'PROCESSING').length, color: 'bg-blue-500' },
    { key: 'READY_FOR_DELIVERY', label: 'Staged', count: orders.filter((o) => o.status === 'READY_FOR_DELIVERY').length, color: 'bg-purple-500' },
    { key: 'OUT_FOR_DELIVERY', label: 'In Transit', count: orders.filter((o) => o.status === 'OUT_FOR_DELIVERY').length, color: 'bg-orange-500' },
    { key: 'DELIVERED', label: 'Delivered', count: deliveredOrders, color: 'bg-primary' },
    { key: 'CANCELLED', label: 'Cancelled', count: cancelledOrders, color: 'bg-rose-500' },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-border shadow-xs hover:shadow-card transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-content-secondary uppercase tracking-wider">
              Gross Revenue
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-content">
              ${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className="text-xs font-bold text-emerald-600 flex items-center gap-0.5">
              <TrendingUp className="w-3.5 h-3.5" /> Settled
            </span>
          </div>
          <span className="text-[11px] text-content-secondary mt-1 block">
            Excludes cancelled/failed orders
          </span>
        </div>

        {/* Total Orders */}
        <div className="bg-white p-5 rounded-2xl border border-border shadow-xs hover:shadow-card transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-content-secondary uppercase tracking-wider">
              Total Orders
            </span>
            <div className="p-2.5 rounded-xl bg-primary-subtle text-primary">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-content">{totalOrders}</span>
            <span className="text-xs font-bold text-content-secondary">all time</span>
          </div>
          <span className="text-[11px] text-content-secondary mt-1 block">
            Across all active customers
          </span>
        </div>

        {/* Active Fulfillment */}
        <div className="bg-white p-5 rounded-2xl border border-border shadow-xs hover:shadow-card transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-content-secondary uppercase tracking-wider">
              Active Fulfillment
            </span>
            <div className="p-2.5 rounded-xl bg-orange-50 text-orange-600">
              <Truck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-orange-600">{activeOrders}</span>
            <span className="text-xs font-bold text-orange-600">in pipeline</span>
          </div>
          <span className="text-[11px] text-content-secondary mt-1 block">
            Requires packing / delivery action
          </span>
        </div>

        {/* Delivered vs Cancelled */}
        <div className="bg-white p-5 rounded-2xl border border-border shadow-xs hover:shadow-card transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-content-secondary uppercase tracking-wider">
              Delivered vs Cancelled
            </span>
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-primary">{deliveredOrders}</span>
              <span className="text-xs font-bold text-primary">Delivered</span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-rose-600">{cancelledOrders}</span>
              <span className="text-xs font-bold text-rose-600">Cancelled</span>
            </div>
          </div>
          <span className="text-[11px] text-content-secondary mt-1 block">
            {totalOrders > 0
              ? `${((deliveredOrders / totalOrders) * 100).toFixed(0)}% completion rate`
              : 'No orders yet'}
          </span>
        </div>
      </div>

      {/* 2. Visual Status Distribution Bar */}
      <div className="bg-white p-5 rounded-2xl border border-border shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-bold text-content uppercase tracking-wider flex items-center gap-2">
            <Package className="w-4 h-4 text-primary" />
            Fulfillment Pipeline Distribution
          </h4>
          <span className="text-xs text-content-secondary font-medium">
            {totalOrders} total orders monitored
          </span>
        </div>

        {/* Multi-segment Progress Bar */}
        <div className="w-full h-3 rounded-full bg-slate-100 flex overflow-hidden">
          {totalOrders > 0 ? (
            statuses.map((st) => {
              if (st.count === 0) return null;
              const pct = (st.count / totalOrders) * 100;
              return (
                <div
                  key={st.key}
                  style={{ width: `${pct}%` }}
                  className={`${st.color} h-full transition-all duration-500`}
                  title={`${st.label}: ${st.count} (${pct.toFixed(1)}%)`}
                />
              );
            })
          ) : (
            <div className="w-full h-full bg-slate-200" />
          )}
        </div>

        {/* Legend */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-4 text-xs">
          {statuses.map((st) => (
            <div key={st.key} className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${st.color} shrink-0`} />
              <span className="text-content-secondary truncate">{st.label}:</span>
              <span className="font-bold text-content">{st.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
