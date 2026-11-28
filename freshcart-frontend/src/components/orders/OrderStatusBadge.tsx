import React from 'react';
import { 
  Clock, 
  CheckCircle2, 
  Package, 
  PackageCheck, 
  Truck, 
  CheckCheck, 
  XCircle, 
  AlertTriangle 
} from 'lucide-react';
import type { OrderResponse } from '../../types';

interface OrderStatusBadgeProps {
  status: OrderResponse['status'];
  size?: 'sm' | 'md' | 'lg';
}

export const OrderStatusBadge: React.FC<OrderStatusBadgeProps> = ({ status, size = 'md' }) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'PENDING':
        return {
          icon: Clock,
          label: 'Pending',
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          dot: 'bg-amber-500',
        };
      case 'CONFIRMED':
        return {
          icon: CheckCircle2,
          label: 'Confirmed',
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          dot: 'bg-emerald-500',
        };
      case 'PROCESSING':
        return {
          icon: Package,
          label: 'Processing',
          bg: 'bg-blue-50 text-blue-700 border-blue-200',
          dot: 'bg-blue-500',
        };
      case 'READY_FOR_DELIVERY':
        return {
          icon: PackageCheck,
          label: 'Ready for Dispatch',
          bg: 'bg-purple-50 text-purple-700 border-purple-200',
          dot: 'bg-purple-500',
        };
      case 'OUT_FOR_DELIVERY':
        return {
          icon: Truck,
          label: 'Out for Delivery',
          bg: 'bg-orange-50 text-orange-700 border-orange-200',
          dot: 'bg-orange-500 animate-pulse',
        };
      case 'DELIVERED':
        return {
          icon: CheckCheck,
          label: 'Delivered',
          bg: 'bg-primary-subtle text-primary-dark border-primary/20',
          dot: 'bg-primary',
        };
      case 'CANCELLED':
        return {
          icon: XCircle,
          label: 'Cancelled',
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          dot: 'bg-rose-500',
        };
      case 'FAILED':
        return {
          icon: AlertTriangle,
          label: 'Failed',
          bg: 'bg-red-50 text-red-700 border-red-200',
          dot: 'bg-red-500',
        };
      default:
        return {
          icon: Clock,
          label: status,
          bg: 'bg-slate-100 text-slate-700 border-slate-200',
          dot: 'bg-slate-400',
        };
    }
  };

  const { icon: Icon, label, bg, dot } = getStatusConfig();

  const sizeClasses = {
    sm: 'text-[11px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3.5 py-1.5 gap-2',
  }[size];

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-3.5 h-3.5',
    lg: 'w-4 h-4',
  }[size];

  return (
    <span
      className={`inline-flex items-center font-bold rounded-full border shadow-xs transition-colors ${bg} ${sizeClasses}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      <Icon className={iconSizes} />
      <span>{label}</span>
    </span>
  );
};
