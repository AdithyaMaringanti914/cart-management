import React, { useState } from 'react';
import { 
  Search, 
  ChevronLeft, 
  ChevronRight, 
  Eye, 
  ArrowUpDown,
  Filter,
  CheckCircle2
} from 'lucide-react';
import type { OrderResponse } from '../../types';
import { OrderStatusBadge } from '../orders/OrderStatusBadge';

interface AdminOrdersTableProps {
  orders: OrderResponse[];
  loading: boolean;
  selectedStatus: string;
  onStatusChange: (status: string) => void;
  onManageOrder: (order: OrderResponse) => void;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export const AdminOrdersTable: React.FC<AdminOrdersTableProps> = ({
  orders,
  loading,
  selectedStatus,
  onStatusChange,
  onManageOrder,
  page,
  totalPages,
  onPageChange,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const filterOptions = [
    { value: 'ALL', label: 'All Statuses' },
    { value: 'CONFIRMED', label: 'Confirmed' },
    { value: 'PROCESSING', label: 'Processing' },
    { value: 'READY_FOR_DELIVERY', label: 'Ready for Dispatch' },
    { value: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
    { value: 'DELIVERED', label: 'Delivered' },
    { value: 'CANCELLED', label: 'Cancelled' },
  ];

  // Client search filtering
  const filteredOrders = orders
    .filter((order) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      const matchNum = order.orderNumber.toLowerCase().includes(q);
      const matchUserId = String(order.userId).includes(q);
      const matchCity = order.deliveryAddress.city.toLowerCase().includes(q);
      const matchProduct = order.items.some((it) => it.productName.toLowerCase().includes(q));
      return matchNum || matchUserId || matchCity || matchProduct;
    })
    .sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    });

  return (
    <div className="bg-white rounded-3xl border border-border shadow-xs overflow-hidden">
      {/* Table Control Header */}
      <div className="p-5 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
        <div className="flex flex-wrap items-center gap-3">
          {/* Status Filter */}
          <div className="relative">
            <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <select
              value={selectedStatus}
              onChange={(e) => onStatusChange(e.target.value)}
              className="pl-9 pr-8 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-white text-content focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 appearance-none cursor-pointer"
            >
              {filterOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order #, user ID, city..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-content focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        {/* Date Sort Toggle */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-content-secondary hover:text-content rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>Date: {sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}</span>
          </button>
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-100/70 border-b border-border text-[11px] font-black text-content-secondary uppercase tracking-wider">
              <th className="py-3.5 px-5">Order #</th>
              <th className="py-3.5 px-4">Date & Time</th>
              <th className="py-3.5 px-4">Customer</th>
              <th className="py-3.5 px-4">Destination</th>
              <th className="py-3.5 px-4">Items</th>
              <th className="py-3.5 px-4">Total</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {loading ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-content-secondary">
                  <div className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span>Loading FreshCart orders...</span>
                  </div>
                </td>
              </tr>
            ) : filteredOrders.length > 0 ? (
              filteredOrders.map((order) => {
                const totalItemsCount = order.items.reduce((s, it) => s + it.quantity, 0);

                return (
                  <tr
                    key={order.id}
                    className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                    onClick={() => onManageOrder(order)}
                  >
                    <td className="py-4 px-5 font-mono font-bold text-content whitespace-nowrap">
                      {order.orderNumber}
                    </td>
                    <td className="py-4 px-4 text-content-secondary whitespace-nowrap">
                      {new Date(order.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-4 px-4 font-semibold text-content whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-[11px] font-mono">
                        User #{order.userId}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-content-secondary max-w-[160px] truncate">
                      {order.deliveryAddress.city}, {order.deliveryAddress.state}
                    </td>
                    <td className="py-4 px-4 text-content-secondary whitespace-nowrap">
                      <span className="font-bold text-content">{totalItemsCount} items</span> ({order.items.length} skus)
                    </td>
                    <td className="py-4 px-4 font-black text-primary-dark whitespace-nowrap">
                      ${order.totalAmount.toFixed(2)}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <OrderStatusBadge status={order.status} size="sm" />
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onManageOrder(order);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-[11px] font-bold transition-all shadow-xs inline-flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Manage</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={8} className="py-12 text-center text-content-secondary">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <CheckCircle2 className="w-8 h-8 text-slate-300" />
                    <p className="text-sm font-bold text-content">No matching orders found</p>
                    <p className="text-xs text-content-secondary">
                      {searchQuery
                        ? `No orders matching "${searchQuery}".`
                        : `No orders in status "${selectedStatus}".`}
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="p-4 border-t border-border flex items-center justify-between text-xs bg-slate-50/50">
          <span className="text-content-secondary">
            Page {page + 1} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page === 0}
              onClick={() => onPageChange(Math.max(0, page - 1))}
              className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white font-bold text-content hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              disabled={page + 1 >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white font-bold text-content hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white flex items-center gap-1"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
