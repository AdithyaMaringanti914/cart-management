import React, { useState, useEffect, useMemo, useRef } from 'react';
import { HeroBanner } from '../components/home/HeroBanner';
import { CategoryTiles } from '../components/home/CategoryTiles';
import { PromoBanner } from '../components/home/PromoBanner';
import { ProductCard } from '../components/products/ProductCard';
import { productService } from '../services/productService';
import type { Product } from '../types';
import { 
  Sparkles, 
  Flame, 
  Leaf, 
  SlidersHorizontal, 
  SearchX, 
  CheckCircle2, 
  ShieldCheck, 
  Truck 
} from 'lucide-react';

export const HomePage: React.FC<{ searchQuery?: string }> = ({ searchQuery = '' }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');

  const catalogRef = useRef<HTMLDivElement>(null);

  // Load products from live API
  useEffect(() => {
    let isMounted = true;
    const fetchProducts = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await productService.getProducts({ page: 0, size: 50 });
        if (isMounted) {
          setProducts(response.content);
        }
      } catch (err: any) {
        console.error('Error fetching live products from gateway:', err);
        if (isMounted) {
          setError('Unable to load live catalog from FreshCart services. Please check backend connection.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchProducts();
    return () => {
      isMounted = false;
    };
  }, []);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        const matchCategory =
          selectedCategory === 'All' ||
          p.category.toLowerCase() === selectedCategory.toLowerCase();
        const matchSearch =
          !searchQuery.trim() ||
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.sku.toLowerCase().includes(searchQuery.toLowerCase());
        return matchCategory && matchSearch;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
        return 0; // featured
      });
  }, [products, selectedCategory, searchQuery, sortBy]);

  // Merchandising Slices
  const deals = useMemo(() => products.filter((p) => p.isDeal), [products]);
  const bestSellers = useMemo(() => products.filter((p) => p.isBestSeller || (p.rating && p.rating >= 4.7)), [products]);
  const freshPicks = useMemo(() => products.filter((p) => p.category.toLowerCase().includes('produce')), [products]);

  const scrollToCatalog = () => {
    catalogRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-4 space-y-10">
      {/* 1. Hero Promotional Banner */}
      {!searchQuery && <HeroBanner onShopClick={scrollToCatalog} />}

      {/* 2. Category Shortcuts */}
      {!searchQuery && (
        <CategoryTiles
          selectedCategory={selectedCategory}
          onSelectCategory={(cat) => {
            setSelectedCategory(cat);
            scrollToCatalog();
          }}
        />
      )}

      {/* 3. Today's Deals Section (Amazon Retail Section) */}
      {!searchQuery && deals.length > 0 && (
        <section className="bg-white rounded-3xl p-6 border border-border/80 shadow-card">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-deal-light text-deal-badge flex items-center justify-center font-bold">
                <Flame className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h2 className="text-xl font-black text-content tracking-tight">Today's Fresh Deals</h2>
                <p className="text-xs text-content-secondary">Limited time savings on verified organic essentials</p>
              </div>
            </div>
            <button
              onClick={() => {
                setSelectedCategory('All');
                scrollToCatalog();
              }}
              className="text-xs font-bold text-primary hover:underline"
            >
              See all deals &rarr;
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {deals.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} featured />
            ))}
          </div>
        </section>
      )}

      {/* 4. Best Sellers Section */}
      {!searchQuery && bestSellers.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <h2 className="text-xl font-black text-content tracking-tight">Best Sellers in Grocery</h2>
            </div>
            <span className="text-xs text-content-secondary font-medium">Most ordered this week</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {bestSellers.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 5. Mid-page Promotional Merchandising Banner */}
      {!searchQuery && (
        <PromoBanner
          badge="Fresh Harvest Guarantee"
          title="Direct from Local Certified Organic Farms"
          subtitle="Our supply chain connects regional regenerative growers directly to urban fulfillment centers, cutting transit time by 48 hours."
          ctaText="Explore Farm Produce"
          imageUrl="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1000&q=80"
          onCtaClick={() => {
            setSelectedCategory('Produce');
            scrollToCatalog();
          }}
        />
      )}

      {/* 6. Freshly Picked Fruits & Vegetables */}
      {!searchQuery && freshPicks.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Leaf className="w-5 h-5 text-primary-accent" />
              <h2 className="text-xl font-black text-content tracking-tight">Freshly Picked Produce</h2>
            </div>
            <span className="text-xs text-content-secondary font-medium">100% Organic & Non-GMO</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {freshPicks.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 7. Comprehensive Product Catalog Grid */}
      <div ref={catalogRef} className="pt-4 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border">
          <div>
            <h2 className="text-2xl font-black text-content tracking-tight flex items-center gap-2">
              <span>{searchQuery ? `Search Results for "${searchQuery}"` : 'All Grocery Catalog'}</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-content-secondary font-bold">
                {filteredProducts.length} items
              </span>
            </h2>
            <p className="text-xs text-content-secondary mt-0.5">
              Verified live pricing and availability synced with Inventory Service
            </p>
          </div>

          {/* Controls: Filter and Sort */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Category Pill Filters */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
              {['All', 'Produce', 'Dairy', 'Bakery', 'Pantry'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                    selectedCategory === cat
                      ? 'bg-primary text-white shadow-sm'
                      : 'bg-slate-100 text-content-secondary hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 shrink-0">
              <SlidersHorizontal className="w-4 h-4 text-content-secondary" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-white border border-border rounded-xl px-3 py-1.5 text-xs font-semibold text-content focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Customer Rating</option>
              </select>
            </div>
          </div>
        </div>

        {/* Loading Skeleton */}
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-4 border border-border space-y-3 animate-pulse">
                <div className="aspect-square bg-slate-200 rounded-xl" />
                <div className="h-3 bg-slate-200 rounded w-1/3" />
                <div className="h-4 bg-slate-200 rounded w-4/5" />
                <div className="h-4 bg-slate-200 rounded w-1/2" />
                <div className="h-9 bg-slate-200 rounded-xl" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-6 text-center space-y-2">
            <h3 className="text-base font-bold">Catalog Connection Alert</h3>
            <p className="text-xs text-rose-700 max-w-md mx-auto">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-3 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors"
            >
              Retry Connection
            </button>
          </div>
        )}

        {/* Empty Search State */}
        {!isLoading && !error && filteredProducts.length === 0 && (
          <div className="bg-white rounded-3xl border border-border p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-content-muted mx-auto">
              <SearchX className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-content">No products matched your criteria</h3>
            <p className="text-xs text-content-secondary max-w-md mx-auto">
              We couldn't find items matching "{searchQuery}". Try checking your spelling or selecting "All Departments".
            </p>
            <button
              onClick={() => {
                setSelectedCategory('All');
              }}
              className="px-5 py-2.5 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary-light transition-colors"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Product Cards Grid */}
        {!isLoading && !error && filteredProducts.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>

      {/* 8. Delivery & Service Benefits Footer Section */}
      <section className="bg-emerald-50 rounded-3xl p-8 border border-emerald-100 my-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex gap-4 items-start">
            <div className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center shrink-0 shadow-md">
              <Truck className="w-6 h-6 text-primary-accent" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm text-primary-dark">Instant Micro-Fulfillment</h4>
              <p className="text-xs text-content-secondary mt-1 leading-relaxed">
                Orders packed from localized temperature-zoned cold rooms within 12 minutes of checkout.
              </p>
            </div>
          </div>

          <div className="flex gap-4 items-start">
            <div className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center shrink-0 shadow-md">
              <ShieldCheck className="w-6 h-6 text-primary-accent" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm text-primary-dark">Double Cancellation Protection</h4>
              <p className="text-xs text-content-secondary mt-1 leading-relaxed">
                Distributed Saga orchestration guarantees inventory unreserving and transparent refund auditing.
              </p>
            </div>
          </div>

          <div className="flex gap-4 items-start">
            <div className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center shrink-0 shadow-md">
              <CheckCircle2 className="w-6 h-6 text-primary-accent" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm text-primary-dark">100% Quality Guaranteed</h4>
              <p className="text-xs text-content-secondary mt-1 leading-relaxed">
                If produce freshness doesn't meet your standard, enjoy instant credit or direct replacement.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
