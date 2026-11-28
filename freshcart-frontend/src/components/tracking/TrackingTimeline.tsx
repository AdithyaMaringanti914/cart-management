import React from 'react';
import { motion } from 'framer-motion';
import { 
  CheckCircle2, 
  Package, 
  Clock, 
  Truck, 
  CheckCheck, 
  XCircle, 
  AlertTriangle 
} from 'lucide-react';
import type { OrderResponse } from '../../types';

interface TrackingTimelineProps {
  status: OrderResponse['status'];
  createdAt: string;
  updatedAt: string;
  cancellationReason?: string;
  cancelledAt?: string;
}

export const TrackingTimeline: React.FC<TrackingTimelineProps> = ({
  status,
  createdAt,
  updatedAt,
  cancellationReason,
  cancelledAt,
}) => {
  const steps = [
    {
      key: 'CONFIRMED',
      label: 'Order Confirmed',
      description: 'Order placed & inventory secured',
      icon: CheckCircle2,
      estimatedTime: 'Step 1',
    },
    {
      key: 'PROCESSING',
      label: 'Processing',
      description: 'Items picked & packed in cold store',
      icon: Package,
      estimatedTime: 'Step 2',
    },
    {
      key: 'READY_FOR_DELIVERY',
      label: 'Ready for Dispatch',
      description: 'Staged at logistics hub',
      icon: Clock,
      estimatedTime: 'Step 3',
    },
    {
      key: 'OUT_FOR_DELIVERY',
      label: 'Out for Delivery',
      description: 'Refrigerated van en route',
      icon: Truck,
      estimatedTime: 'Step 4',
    },
    {
      key: 'DELIVERED',
      label: 'Delivered',
      description: 'Safely arrived at destination',
      icon: CheckCheck,
      estimatedTime: 'Step 5',
    },
  ];

  if (status === 'CANCELLED' || status === 'FAILED') {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-3xl p-6">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-rose-100 rounded-2xl text-rose-600 shrink-0">
            {status === 'CANCELLED' ? (
              <XCircle className="w-6 h-6" />
            ) : (
              <AlertTriangle className="w-6 h-6" />
            )}
          </div>
          <div className="flex-1 space-y-1">
            <h4 className="text-base font-extrabold text-rose-950">
              {status === 'CANCELLED' ? 'Order Cancelled' : 'Order Fulfillment Failed'}
            </h4>
            <p className="text-xs text-rose-800 leading-relaxed">
              {cancellationReason ||
                'This order was terminated and all reserved grocery inventory has been restored.'}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4 text-[11px] text-rose-600 font-medium">
              {cancelledAt && (
                <span>Cancelled at: {new Date(cancelledAt).toLocaleString()}</span>
              )}
              <span>Last updated: {new Date(updatedAt).toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const statusOrder = [
    'PENDING',
    'CONFIRMED',
    'PROCESSING',
    'READY_FOR_DELIVERY',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
  ];
  const currentIndex = statusOrder.indexOf(status);

  // Percentage for animated progress bar
  const progressPercent = Math.max(
    0,
    Math.min(100, ((currentIndex - 1) / (steps.length - 1)) * 100)
  );

  return (
    <div className="w-full py-6">
      {/* Desktop Horizontal Milestone Flow */}
      <div className="relative hidden md:block">
        {/* Background Track */}
        <div className="absolute top-6 left-12 right-12 h-1.5 bg-slate-100 rounded-full -z-0" />

        {/* Animated Active Progress Fill */}
        <motion.div
          className="absolute top-6 left-12 h-1.5 bg-primary rounded-full -z-0"
          initial={{ width: 0 }}
          animate={{ width: `${progressPercent}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />

        <div className="relative z-10 flex items-start justify-between">
          {steps.map((step) => {
            const stepIndex = statusOrder.indexOf(step.key);
            const isDone = currentIndex >= stepIndex;
            const isCurrent = currentIndex === stepIndex;
            const StepIcon = step.icon;

            return (
              <div
                key={step.key}
                className="flex flex-col items-center text-center w-36"
              >
                <motion.div
                  initial={false}
                  animate={{
                    scale: isCurrent ? 1.15 : 1,
                  }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-sm transition-all duration-300 shadow-sm ${
                    isDone
                      ? 'bg-primary text-primary-accent ring-4 ring-primary-subtle'
                      : 'bg-white border-2 border-slate-200 text-slate-400'
                  } ${isCurrent ? 'ring-4 ring-primary-accent/40 shadow-lg' : ''}`}
                >
                  <StepIcon className="w-5 h-5" />
                </motion.div>

                <div className="mt-3">
                  <span
                    className={`text-xs font-bold block leading-tight ${
                      isDone ? 'text-primary-dark' : 'text-slate-400'
                    }`}
                  >
                    {step.label}
                  </span>
                  <span className="text-[10px] text-content-secondary block mt-1 px-1 leading-snug">
                    {step.description}
                  </span>
                  {isCurrent && (
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-primary-subtle text-primary font-bold text-[9px] uppercase tracking-wider animate-pulse">
                      In Progress
                    </span>
                  )}
                  {step.key === 'CONFIRMED' && (
                    <span className="text-[9px] text-slate-400 block mt-1 font-mono">
                      {new Date(createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile Vertical Milestone Flow */}
      <div className="md:hidden space-y-6 relative pl-8 before:absolute before:left-4 before:top-3 before:bottom-3 before:w-1 before:bg-slate-100 before:rounded-full">
        {steps.map((step) => {
          const stepIndex = statusOrder.indexOf(step.key);
          const isDone = currentIndex >= stepIndex;
          const isCurrent = currentIndex === stepIndex;
          const StepIcon = step.icon;

          return (
            <div key={step.key} className="relative flex items-start gap-4">
              <div
                className={`absolute -left-8 top-0.5 w-8 h-8 rounded-xl flex items-center justify-center text-xs transition-colors shadow-xs ${
                  isDone
                    ? 'bg-primary text-primary-accent ring-2 ring-primary-subtle'
                    : 'bg-white border-2 border-slate-200 text-slate-400'
                } ${isCurrent ? 'ring-4 ring-primary-accent/40 shadow-md scale-105' : ''}`}
              >
                <StepIcon className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-bold block ${
                      isDone ? 'text-primary-dark' : 'text-slate-400'
                    }`}
                  >
                    {step.label}
                  </span>
                  {isCurrent && (
                    <span className="px-1.5 py-0.5 rounded-full bg-primary-subtle text-primary font-bold text-[9px] uppercase tracking-wider">
                      Current
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-content-secondary block mt-0.5 leading-snug">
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
