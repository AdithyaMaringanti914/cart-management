import React from 'react';
import { ShoppingBag, ShieldCheck, Truck, RefreshCw, PhoneCall } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-slate-900 text-slate-300 text-xs">
      {/* 1. Back to top bar */}
      <button
        onClick={scrollToTop}
        className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-center transition-colors"
      >
        Back to top
      </button>

      {/* 2. Customer Trust & Service Guarantees */}
      <div className="border-b border-slate-800 py-8 px-4 bg-slate-950">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 text-primary-accent flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">60-Minute Fast Delivery</h4>
              <p className="text-slate-400 text-xs">Direct from local cold-chain hubs</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">100% Organic & Certified</h4>
              <p className="text-slate-400 text-xs">Direct farm-to-table traceability</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">No-Questions Return</h4>
              <p className="text-slate-400 text-xs">Instant refund or replacement</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">24/7 Priority Support</h4>
              <p className="text-slate-400 text-xs">Direct hotline & instant chat</p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Multi-column directory navigation */}
      <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
        <div>
          <h3 className="font-bold text-white text-sm mb-3">Get to Know Us</h3>
          <ul className="space-y-2">
            <li><a href="#" className="hover:text-white transition-colors">About FreshCart</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Organic Sourcing</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Sustainability & Farms</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Investor Relations</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Careers</a></li>
          </ul>
        </div>

        <div>
          <h3 className="font-bold text-white text-sm mb-3">FreshCart Services</h3>
          <ul className="space-y-2">
            <li><a href="#" className="hover:text-white transition-colors">FreshCart Express Delivery</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Pantry Subscription Boxes</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Wholesale & Enterprise</a></li>
            <li><a href="#" className="hover:text-white transition-colors">FreshCart Credit Card</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Reload Your Balance</a></li>
          </ul>
        </div>

        <div>
          <h3 className="font-bold text-white text-sm mb-3">Customer Support</h3>
          <ul className="space-y-2">
            <li><a href="#" className="hover:text-white transition-colors">Your Account</a></li>
            <li><Link to="/orders" className="hover:text-white transition-colors">Your Orders</Link></li>
            <li><a href="#" className="hover:text-white transition-colors">Delivery Rates & Policies</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Returns & Replacements</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Help Center</a></li>
          </ul>
        </div>

        <div>
          <h3 className="font-bold text-white text-sm mb-3">FreshCart Identity</h3>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <ShoppingBag className="w-4 h-4 text-primary-accent" />
            </div>
            <span className="font-black text-white text-base">FreshCart <span className="text-primary-accent">Logistics</span></span>
          </div>
          <p className="text-slate-400 leading-relaxed mb-4">
            Enterprise cold-chain fulfillment and grocery management powered by microservices architecture.
          </p>
          <div className="text-slate-400">
            <span>Customer Hotline: </span>
            <span className="text-white font-bold">1-800-FRESH-CART</span>
          </div>
        </div>
      </div>

      {/* 4. Copyright & Compliance */}
      <div className="border-t border-slate-800 py-6 px-4 text-center text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 FreshCart Logistics, Inc. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <a href="#" className="hover:text-slate-400">Conditions of Use</a>
            <a href="#" className="hover:text-slate-400">Privacy Notice</a>
            <a href="#" className="hover:text-slate-400">Consumer Health Data</a>
            <a href="#" className="hover:text-slate-400">Your Ads Privacy Choices</a>
          </div>
        </div>
      </div>
    </footer>
  );
};
