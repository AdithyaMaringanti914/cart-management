import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  User as UserIcon, 
  Mail, 
  ShieldCheck, 
  Calendar, 
  MapPin, 
  ShoppingBag, 
  LogOut, 
  Edit3, 
  Check, 
  Key, 
  Layers, 
  ArrowLeft,
  Loader2,
  Lock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { userService } from '../services/userService';

export const AccountProfilePage: React.FC = () => {
  const { user, isAuthenticated, logout, updateUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState(user?.fullName || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-4">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black text-content">Sign in to your account</h2>
        <p className="text-xs text-content-secondary mt-2">
          Please log into FreshCart to view your profile and manage account settings.
        </p>
        <button
          onClick={() => navigate('/login?redirect=/account')}
          className="mt-6 px-6 py-2.5 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary-light transition-all shadow-md"
        >
          Sign In
        </button>
      </div>
    );
  }

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editedName.trim() || editedName.trim() === user.fullName) {
      setIsEditingName(false);
      return;
    }

    try {
      setIsSubmitting(true);
      await userService.updateProfile(editedName.trim());
      updateUser({ fullName: editedName.trim() });
      showToast('Profile name updated successfully', 'success');
      setIsEditingName(false);
    } catch (err: unknown) {
      const msg = (err as Error)?.message || 'Failed to update profile name.';
      showToast(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center gap-2 text-xs text-content-secondary">
        <Link to="/" className="hover:text-primary transition-colors flex items-center gap-1 font-semibold">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Store
        </Link>
        <span>/</span>
        <span className="font-bold text-content">My Account</span>
      </div>

      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-primary text-primary-accent flex items-center justify-center font-black text-2xl shadow-sm">
            {user.fullName?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-content">
                {user.fullName}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-primary-subtle text-primary font-bold text-xs">
                {user.role}
              </span>
            </div>
            <p className="text-xs text-content-secondary mt-1 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              {user.email}
            </p>
          </div>
        </div>

        <button
          onClick={logout}
          className="px-4 py-2.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold transition-colors flex items-center gap-2 self-start sm:self-center"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Profile Details & Security Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Personal Details Card */}
        <div className="bg-white rounded-3xl p-6 border border-border shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="text-sm font-black text-content flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-primary" />
              Personal Profile
            </h3>
            {!isEditingName && (
              <button
                onClick={() => {
                  setEditedName(user.fullName);
                  setIsEditingName(true);
                }}
                className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Name</span>
              </button>
            )}
          </div>

          {/* Full Name Edit Form */}
          {isEditingName ? (
            <form onSubmit={handleSaveName} className="space-y-3 p-3 bg-slate-50 rounded-2xl border border-slate-200">
              <div>
                <label className="text-[11px] font-bold text-content-secondary uppercase tracking-wider block mb-1">
                  Full Name (Backend Supported)
                </label>
                <input
                  type="text"
                  required
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-3.5 py-1.5 rounded-lg bg-primary text-white text-xs font-bold hover:bg-primary-light transition-colors disabled:opacity-50 flex items-center gap-1"
                >
                  {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>Save</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingName(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-content-secondary hover:bg-slate-200"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[11px] font-medium text-content-secondary uppercase tracking-wider block">
                  Full Name
                </span>
                <span className="font-bold text-content text-sm">{user.fullName}</span>
              </div>
              <div>
                <span className="text-[11px] font-medium text-content-secondary uppercase tracking-wider block">
                  Registered Email
                </span>
                <span className="font-semibold text-content">{user.email}</span>
              </div>
              <div>
                <span className="text-[11px] font-medium text-content-secondary uppercase tracking-wider block">
                  Account Identifier
                </span>
                <span className="font-mono text-content-secondary">User ID #{user.id}</span>
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-content-secondary">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              Member Status
            </span>
            <span className="font-semibold text-emerald-600">Active & Verified</span>
          </div>
        </div>

        {/* Security & Credentials Card */}
        <div className="bg-white rounded-3xl p-6 border border-border shadow-xs space-y-4">
          <div className="border-b border-border pb-3">
            <h3 className="text-sm font-black text-content flex items-center gap-2">
              <Key className="w-4 h-4 text-primary" />
              Account Security & Access
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[11px] font-bold text-content-secondary uppercase tracking-wider block flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                Password Protection
              </span>
              <p className="font-semibold text-content">••••••••••••</p>
              <p className="text-[11px] text-content-secondary">
                Protected using bcrypt cryptographic hashing in User Service.
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[11px] font-bold text-content-secondary uppercase tracking-wider block">
                Session Authorization
              </span>
              <p className="font-semibold text-emerald-700 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Active JWT Bearer Token (JJwt HS512)
              </p>
              <p className="text-[11px] text-content-secondary">
                Authenticated through Spring Cloud API Gateway (Port 8080).
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Account Navigation Quick Hub */}
      <div>
        <h2 className="text-base font-black text-content mb-4">Account Features & Shortcuts</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Orders */}
          <Link
            to="/orders"
            className="p-5 rounded-2xl bg-white border border-border hover:border-primary shadow-xs hover:shadow-card transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-content group-hover:text-primary transition-colors">
              Your Orders
            </h3>
            <p className="text-xs text-content-secondary mt-1">
              Track past deliveries, review invoices, and manage open orders.
            </p>
          </Link>

          {/* Addresses */}
          <Link
            to="/account/addresses"
            className="p-5 rounded-2xl bg-white border border-border hover:border-primary shadow-xs hover:shadow-card transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
              <MapPin className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-content group-hover:text-primary transition-colors">
              Address Book
            </h3>
            <p className="text-xs text-content-secondary mt-1">
              Manage saved home, office, and express grocery drop-off addresses.
            </p>
          </Link>

          {/* Admin or Store */}
          {user.role === 'ADMIN' ? (
            <Link
              to="/admin"
              className="p-5 rounded-2xl bg-white border border-border hover:border-primary shadow-xs hover:shadow-card transition-all group"
            >
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-content group-hover:text-primary transition-colors">
                Admin Console
              </h3>
              <p className="text-xs text-content-secondary mt-1">
                Fulfillment monitoring, inventory oversight, and order advancement.
              </p>
            </Link>
          ) : (
            <Link
              to="/"
              className="p-5 rounded-2xl bg-white border border-border hover:border-primary shadow-xs hover:shadow-card transition-all group"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-content group-hover:text-primary transition-colors">
                Start Shopping
              </h3>
              <p className="text-xs text-content-secondary mt-1">
                Explore 1,000+ organic grocery items with express 60-min delivery.
              </p>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
