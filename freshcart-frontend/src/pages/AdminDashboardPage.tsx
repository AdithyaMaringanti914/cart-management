import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ShieldAlert, 
  ArrowLeft, 
  RefreshCw, 
  Layers, 
  Lock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { orderService } from '../services/orderService';
import type { OrderResponse } from '../types';
import { AdminStats } from '../components/admin/AdminStats';
import { AdminOrdersTable } from '../components/admin/AdminOrdersTable';
import { AdminOrderModal } from '../components/admin/AdminOrderModal';

export const AdminDashboardPage: React.FC = () => {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Selected order for management modal
  const [activeOrder, setActiveOrder] = useState<OrderResponse | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchOrders = useCallback(async (status: string, page: number) => {
    try {
      setLoading(true);
      const data = await orderService.getAllOrders({
        status,
        page,
        size: 50,
        sortBy: 'createdAt',
        sortDir: 'desc',
      });
      setOrders(data.content || []);
      setTotalPages(data.totalPages || 1);
      setCurrentPage(data.pageNumber || 0);
    } catch (err: unknown) {
      const errorMsg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to load admin orders.';
      showToast(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (!isAuthenticated || !isAdmin) return;
    fetchOrders(selectedStatus, currentPage);
  }, [isAuthenticated, isAdmin, fetchOrders, selectedStatus, currentPage]);

  const handleStatusFilterChange = (status: string) => {
    setSelectedStatus(status);
    setCurrentPage(0);
  };

  const handleManageOrder = (order: OrderResponse) => {
    setActiveOrder(order);
    setIsModalOpen(true);
  };

  const handleUpdateStatus = async (orderId: number, nextStatus: string, reason?: string) => {
    try {
      const updated = await orderService.updateOrderStatus(orderId, nextStatus, reason);
      showToast(`Order ${updated.orderNumber} advanced to ${nextStatus}`, 'success');
      
      // Update local state
      setOrders((prev) =>
        prev.map((ord) => (ord.id === updated.id ? updated : ord))
      );
      setActiveOrder(updated);
    } catch (err: unknown) {
      const errorMsg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to update order status.';
      showToast(errorMsg, 'error');
      throw err;
    }
  };

  const handleCancelOrder = async (orderId: number, reason: string) => {
    try {
      const updated = await orderService.cancelOrder(orderId, reason);
      showToast(`Order ${updated.orderNumber} successfully cancelled`, 'success');

      // Update local state
      setOrders((prev) =>
        prev.map((ord) => (ord.id === updated.id ? updated : ord))
      );
      setActiveOrder(updated);
    } catch (err: unknown) {
      const errorMsg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to cancel order.';
      showToast(errorMsg, 'error');
      throw err;
    }
  };

  // RBAC Guards:
  // 1. Unauthenticated -> Prompt to sign in as Admin
  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-4">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black text-content">Admin Authentication Required</h2>
        <p className="text-xs text-content-secondary mt-2">
          This portal provides access to logistics fulfillment operations and requires FreshCart administrator credentials.
        </p>
        <button
          onClick={() => navigate('/login?redirect=/admin')}
          className="mt-6 px-6 py-2.5 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary-light transition-all shadow-md"
        >
          Sign In as Administrator
        </button>
      </div>
    );
  }

  // 2. Authenticated but not ADMIN role -> 403 Access Denied
  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black text-content">403 Access Denied</h2>
        <p className="text-xs text-content-secondary mt-2">
          Your account (<span className="font-bold text-content">{user?.email}</span>) has role{' '}
          <span className="font-mono font-bold text-rose-600">{user?.role}</span>. Administrator privileges are required to access this dashboard.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/"
            className="px-5 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition-colors"
          >
            Return to Store
          </Link>
          <Link
            to="/orders"
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-content font-bold text-xs hover:bg-slate-100 transition-colors"
          >
            View Your Customer Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-content-secondary mb-1">
            <Link to="/" className="hover:text-primary transition-colors flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Store
            </Link>
            <span>/</span>
            <span className="font-bold text-content">Admin Console</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-content flex items-center gap-3">
            <span className="p-2 rounded-xl bg-primary text-primary-accent shadow-sm">
              <Layers className="w-6 h-6" />
            </span>
            Logistics & Order Management
          </h1>
          <p className="text-xs sm:text-sm text-content-secondary mt-1">
            Real-time fulfillment supervision, status advancement, and inventory allocation
          </p>
        </div>

        {/* Action Toolbar */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchOrders(selectedStatus, currentPage)}
            disabled={loading}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-content flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-primary' : ''}`} />
            <span>Refresh Data</span>
          </button>
        </div>
      </div>

      {/* KPI Cards & Pipeline Distribution */}
      <AdminStats orders={orders} />

      {/* Orders Management Table */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-black text-content">All Platform Orders</h2>
          <span className="text-xs text-content-secondary font-medium">
            Showing {orders.length} orders
          </span>
        </div>
        <AdminOrdersTable
          orders={orders}
          loading={loading}
          selectedStatus={selectedStatus}
          onStatusChange={handleStatusFilterChange}
          onManageOrder={handleManageOrder}
          page={currentPage}
          totalPages={totalPages}
          onPageChange={(p) => setCurrentPage(p)}
        />
      </div>

      {/* Admin Order Management Modal */}
      <AdminOrderModal
        order={activeOrder}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onUpdateStatus={handleUpdateStatus}
        onCancelOrder={handleCancelOrder}
      />
    </div>
  );
};
