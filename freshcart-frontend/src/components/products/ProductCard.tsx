import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Minus, Star, Heart, Check, Sparkles, AlertTriangle } from 'lucide-react';
import type { Product } from '../../types';
import { useCart } from '../../context/CartContext';

interface ProductCardProps {
  product: Product;
  featured?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, featured = false }) => {
  const { addToCart, updateQuantity, getItemQuantity } = useCart();
  const [imageError, setImageError] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);

  const quantityInCart = getItemQuantity(product.sku);

  const fallbackImage =
    'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=600&q=80';

  const isLowStock = product.stockQuantity > 0 && product.stockQuantity <= 15;
  const isOutOfStock = product.stockQuantity <= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.3 }}
      className={`group relative bg-surface rounded-2xl border border-border/80 shadow-card hover:shadow-card-hover transition-all duration-300 flex flex-col justify-between overflow-hidden ${
        featured ? 'ring-2 ring-primary/20' : ''
      }`}
    >
      {/* 1. Header Badges & Wishlist */}
      <div className="absolute top-3 inset-x-3 z-10 flex items-center justify-between pointer-events-none">
        <div className="flex flex-col gap-1 items-start">
          {product.discountPercent && (
            <span className="pointer-events-auto px-2 py-0.5 bg-deal-red text-white text-[11px] font-extrabold rounded-md shadow-sm">
              {product.discountPercent}% OFF
            </span>
          )}
          {product.isBestSeller && !product.discountPercent && (
            <span className="pointer-events-auto px-2 py-0.5 bg-amber-500 text-white text-[10px] font-bold rounded-md uppercase tracking-wider shadow-sm flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Best Seller
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsWishlisted(!isWishlisted)}
          className={`pointer-events-auto p-1.5 rounded-full backdrop-blur-md transition-colors ${
            isWishlisted
              ? 'bg-rose-50 text-rose-500'
              : 'bg-white/80 text-content-secondary hover:text-rose-500 hover:bg-white shadow-sm'
          }`}
          title="Save to Wishlist"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* 2. Product Image */}
      <div className="relative pt-6 px-4 pb-2 flex items-center justify-center bg-slate-50/50 aspect-square overflow-hidden">
        <img
          src={imageError ? fallbackImage : product.imageUrl}
          alt={product.name}
          onError={() => setImageError(true)}
          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300 ease-out p-2"
          loading="lazy"
        />
      </div>

      {/* 3. Product Details */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          {/* Category */}
          <div className="flex items-center justify-between text-[11px] font-semibold text-content-secondary mb-1">
            <span className="uppercase tracking-wider text-primary">{product.category}</span>
            {product.rating && (
              <div className="flex items-center gap-0.5 text-amber-500">
                <Star className="w-3.5 h-3.5 fill-current" />
                <span className="text-content font-bold">{product.rating}</span>
                <span className="text-content-muted">({product.reviewsCount})</span>
              </div>
            )}
          </div>

          {/* Title */}
          <h3 className="text-sm font-bold text-content leading-snug line-clamp-2 group-hover:text-primary transition-colors min-h-[2.5rem]">
            {product.name}
          </h3>

          {/* Description snippet */}
          <p className="text-xs text-content-secondary line-clamp-1 mt-1">
            {product.description}
          </p>
        </div>

        {/* Pricing & Stock Status */}
        <div className="pt-2 border-t border-border/60">
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-lg font-black text-content">
              ${product.price.toFixed(2)}
            </span>
            {product.unit && (
              <span className="text-xs text-content-secondary font-medium">
                / {product.unit}
              </span>
            )}
            {product.originalPrice && (
              <span className="text-xs text-content-muted line-through font-medium">
                ${product.originalPrice.toFixed(2)}
              </span>
            )}
          </div>

          {/* Stock notification */}
          <div className="text-[11px] mb-3 flex items-center gap-1.5 font-medium">
            {isOutOfStock ? (
              <span className="text-rose-600 flex items-center gap-1 font-semibold">
                <AlertTriangle className="w-3.5 h-3.5" /> Out of stock
              </span>
            ) : isLowStock ? (
              <span className="text-amber-600 flex items-center gap-1 font-semibold">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                Only {product.stockQuantity} left
              </span>
            ) : (
              <span className="text-emerald-700 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                In Stock ({product.stockQuantity})
              </span>
            )}
          </div>

          {/* Action Button: Add to Cart OR Quantity Stepper */}
          {quantityInCart > 0 ? (
            <div className="w-full flex items-center justify-between border-2 border-primary rounded-xl overflow-hidden bg-primary-subtle/30 py-1 px-1">
              <button
                type="button"
                onClick={() => updateQuantity(product.sku, quantityInCart - 1)}
                className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center text-primary font-bold hover:bg-slate-100 transition-colors"
                title="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1 text-xs font-black text-primary">
                <Check className="w-3.5 h-3.5 text-primary-accent" />
                <span>{quantityInCart} in cart</span>
              </div>
              <button
                type="button"
                onClick={() => updateQuantity(product.sku, quantityInCart + 1)}
                disabled={isOutOfStock || quantityInCart >= product.stockQuantity}
                className="w-8 h-8 rounded-lg bg-primary text-white shadow-sm flex items-center justify-center font-bold hover:bg-primary-light disabled:opacity-50 transition-colors"
                title="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => addToCart(product, 1)}
              disabled={isOutOfStock}
              className="w-full py-2.5 px-4 rounded-xl bg-primary-accent hover:bg-primary-accentHover text-primary-dark font-extrabold text-xs tracking-wide shadow-sm flex items-center justify-center gap-2 transition-all active:scale-98 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Add to Cart</span>
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};
