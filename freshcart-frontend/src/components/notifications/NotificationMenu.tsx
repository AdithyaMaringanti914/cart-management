import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Bell, 
  CheckCheck, 
  Trash2, 
  Truck, 
  Package, 
  CheckCircle2, 
  AlertCircle, 
  ShoppingBag, 
  Info,
  ChevronRight
} from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import type { NotificationItem } from '../../types';

interface NotificationMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationMenu: React.FC<NotificationMenuProps> = ({ isOpen, onClose }) => {
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll } = useNotifications();
  const navigate = useNavigate();

  const getIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'ORDER_PLACED':
        return <ShoppingBag className="w-4 h-4 text-emerald-600" />;
      case 'ORDER_PROCESSING':
        return <Package className="w-4 h-4 text-blue-600" />;
      case 'ORDER_DISPATCHED':
        return <Truck className="w-4 h-4 text-orange-600" />;
      case 'ORDER_DELIVERED':
        return <CheckCircle2 className="w-4 h-4 text-primary" />;
      case 'ORDER_CANCELLED':
        return <AlertCircle className="w-4 h-4 text-rose-600" />;
      default:
        return <Info className="w-4 h-4 text-slate-500" />;
    }
  };

  const formatTimeAgo = (isoString: string) => {
    const diffMs = Date.now() - new Date(isoString).getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  const handleItemClick = (notif: NotificationItem) => {
    markAsRead(notif.id);
    onClose();
    if (notif.link) {
      navigate(notif.link);
    } else if (notif.orderNumber) {
      navigate(`/track/${notif.orderNumber}`);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop on mobile */}
          <div
            className="fixed inset-0 z-40 bg-black/20 lg:hidden"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-dropdown border border-border overflow-hidden z-50 flex flex-col max-h-[80vh]"
          >
            {/* Header */}
            <div className="p-3.5 border-b border-border bg-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-primary" />
                <h4 className="text-xs font-black text-content uppercase tracking-wider">
                  Notifications
                </h4>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-primary text-white text-[10px] font-bold">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="p-1 rounded-lg text-content-secondary hover:text-primary hover:bg-slate-200 transition-colors text-[11px] font-semibold flex items-center gap-1"
                    title="Mark all as read"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Mark read</span>
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    onClick={clearAll}
                    className="p-1 rounded-lg text-content-secondary hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Clear all notifications"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Notifications List */}
            <div className="overflow-y-auto divide-y divide-border/60">
              {notifications.length > 0 ? (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => handleItemClick(notif)}
                    className={`p-3.5 flex items-start gap-3 hover:bg-slate-50 cursor-pointer transition-colors relative group ${
                      !notif.read ? 'bg-primary-subtle/20' : 'bg-white'
                    }`}
                  >
                    {/* Unread blue indicator dot */}
                    {!notif.read && (
                      <span className="absolute left-1.5 top-5 w-1.5 h-1.5 rounded-full bg-primary" />
                    )}

                    <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 border border-slate-200">
                      {getIcon(notif.type)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-bold text-content truncate">
                          {notif.title}
                        </p>
                        <span className="text-[10px] text-content-secondary whitespace-nowrap shrink-0">
                          {formatTimeAgo(notif.timestamp)}
                        </span>
                      </div>
                      <p className="text-[11px] text-content-secondary line-clamp-2 mt-0.5 leading-snug">
                        {notif.message}
                      </p>
                      {notif.orderNumber && (
                        <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-primary">
                          <span>Track #{notif.orderNumber}</span>
                          <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-content-secondary">
                  <Bell className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-xs font-bold text-content">No notifications yet</p>
                  <p className="text-[11px] text-content-secondary mt-1">
                    Updates on your orders and delivery tracking will appear here.
                  </p>
                </div>
              )}
            </div>

            {/* Footer Notice */}
            <div className="p-2 border-t border-border bg-slate-50 text-center">
              <span className="text-[10px] text-slate-400 block">
                Client Event-Driven Notifications: Generated from real-time order status events.
              </span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
