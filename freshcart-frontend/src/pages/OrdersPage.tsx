import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ShoppingBag, 
  Search, 
  ArrowLeft, 
  PackageOpen, 
  ChevronLeft, 
  ChevronRight,
  ShieldAlert
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { orderService } from '../services/orderService';
import type { OrderResponse } from '../types';
import { OrderCard } from '../components/orders/OrderCard';
import { OrderDetailsModal } from '../components/orders/OrderDetailsModal';
import { CancelOrderModal } from '../components/orders/CancelOrderModal';

type FilterTab = 'ALL' | 'ACTIVE' | 'DELIVERED' | 'CANCELLED';

export const OrdersPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  // Modals state
  const [selectedOrder, setSelectedOrder] = useState<OrderResponse | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [orderToCancel, setOrderToCancel] = useState<OrderResponse | null>(null);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);

  const fetchOrders = useCallback(async (page: number = 0) => {
    try {
      setLoading(true);
      const data = await orderService.getUserOrders(page, 10);
      setOrders(data.content || []);
      setTotalPages(data.totalPages || 1);
      setTotalElements(data.totalElements || 0);
      setCurrentPage(data.pageNumber || 0);
    } catch (err: unknown) {
      const errorMsg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to load order history.';
      showToast(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchOrders(currentPage);
  }, [isAuthenticated, fetchOrders, currentPage]);

  const handleOpenCancelModal = (order: OrderResponse) => {
    setOrderToCancel(order);
    setIsCancelModalOpen(true);
  };

  const handleConfirmCancel = async (reason: string) => {
    if (!orderToCancel) return;
    try {
      const updatedOrder = await orderService.cancelOrder(orderToCancel.id, reason);
      showToast(`Order ${updatedOrder.orderNumber} successfully cancelled`, 'success');
      
      // Update local state
      setOrders((prev) =>
        prev.map((ord) => (ord.id === updatedOrder.id ? updatedOrder : ord))
      );
      if (selectedOrder && selectedOrder.id === updatedOrder.id) {
        setSelectedOrder(updatedOrder);
      }
    } catch (err: unknown) {
      const errorMsg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to cancel order.';
      showToast(errorMsg, 'error');
      throw err;
    }
  };

  const handleViewDetails = (order: OrderResponse) => {
    setSelectedOrder(order);
    setIsDetailsOpen(true);
  };

  // Filter orders by tab and search query
  const filteredOrders = orders.filter((order) => {
    // 1. Tab filter
    if (activeTab === 'ACTIVE') {
      const activeStatuses = ['PENDING', 'CONFIRMED', 'PROCESSING', 'READY_FOR_DELIVERY', 'OUT_FOR_DELIVERY'];
      if (!activeStatuses.includes(order.status)) return false;
    } else if (activeTab === 'DELIVERED') {
      if (order.status !== 'DELIVERED') return false;
    } else if (activeTab === 'CANCELLED') {
      if (order.status !== 'CANCELLED' && order.status !== 'FAILED') return false;
    }

    // 2. Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchNumber = order.orderNumber.toLowerCase().includes(q);
      const matchProduct = order.items.some((it) => it.productName.toLowerCase().includes(q));
      if (!matchNumber && !matchProduct) return false;
    }

    return true;
  });

  if (!isAuthenticated) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black text-content">Sign in to view your orders</h2>
        <p className="text-sm text-content-secondary mt-2 max-w-md mx-auto">
          Please log into your FreshCart account to view your past orders, real-time tracking, and invoices.
        </p>
        <button
          onClick={() => navigate('/login?redirect=/orders')}
          className="mt-6 px-6 py-3 rounded-xl bg-primary text-white font-bold text-sm hover:bg-primary-light transition-all shadow-md"
        >
          Sign In Now
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center gap-2 text-xs text-content-secondary mb-6">
        <Link to="/" className="hover:text-primary transition-colors flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to FreshCart Store
        </Link>
        <span>/</span>
        <span className="font-bold text-content">Your Orders</span>
      </div>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-content flex items-center gap-2.5">
            Your Orders
            <span className="text-sm font-semibold text-content-secondary bg-slate-100 px-3 py-1 rounded-full">
              {totalElements} total
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-content-secondary mt-1">
            Track fulfillment, download receipts, review items or cancel open deliveries
          </p>
        </div>

        {/* Quick Search */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by order # or product..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 bg-white"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-3 mb-6 overflow-x-auto text-xs font-semibold">
        <button
          onClick={() => setActiveTab('ALL')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'ALL'
              ? 'bg-primary text-white shadow-xs'
              : 'text-content-secondary hover:bg-slate-100 hover:text-content'
          }`}
        >
          All Orders
        </button>
        <button
          onClick={() => setActiveTab('ACTIVE')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'ACTIVE'
              ? 'bg-primary text-white shadow-xs'
              : 'text-content-secondary hover:bg-slate-100 hover:text-content'
          }`}
        >
          In Progress
        </button>
        <button
          onClick={() => setActiveTab('DELIVERED')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'DELIVERED'
              ? 'bg-primary text-white shadow-xs'
              : 'text-content-secondary hover:bg-slate-100 hover:text-content'
          }`}
        >
          Delivered
        </button>
        <button
          onClick={() => setActiveTab('CANCELLED')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'CANCELLED'
              ? 'bg-primary text-white shadow-xs'
              : 'text-content-secondary hover:bg-slate-100 hover:text-content'
          }`}
        >
          Cancelled
        </button>
      </div>

      {/* Orders List / Loading Skeletons / Empty States */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-border p-6 animate-pulse space-y-4">
              <div className="h-6 bg-slate-100 rounded-lg w-1/3" />
              <div className="h-14 bg-slate-50 rounded-xl" />
              <div className="h-10 bg-slate-100 rounded-lg w-1/4" />
            </div>
          ))}
        </div>
      ) : filteredOrders.length > 0 ? (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onViewDetails={handleViewDetails}
              onCancelRequest={handleOpenCancelModal}
            />
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-6 border-t border-border">
              <span className="text-xs text-content-secondary">
                Page {currentPage + 1} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={currentPage === 0}
                  onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                  className="px-3 py-1.5 rounded-xl border border-border text-xs font-bold text-content hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Previous
                </button>
                <button
                  disabled={currentPage + 1 >= totalPages}
                  onClick={() => setCurrentPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded-xl border border-border text-xs font-bold text-content hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent flex items-center gap-1"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-border p-12 text-center max-w-lg mx-auto shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-primary-subtle text-primary flex items-center justify-center mx-auto mb-4">
            <PackageOpen className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-black text-content">No orders found</h3>
          <p className="text-xs text-content-secondary mt-1.5 max-w-xs mx-auto">
            {searchQuery
              ? `No orders matching "${searchQuery}". Try clearing your search.`
              : activeTab !== 'ALL'
              ? `You don't have any orders under "${activeTab.toLowerCase()}".`
              : "Looks like you haven't placed any orders with FreshCart yet!"}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            {searchQuery ? (
              <button
                onClick={() => setSearchQuery('')}
                className="px-5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-content hover:bg-slate-50"
              >
                Clear Search
              </button>
            ) : (
              <Link
                to="/"
                className="px-6 py-2.5 rounded-xl bg-primary text-white hover:bg-primary-light text-xs font-bold transition-all shadow-md inline-flex items-center gap-2"
              >
                <ShoppingBag className="w-4 h-4 text-primary-accent" />
                Start Shopping Now
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Order Details Modal */}
      <OrderDetailsModal
        order={selectedOrder}
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        onCancelRequest={(order) => {
          setIsDetailsOpen(false);
          handleOpenCancelModal(order);
        }}
      />

      {/* Order Cancellation Modal */}
      {orderToCancel && (
        <CancelOrderModal
          isOpen={isCancelModalOpen}
          orderNumber={orderToCancel.orderNumber}
          orderId={orderToCancel.id}
          onClose={() => {
            setIsCancelModalOpen(false);
            setOrderToCancel(null);
          }}
          onConfirm={handleConfirmCancel}
        />
      )}
    </div>
  );
};
