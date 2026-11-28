import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ShoppingBag, 
  Search, 
  MapPin, 
  User as UserIcon, 
  Menu, 
  X, 
  ChevronDown, 
  Sparkles,
  Truck,
  LogOut,
  Layers,
  Bell
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { NotificationMenu } from '../notifications/NotificationMenu';
import { motion, AnimatePresence } from 'framer-motion';

export const Header: React.FC<{ onSearch?: (query: string) => void }> = ({ onSearch }) => {
  const { totalItems, openCartDrawer } = useCart();
  const { user, isAuthenticated, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory] = useState('All');
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [location] = useState('Springfield, IL 62701');

  const categories = [
    'All Departments',
    'Produce',
    'Dairy',
    'Bakery',
    'Pantry',
    'Beverages',
    'Snacks',
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearch) {
      onSearch(searchQuery);
    } else {
      navigate(`/?search=${encodeURIComponent(searchQuery)}`);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-surface shadow-retail border-b border-border">
      {/* 1. Super-nav announcement bar */}
      <div className="bg-primary-dark text-white text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="bg-primary-accent text-primary-dark font-extrabold px-1.5 py-0.5 rounded text-[10px] tracking-wider uppercase">
              Express
            </span>
            <span className="hidden sm:inline text-slate-200">
              Fresh grocery delivery in under 60 minutes. Orders over $50 ship free!
            </span>
            <span className="sm:hidden text-slate-200">
              Free delivery on orders $50+
            </span>
          </div>
          <div className="flex items-center gap-4 text-slate-300">
            <span className="hidden md:flex items-center gap-1 hover:text-white cursor-pointer transition-colors">
              <Truck className="w-3.5 h-3.5 text-primary-accent" /> Track Fulfillment
            </span>
            <span className="hover:text-white cursor-pointer transition-colors">Help Center</span>
          </div>
        </div>
      </div>

      {/* 2. Main Retail Shopping Header */}
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-4 lg:gap-6">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-light flex items-center justify-center shadow-md shadow-primary/20 group-hover:scale-105 transition-transform">
            <ShoppingBag className="w-5 h-5 text-primary-accent" />
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-black tracking-tight text-primary flex items-center gap-1">
              Fresh<span className="text-primary-accent">Cart</span>
            </span>
            <span className="text-[10px] font-semibold tracking-widest uppercase text-content-secondary -mt-1">
              Logistics
            </span>
          </div>
        </Link>

        {/* Deliver-to Location Selector (Amazon Pattern) */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors border border-transparent hover:border-border">
          <MapPin className="w-5 h-5 text-primary-accent shrink-0" />
          <div className="flex flex-col text-left">
            <span className="text-[11px] leading-tight text-content-secondary font-medium">Deliver to</span>
            <span className="text-xs font-bold text-content leading-tight truncate max-w-[120px]">
              {location}
            </span>
          </div>
        </div>

        {/* Prominent Product Search Bar */}
        <form onSubmit={handleSearchSubmit} className="flex-1 max-w-2xl flex items-center">
          <div className="relative flex items-center w-full rounded-xl bg-slate-100 border border-slate-300 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all overflow-hidden">
            {/* Category selection */}
            <div className="hidden sm:flex items-center pl-3 pr-2 py-2 bg-slate-200/80 border-r border-slate-300 text-xs font-medium text-content hover:bg-slate-300/80 cursor-pointer">
              <span>{selectedCategory}</span>
              <ChevronDown className="w-3.5 h-3.5 ml-1 text-content-secondary" />
            </div>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 1,000+ fresh organic fruits, dairy, bakery, snacks..."
              className="w-full px-3.5 py-2.5 text-sm bg-transparent text-content placeholder-content-muted focus:outline-none"
            />

            <button
              type="submit"
              className="px-5 py-2.5 bg-primary-accent hover:bg-primary-accentHover text-primary-dark font-bold flex items-center justify-center transition-colors"
              title="Search FreshCart"
            >
              <Search className="w-5 h-5" />
            </button>
          </div>
        </form>

        {/* Header Right Actions */}
        <div className="flex items-center gap-3 md:gap-5 shrink-0">
          {/* Account Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsAccountMenuOpen(!isAccountMenuOpen)}
              className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-100 text-left transition-colors border border-transparent hover:border-border"
            >
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                {isAuthenticated ? (
                  user?.fullName?.charAt(0).toUpperCase() || 'U'
                ) : (
                  <UserIcon className="w-4 h-4 text-primary" />
                )}
              </div>
              <div className="hidden xl:flex flex-col">
                <span className="text-[11px] leading-tight text-content-secondary">
                  {isAuthenticated ? `Hello, ${user?.fullName?.split(' ')[0]}` : 'Hello, Sign in'}
                </span>
                <span className="text-xs font-bold text-content leading-tight flex items-center gap-0.5">
                  Account <ChevronDown className="w-3 h-3 text-content-secondary" />
                </span>
              </div>
            </button>

            {/* Account Popover Menu */}
            <AnimatePresence>
              {isAccountMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.15 }}
                  onMouseLeave={() => setIsAccountMenuOpen(false)}
                  className="absolute right-0 mt-2 w-64 bg-surface rounded-2xl shadow-dropdown border border-border p-3 z-50"
                >
                  {isAuthenticated ? (
                    <div>
                      <div className="px-3 py-2 border-b border-border/80">
                        <p className="text-xs text-content-secondary">Signed in as</p>
                        <p className="text-sm font-bold text-content truncate">{user?.fullName}</p>
                        <span className="inline-block mt-1 px-2 py-0.5 bg-primary-subtle text-primary font-semibold text-[10px] rounded-full">
                          {user?.role}
                        </span>
                      </div>
                      <div className="py-2 space-y-1">
                        <Link
                          to="/account"
                          onClick={() => setIsAccountMenuOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-content hover:bg-slate-100 rounded-lg"
                        >
                          <UserIcon className="w-4 h-4 text-content-secondary" /> Your Account
                        </Link>
                        <Link
                          to="/orders"
                          onClick={() => setIsAccountMenuOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-content hover:bg-slate-100 rounded-lg"
                        >
                          <ShoppingBag className="w-4 h-4 text-content-secondary" /> Your Orders
                        </Link>
                        <Link
                          to="/account/addresses"
                          onClick={() => setIsAccountMenuOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-content hover:bg-slate-100 rounded-lg"
                        >
                          <MapPin className="w-4 h-4 text-content-secondary" /> Saved Addresses
                        </Link>
                        {user?.role === 'ADMIN' && (
                          <Link
                            to="/admin"
                            onClick={() => setIsAccountMenuOpen(false)}
                            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-amber-700 hover:bg-amber-50 rounded-lg"
                          >
                            <Layers className="w-4 h-4 text-amber-600" /> Admin Console
                          </Link>
                        )}
                      </div>
                      <div className="pt-2 border-t border-border/80">
                        <button
                          onClick={() => {
                            logout();
                            setIsAccountMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        >
                          <LogOut className="w-4 h-4" /> Sign Out
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 p-1">
                      <div className="text-center">
                        <Link
                          to="/login"
                          onClick={() => setIsAccountMenuOpen(false)}
                          className="w-full inline-block py-2 bg-primary-accent hover:bg-primary-accentHover text-primary-dark font-bold text-xs rounded-xl shadow-sm transition-colors text-center"
                        >
                          Sign In
                        </Link>
                      </div>
                      <p className="text-[11px] text-center text-content-secondary">
                        New customer?{' '}
                        <Link
                          to="/register"
                          onClick={() => setIsAccountMenuOpen(false)}
                          className="text-primary font-bold hover:underline"
                        >
                          Start here.
                        </Link>
                      </p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Notification Center Bell Icon */}
          <div className="relative">
            <button
              onClick={() => setIsNotificationOpen(!isNotificationOpen)}
              className="relative p-2 rounded-xl hover:bg-slate-100 text-content-secondary hover:text-content transition-colors"
              aria-label="View notifications"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 bg-primary text-white text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center border-2 border-surface"
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </motion.span>
              )}
            </button>

            <NotificationMenu
              isOpen={isNotificationOpen}
              onClose={() => setIsNotificationOpen(false)}
            />
          </div>

          {/* Orders Link (Amazon Pattern) */}
          <Link
            to="/orders"
            className="hidden md:flex flex-col p-1.5 rounded-lg hover:bg-slate-100 transition-colors text-left"
          >
            <span className="text-[11px] leading-tight text-content-secondary font-medium">Returns</span>
            <span className="text-xs font-bold text-content leading-tight">& Orders</span>
          </Link>

          {/* Shopping Cart Icon with Badge */}
          <button
            onClick={openCartDrawer}
            className="relative flex items-center gap-2 px-3 py-2 rounded-xl bg-primary text-white hover:bg-primary-light transition-all shadow-sm active:scale-95"
            aria-label="View Shopping Cart"
          >
            <div className="relative">
              <ShoppingBag className="w-5 h-5 text-primary-accent" />
              {totalItems > 0 && (
                <motion.span
                  key={totalItems}
                  initial={{ scale: 0.5 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-2 -right-2 bg-deal text-white text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center border-2 border-primary"
                >
                  {totalItems > 99 ? '99+' : totalItems}
                </motion.span>
              )}
            </div>
            <span className="hidden sm:inline text-xs font-bold tracking-wide">Cart</span>
          </button>

          {/* Mobile Menu Hamburger */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden p-2 text-content hover:bg-slate-100 rounded-lg"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* 3. Secondary Retail Navigation Bar (Amazon Department Pattern) */}
      <div className="bg-primary text-white text-xs font-semibold px-4 hidden lg:block overflow-x-auto">
        <div className="max-w-7xl mx-auto flex items-center gap-6 py-2.5">
          <button 
            onClick={() => onSearch && onSearch('')}
            className="flex items-center gap-1.5 hover:text-primary-accent transition-colors shrink-0"
          >
            <Menu className="w-4 h-4" /> All Departments
          </button>

          <button 
            onClick={() => onSearch && onSearch('Produce')}
            className="hover:text-primary-accent transition-colors shrink-0"
          >
            Fruits & Vegetables
          </button>
          
          <button 
            onClick={() => onSearch && onSearch('Dairy')}
            className="hover:text-primary-accent transition-colors shrink-0"
          >
            Dairy & Eggs
          </button>

          <button 
            onClick={() => onSearch && onSearch('Bakery')}
            className="hover:text-primary-accent transition-colors shrink-0"
          >
            Bakery
          </button>

          <button 
            onClick={() => onSearch && onSearch('Pantry')}
            className="hover:text-primary-accent transition-colors shrink-0"
          >
            Pantry Essentials
          </button>

          <button 
            onClick={() => onSearch && onSearch('Beverages')}
            className="hover:text-primary-accent transition-colors shrink-0"
          >
            Beverages
          </button>

          <button 
            onClick={() => onSearch && onSearch('Snacks')}
            className="hover:text-primary-accent transition-colors shrink-0"
          >
            Snacks
          </button>

          <div className="ml-auto flex items-center gap-4">
            <span className="flex items-center gap-1 text-deal font-bold hover:underline cursor-pointer">
              <Sparkles className="w-3.5 h-3.5" /> Today's Deals
            </span>
            <span className="text-slate-300 hover:text-white cursor-pointer">Gift Cards</span>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-primary text-white border-t border-primary-light px-4 py-4 space-y-3"
          >
            <div className="flex items-center gap-2 text-xs text-slate-300 pb-2 border-b border-primary-light">
              <MapPin className="w-4 h-4 text-primary-accent" /> Delivering to: {location}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-medium">
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    if (onSearch) onSearch(c === 'All Departments' ? '' : c);
                    setIsMobileMenuOpen(false);
                  }}
                  className="text-left px-3 py-2 rounded-lg bg-primary-dark/50 hover:bg-primary-dark transition-colors"
                >
                  {c}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
