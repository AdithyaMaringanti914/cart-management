import React from 'react';
import { motion } from 'framer-motion';
import type { CategoryInfo } from '../../types';

interface CategoryTilesProps {
  onSelectCategory: (categoryName: string) => void;
  selectedCategory: string;
}

export const CATEGORIES_DATA: CategoryInfo[] = [
  {
    id: 'all',
    name: 'All Departments',
    iconName: 'LayoutGrid',
    imageUrl: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=400&q=80',
    itemCount: '8+ Items',
    accentBg: 'bg-emerald-50 hover:bg-emerald-100',
  },
  {
    id: 'produce',
    name: 'Produce',
    iconName: 'Apple',
    imageUrl: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=400&q=80',
    itemCount: 'Fresh Fruits & Veggies',
    accentBg: 'bg-green-50 hover:bg-green-100',
  },
  {
    id: 'dairy',
    name: 'Dairy',
    iconName: 'Milk',
    imageUrl: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=400&q=80',
    itemCount: 'Milk, Eggs & Yogurt',
    accentBg: 'bg-sky-50 hover:bg-sky-100',
  },
  {
    id: 'bakery',
    name: 'Bakery',
    iconName: 'Croissant',
    imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80',
    itemCount: 'Artisan Breads & Loaves',
    accentBg: 'bg-amber-50 hover:bg-amber-100',
  },
  {
    id: 'pantry',
    name: 'Pantry',
    iconName: 'Package',
    imageUrl: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=400&q=80',
    itemCount: 'Oils, Grains & Spices',
    accentBg: 'bg-stone-50 hover:bg-stone-100',
  },
];

export const CategoryTiles: React.FC<CategoryTilesProps> = ({
  onSelectCategory,
  selectedCategory,
}) => {
  return (
    <section className="my-8">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl md:text-2xl font-black text-content tracking-tight">
            Shop by Category
          </h2>
          <p className="text-xs text-content-secondary mt-0.5">
            Explore fresh groceries curated by our fulfillment department
          </p>
        </div>
        <button
          onClick={() => onSelectCategory('All')}
          className="text-xs font-bold text-primary hover:text-primary-light hover:underline"
        >
          View all departments &rarr;
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 md:gap-4">
        {CATEGORIES_DATA.map((cat, idx) => {
          const isSelected =
            (cat.name === 'All Departments' && selectedCategory === 'All') ||
            selectedCategory === cat.name;

          return (
            <motion.button
              key={cat.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
              onClick={() => onSelectCategory(cat.name === 'All Departments' ? 'All' : cat.name)}
              className={`text-left p-3 rounded-2xl border transition-all duration-200 group flex flex-col justify-between overflow-hidden relative ${
                isSelected
                  ? 'border-primary ring-2 ring-primary/20 bg-white shadow-card-hover'
                  : 'border-border/80 bg-white shadow-card hover:shadow-card-hover hover:border-slate-300'
              }`}
            >
              <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-100 mb-2.5">
                <img
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div>
                <h3 className="text-xs font-bold text-content group-hover:text-primary transition-colors">
                  {cat.name}
                </h3>
                <p className="text-[10px] text-content-secondary mt-0.5 font-medium truncate">
                  {cat.itemCount}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
};
