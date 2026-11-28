import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles, Clock, ShieldCheck, Tag } from 'lucide-react';

interface HeroBannerProps {
  onShopClick?: () => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({ onShopClick }) => {
  return (
    <div className="relative bg-gradient-to-br from-primary via-primary-dark to-slate-950 text-white rounded-3xl overflow-hidden shadow-2xl my-4 mx-auto border border-primary-light/20">
      {/* Background ambient lighting */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary-accent/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-6 py-12 md:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Column: Headlines & CTAs */}
        <div className="lg:col-span-7 space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-bold text-primary-accent"
          >
            <Sparkles className="w-4 h-4" />
            <span>Farm-Fresh Harvest Guarantee • Direct from Local Growers</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1]"
          >
            Organic Groceries, <br />
            <span className="text-primary-accent underline decoration-deal/60 decoration-wavy">
              Delivered Fresh
            </span>{' '}
            in 60 Minutes.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-sm md:text-base text-slate-300 max-w-xl leading-relaxed"
          >
            Hand-picked fruits, pasteurized farm whole milk, slow-fermented sourdough, and everyday pantry essentials with verified cold-chain freshness.
          </motion.p>

          {/* Value Propositions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-300"
          >
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-primary-accent" />
              <span>Under 60 Min Delivery</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-primary-accent" />
              <span>100% Quality Checked</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Tag className="w-4 h-4 text-deal" />
              <span>Free Delivery Over $50</span>
            </div>
          </motion.div>

          {/* Action CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="flex flex-wrap items-center gap-4 pt-2"
          >
            <button
              onClick={onShopClick}
              className="px-7 py-3.5 bg-primary-accent hover:bg-primary-accentHover text-primary-dark font-black text-sm rounded-xl shadow-lg shadow-primary-accent/20 flex items-center gap-2 transition-all active:scale-95 group"
            >
              <span>Shop Today's Deals</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>

            <div className="px-4 py-2 rounded-xl bg-white/10 backdrop-blur-md border border-white/10 text-xs">
              <span className="text-slate-400 block text-[10px]">Special Welcome Offer</span>
              <span className="font-bold text-deal">$15 OFF</span> your first order with code{' '}
              <span className="font-mono font-bold text-white bg-white/20 px-1.5 py-0.5 rounded">
                FRESH15
              </span>
            </div>
          </motion.div>
        </div>

        {/* Right Column: Hero Visual Merchandising */}
        <div className="lg:col-span-5 relative">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="relative rounded-2xl overflow-hidden shadow-2xl border-2 border-white/20 bg-primary-dark/60 aspect-[4/3] group"
          >
            <img
              src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80"
              alt="Fresh organic groceries"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs">
              <div className="bg-white/90 backdrop-blur-md text-slate-900 px-3 py-1.5 rounded-lg font-bold shadow-md">
                🍎 Crisp Honeycrisp & Fresh Harvest
              </div>
              <div className="bg-primary text-white px-3 py-1.5 rounded-lg font-black text-[11px] shadow-md border border-primary-light">
                From $3.49
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};
