import React from 'react';
import { CheckCircle2, Clock, Package, Truck, CheckCheck, XCircle } from 'lucide-react';
import type { OrderResponse } from '../../types';

interface OrderTimelineProps {
  status: OrderResponse['status'];
  createdAt: string;
  updatedAt: string;
  cancellationReason?: string;
  cancelledAt?: string;
}

export const OrderTimeline: React.FC<OrderTimelineProps> = ({
  status,
  cancellationReason,
  cancelledAt,
}) => {
  const steps = [
    { key: 'CONFIRMED', label: 'Order Confirmed', description: 'Order placed & inventory secured', icon: CheckCircle2 },
    { key: 'PROCESSING', label: 'Processing', description: 'Fresh goods gathered & packed', icon: Package },
    { key: 'READY_FOR_DELIVERY', label: 'Ready for Dispatch', description: 'Staged at logistics hub', icon: Clock },
    { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', description: 'Driver is on the way', icon: Truck },
    { key: 'DELIVERED', label: 'Delivered', description: 'Safely arrived at destination', icon: CheckCheck },
  ];

  if (status === 'CANCELLED' || status === 'FAILED') {
    return (
      <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-rose-100 rounded-xl text-rose-600 shrink-0">
            <XCircle className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-bold text-rose-900">
              {status === 'CANCELLED' ? 'Order Cancelled' : 'Order Failed'}
            </h4>
            <p className="text-xs text-rose-700 mt-1">
              {cancellationReason || 'This order was cancelled and inventory was immediately released back to stock.'}
            </p>
            {cancelledAt && (
              <span className="text-[11px] text-rose-500 block mt-2 font-medium">
                Cancelled on: {new Date(cancelledAt).toLocaleString()}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Calculate current active step index
  const statusOrder = ['PENDING', 'CONFIRMED', 'PROCESSING', 'READY_FOR_DELIVERY', 'OUT_FOR_DELIVERY', 'DELIVERED'];
  const currentIndex = statusOrder.indexOf(status);

  return (
    <div className="w-full py-4">
      {/* Desktop / Tablet Horizontal Timeline */}
      <div className="relative hidden md:flex items-start justify-between">
        {/* Progress Background Line */}
        <div className="absolute top-5 left-8 right-8 h-1 bg-slate-200 -z-0" />
        
        {/* Active Progress Filled Line */}
        <div 
          className="absolute top-5 left-8 h-1 bg-primary-accent transition-all duration-500 -z-0"
          style={{
            width: `${Math.max(0, Math.min(100, ((currentIndex - 1) / (steps.length - 1)) * 100))}%`
          }}
        />

        {steps.map((step) => {
          const stepIndex = statusOrder.indexOf(step.key);
          const isDone = currentIndex >= stepIndex;
          const isCurrent = currentIndex === stepIndex;
          const StepIcon = step.icon;

          return (
            <div key={step.key} className="flex flex-col items-center text-center relative z-10 w-36">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 shadow-xs ${
                  isDone
                    ? 'bg-primary text-primary-accent ring-4 ring-primary-subtle'
                    : 'bg-white border-2 border-slate-300 text-slate-400'
                } ${isCurrent ? 'scale-110 ring-4 ring-primary-accent/40 shadow-md' : ''}`}
              >
                <StepIcon className="w-5 h-5" />
              </div>
              <span
                className={`mt-2.5 text-xs font-bold leading-tight ${
                  isDone ? 'text-primary-dark' : 'text-slate-400'
                }`}
              >
                {step.label}
              </span>
              <span className="text-[10px] text-slate-500 mt-0.5 leading-tight px-1">
                {step.description}
              </span>
            </div>
          );
        })}
      </div>

      {/* Mobile Vertical Timeline */}
      <div className="md:hidden space-y-4 relative pl-7 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
        {steps.map((step) => {
          const stepIndex = statusOrder.indexOf(step.key);
          const isDone = currentIndex >= stepIndex;
          const isCurrent = currentIndex === stepIndex;
          const StepIcon = step.icon;

          return (
            <div key={step.key} className="relative flex items-start gap-3">
              <div
                className={`absolute -left-7 top-0.5 w-6 h-6 rounded-full flex items-center justify-center text-xs transition-colors shadow-xs ${
                  isDone
                    ? 'bg-primary text-primary-accent'
                    : 'bg-white border border-slate-300 text-slate-400'
                } ${isCurrent ? 'ring-2 ring-primary-accent' : ''}`}
              >
                <StepIcon className="w-3.5 h-3.5" />
              </div>
              <div>
                <span
                  className={`text-xs font-bold block ${
                    isDone ? 'text-primary-dark' : 'text-slate-400'
                  }`}
                >
                  {step.label}
                </span>
                <span className="text-[11px] text-slate-500 block leading-tight">
                  {step.description}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
