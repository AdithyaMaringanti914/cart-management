import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MapPin, 
  Plus, 
  Edit3, 
  Trash2, 
  CheckCircle2, 
  ArrowLeft, 
  Phone, 
  Home, 
  Briefcase, 
  X,
  Info
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import type { SavedAddress } from '../types';

const STORAGE_KEY = 'freshcart_saved_addresses';

const defaultAddresses: SavedAddress[] = [
  {
    id: 'addr-1',
    fullName: 'Jane Doe',
    line1: '742 Evergreen Terrace',
    city: 'Springfield',
    state: 'IL',
    postalCode: '62701',
    phone: '+1 (555) 234-5678',
    isDefault: true,
    type: 'Home',
  },
  {
    id: 'addr-2',
    fullName: 'Jane Doe (Office)',
    line1: '100 Tech Park Blvd, Suite 400',
    city: 'Chicago',
    state: 'IL',
    postalCode: '60601',
    phone: '+1 (555) 987-6543',
    isDefault: false,
    type: 'Work',
  },
];

export const AddressBookPage: React.FC = () => {
  const { showToast } = useToast();

  const [addresses, setAddresses] = useState<SavedAddress[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) return JSON.parse(stored);
    } catch {
      // fallback
    }
    return defaultAddresses;
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<SavedAddress | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    fullName: '',
    line1: '',
    city: '',
    state: '',
    postalCode: '',
    phone: '',
    isDefault: false,
    type: 'Home' as 'Home' | 'Work' | 'Other',
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(addresses));
    } catch {
      // ignore
    }
  }, [addresses]);

  const openAddModal = () => {
    setEditingAddress(null);
    setFormData({
      fullName: '',
      line1: '',
      city: '',
      state: '',
      postalCode: '',
      phone: '',
      isDefault: addresses.length === 0,
      type: 'Home',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (addr: SavedAddress) => {
    setEditingAddress(addr);
    setFormData({
      fullName: addr.fullName,
      line1: addr.line1,
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      phone: addr.phone,
      isDefault: addr.isDefault,
      type: addr.type || 'Home',
    });
    setIsModalOpen(true);
  };

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();

    if (editingAddress) {
      // Update
      setAddresses((prev) =>
        prev.map((a) => {
          if (a.id === editingAddress.id) {
            return {
              ...a,
              ...formData,
            };
          }
          // If this is set as default, unset others
          if (formData.isDefault) {
            return { ...a, isDefault: false };
          }
          return a;
        })
      );
      showToast('Address updated successfully', 'success');
    } else {
      // Create
      const newAddr: SavedAddress = {
        id: `addr-${Date.now()}`,
        ...formData,
      };

      setAddresses((prev) => {
        if (formData.isDefault) {
          return [newAddr, ...prev.map((a) => ({ ...a, isDefault: false }))];
        }
        return [...prev, newAddr];
      });
      showToast('New address saved to address book', 'success');
    }

    setIsModalOpen(false);
  };

  const handleDeleteAddress = (id: string) => {
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    showToast('Address removed', 'info');
  };

  const handleSetDefault = (id: string) => {
    setAddresses((prev) =>
      prev.map((a) => ({
        ...a,
        isDefault: a.id === id,
      }))
    );
    showToast('Default delivery address updated', 'success');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center gap-2 text-xs text-content-secondary">
        <Link to="/account" className="hover:text-primary transition-colors flex items-center gap-1 font-semibold">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Account
        </Link>
        <span>/</span>
        <span className="font-bold text-content">Address Book</span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-content flex items-center gap-2.5">
            <MapPin className="w-6 h-6 text-primary" />
            Saved Addresses
          </h1>
          <p className="text-xs sm:text-sm text-content-secondary mt-1">
            Manage your grocery drop-off locations for rapid 60-minute express delivery
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-5 py-2.5 rounded-xl bg-primary text-white hover:bg-primary-light text-xs font-bold transition-all shadow-md flex items-center gap-2 self-start sm:self-center"
        >
          <Plus className="w-4 h-4 text-primary-accent" />
          <span>Add New Address</span>
        </button>
      </div>

      {/* Architectural Limitation Notice */}
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-start gap-3">
        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <div className="text-xs text-content-secondary space-y-0.5">
          <span className="font-bold text-content block">
            Local Client Storage Prototype
          </span>
          <span>
            Addresses in this book are stored in local client state for quick selection at checkout. A dedicated user address microservice is slated for future platform integration.
          </span>
        </div>
      </div>

      {/* Addresses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {addresses.map((addr) => (
          <div
            key={addr.id}
            className={`p-6 rounded-3xl border transition-all relative flex flex-col justify-between ${
              addr.isDefault
                ? 'bg-white border-primary ring-2 ring-primary/20 shadow-card'
                : 'bg-white border-border hover:border-slate-300 shadow-xs'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 text-[11px] font-bold text-content">
                  {addr.type === 'Work' ? (
                    <Briefcase className="w-3.5 h-3.5 text-primary" />
                  ) : (
                    <Home className="w-3.5 h-3.5 text-primary" />
                  )}
                  {addr.type}
                </span>

                {addr.isDefault && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-primary bg-primary-subtle px-2.5 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Default Address
                  </span>
                )}
              </div>

              <h3 className="font-black text-sm text-content">{addr.fullName}</h3>
              <p className="text-xs text-content-secondary mt-1">{addr.line1}</p>
              <p className="text-xs text-content-secondary">
                {addr.city}, {addr.state} {addr.postalCode}
              </p>
              <p className="text-xs text-content-secondary flex items-center gap-1 pt-2 font-medium">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                {addr.phone}
              </p>
            </div>

            {/* Actions Bar */}
            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => openEditModal(addr)}
                  className="font-bold text-primary hover:underline flex items-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  onClick={() => handleDeleteAddress(addr.id)}
                  className="font-semibold text-rose-600 hover:underline flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>

              {!addr.isDefault && (
                <button
                  onClick={() => handleSetDefault(addr.id)}
                  className="font-bold text-content-secondary hover:text-content hover:underline"
                >
                  Set as Default
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Address Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-border overflow-hidden"
            >
              <div className="flex items-center justify-between p-5 border-b border-border bg-slate-50">
                <h3 className="font-extrabold text-content text-base">
                  {editingAddress ? 'Edit Address' : 'Add New Address'}
                </h3>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-xl text-content-secondary hover:bg-slate-200 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveAddress} className="p-6 space-y-4">
                <div>
                  <label className="text-[11px] font-bold text-content uppercase tracking-wider block mb-1">
                    Full Recipient Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="e.g. John Doe"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-content uppercase tracking-wider block mb-1">
                    Street Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.line1}
                    onChange={(e) => setFormData({ ...formData, line1: e.target.value })}
                    placeholder="e.g. 123 Main St, Apt 4B"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-content uppercase tracking-wider block mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      placeholder="e.g. Springfield"
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-content uppercase tracking-wider block mb-1">
                      State / Postal Code *
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={formData.state}
                        onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                        placeholder="IL"
                        maxLength={2}
                        className="w-16 text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-primary"
                      />
                      <input
                        type="text"
                        required
                        value={formData.postalCode}
                        onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                        placeholder="62701"
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-content uppercase tracking-wider block mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="e.g. +1 (555) 000-0000"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="flex items-center gap-4 pt-1">
                  <label className="flex items-center gap-2 text-xs font-semibold text-content cursor-pointer">
                    <input
                      type="radio"
                      name="addrType"
                      checked={formData.type === 'Home'}
                      onChange={() => setFormData({ ...formData, type: 'Home' })}
                      className="text-primary focus:ring-primary"
                    />
                    <span>Home</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-content cursor-pointer">
                    <input
                      type="radio"
                      name="addrType"
                      checked={formData.type === 'Work'}
                      onChange={() => setFormData({ ...formData, type: 'Work' })}
                      className="text-primary focus:ring-primary"
                    />
                    <span>Work</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-content cursor-pointer">
                    <input
                      type="radio"
                      name="addrType"
                      checked={formData.type === 'Other'}
                      onChange={() => setFormData({ ...formData, type: 'Other' })}
                      className="text-primary focus:ring-primary"
                    />
                    <span>Other</span>
                  </label>
                </div>

                <label className="flex items-center gap-2 pt-2 text-xs font-semibold text-content cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isDefault}
                    onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
                    className="rounded text-primary focus:ring-primary w-4 h-4"
                  />
                  <span>Make this my default delivery address</span>
                </label>

                <div className="flex items-center gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-content hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-primary hover:bg-primary-light text-white text-xs font-bold transition-all shadow-md"
                  >
                    Save Address
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
