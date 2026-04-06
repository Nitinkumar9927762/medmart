'use client';
import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  SlidersHorizontal, Grid2X2, List, X, ChevronDown, Search, Filter
} from 'lucide-react';
import { productService, categoryService } from '@/services/api';
import ProductCard from '@/components/products/ProductCard';
import { ProductCardSkeleton, Button, Badge } from '@/components/ui';
import { useDebounce } from '@/hooks';

const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest First' },
  { value: '-salesCount', label: 'Most Popular' },
  { value: 'price', label: 'Price: Low to High' },
  { value: '-price', label: 'Price: High to Low' },
  { value: '-averageRating', label: 'Best Rated' },
  { value: '-discountPercent', label: 'Highest Discount' },
];

function PriceRangeSlider({ min, max, value, onChange }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-[rgb(var(--fg))]">₹{value[0]}</span>
        <span className="font-medium text-[rgb(var(--fg))]">₹{value[1]}</span>
      </div>
      <div className="relative h-2">
        <div className="h-2 rounded-full bg-[rgb(var(--border))] relative">
          <div
            className="absolute h-2 bg-primary-500 rounded-full"
            style={{
              left: `${((value[0] - min) / (max - min)) * 100}%`,
              right: `${100 - ((value[1] - min) / (max - min)) * 100}%`,
            }}
          />
        </div>
        <input
          type="range" min={min} max={max} value={value[0]} step={50}
          className="absolute inset-0 w-full opacity-0 cursor-pointer"
          onChange={e => onChange([+e.target.value, value[1]])}
        />
        <input
          type="range" min={min} max={max} value={value[1]} step={50}
          className="absolute inset-0 w-full opacity-0 cursor-pointer"
          onChange={e => onChange([value[0], +e.target.value])}
        />
      </div>
    </div>
  );
}

function FilterPanel({ filters, activeFilters, onFilterChange, onClear, isMobile, onClose }) {
  const [expandedSections, setExpandedSections] = useState({ category: true, price: true, rating: true, brand: false });

  const toggle = (section) => setExpandedSections(p => ({ ...p, [section]: !p[section] }));

  const FilterSection = ({ title, section, children }) => (
    <div className="border-b border-[rgb(var(--border))] pb-4 mb-4">
      <button
        onClick={() => toggle(section)}
        className="flex items-center justify-between w-full text-sm font-semibold mb-3"
      >
        {title}
        <ChevronDown size={15} className={`transition-transform ${expandedSections[section] ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {expandedSections[section] && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <div className="w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-primary-600" />
          <span className="font-bold text-sm">Filters</span>
        </div>
        <div className="flex items-center gap-2">
          {Object.values(activeFilters).some(Boolean) && (
            <button onClick={onClear} className="text-xs text-red-500 font-medium hover:text-red-700">Clear All</button>
          )}
          {isMobile && <button onClick={onClose}><X size={18} /></button>}
        </div>
      </div>

      {/* Rating */}
      <FilterSection title="Min Rating" section="rating">
        <div className="space-y-2">
          {[4, 3, 2, 1].map(r => (
            <label key={r} className="flex items-center gap-2 cursor-pointer group">
              <input
                type="radio" name="rating"
                checked={activeFilters.rating === String(r)}
                onChange={() => onFilterChange('rating', activeFilters.rating === String(r) ? '' : String(r))}
                className="text-primary-600"
              />
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, i) => (
                  <span key={i} className={`text-xs ${i < r ? 'text-amber-400' : 'text-gray-300'}`}>★</span>
                ))}
                <span className="text-xs text-[rgb(var(--muted))] ml-1">& above</span>
              </div>
            </label>
          ))}
        </div>
      </FilterSection>

      {/* Price */}
      <FilterSection title="Price Range" section="price">
        <PriceRangeSlider
          min={filters.priceRange?.min || 0}
          max={filters.priceRange?.max || 10000}
          value={[activeFilters.minPrice || filters.priceRange?.min || 0, activeFilters.maxPrice || filters.priceRange?.max || 10000]}
          onChange={([min, max]) => { onFilterChange('minPrice', min); onFilterChange('maxPrice', max); }}
        />
      </FilterSection>

      {/* Availability */}
      <FilterSection title="Availability" section="availability">
        <label className="flex items-center gap-2 cursor-pointer text-sm">
          <input
            type="checkbox"
            checked={activeFilters.inStock === 'true'}
            onChange={e => onFilterChange('inStock', e.target.checked ? 'true' : '')}
            className="rounded text-primary-600"
          />
          In Stock Only
        </label>
      </FilterSection>

      {/* Prescription */}
      <div className="pb-4 mb-4">
        <p className="text-sm font-semibold mb-3">Prescription</p>
        <div className="space-y-2">
          {[{ label: 'All', value: '' }, { label: 'OTC (No Prescription)', value: 'false' }, { label: 'Prescription Required', value: 'true' }].map(({ label, value }) => (
            <label key={label} className="flex items-center gap-2 cursor-pointer text-sm">
              <input
                type="radio" name="prescription"
                checked={activeFilters.prescriptionRequired === value}
                onChange={() => onFilterChange('prescriptionRequired', value)}
                className="text-primary-600"
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      {/* Brands */}
      {filters.brands?.length > 0 && (
        <FilterSection title="Brand" section="brand">
          <div className="space-y-2 max-h-48 overflow-y-auto custom-scroll">
            {filters.brands.slice(0, 15).map(brand => (
              <label key={brand} className="flex items-center gap-2 cursor-pointer text-sm group">
                <input
                  type="checkbox"
                  checked={activeFilters.brand?.includes(brand) || false}
                  onChange={e => {
                    const current = activeFilters.brand?.split(',').filter(Boolean) || [];
                    const updated = e.target.checked
                      ? [...current, brand]
                      : current.filter(b => b !== brand);
                    onFilterChange('brand', updated.join(','));
                  }}
                  className="rounded text-primary-600"
                />
                <span className="group-hover:text-primary-600 transition-colors truncate">{brand}</span>
              </label>
            ))}
          </div>
        </FilterSection>
      )}
    </div>
  );
}

function ProductsPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [availableFilters, setAvailableFilters] = useState({ brands: [], priceRange: { min: 0, max: 10000 } });
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [filterOpen, setFilterOpen] = useState(false);

  const [activeFilters, setActiveFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    sort: searchParams.get('sort') || '-createdAt',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    rating: searchParams.get('rating') || '',
    brand: searchParams.get('brand') || '',
    inStock: searchParams.get('inStock') || '',
    prescriptionRequired: searchParams.get('prescriptionRequired') || '',
    page: searchParams.get('page') || '1',
  });

  const [searchInput, setSearchInput] = useState(activeFilters.search);
  const debouncedSearch = useDebounce(searchInput, 450);

  // Sync URL to filters
  useEffect(() => {
    setActiveFilters(prev => ({ ...prev, search: debouncedSearch, page: '1' }));
  }, [debouncedSearch]);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const params = Object.fromEntries(Object.entries(activeFilters).filter(([, v]) => v !== ''));
      const { data } = await productService.getAll(params);
      setProducts(data.data.products);
      setPagination(data.data.pagination);
      setAvailableFilters(data.data.filters || availableFilters);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [JSON.stringify(activeFilters)]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const handleFilterChange = (key, value) => {
    setActiveFilters(prev => ({ ...prev, [key]: value, page: '1' }));
  };

  const handleClearFilters = () => {
    setActiveFilters({ search: '', category: '', sort: '-createdAt', minPrice: '', maxPrice: '', rating: '', brand: '', inStock: '', prescriptionRequired: '', page: '1' });
    setSearchInput('');
  };

  const activeFilterCount = Object.entries(activeFilters)
    .filter(([k, v]) => !['sort', 'page'].includes(k) && v !== '').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[rgb(var(--fg))]" style={{ fontFamily: 'var(--font-syne)' }}>
            {activeFilters.category
              ? activeFilters.category.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ')
              : activeFilters.search ? `Results for "${activeFilters.search}"` : 'All Products'
            }
          </h1>
          {!loading && pagination && (
            <p className="text-sm text-[rgb(var(--muted))] mt-1">{pagination.total} products found</p>
          )}
        </div>

        {/* Search + controls */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] w-64">
            <Search size={15} className="text-[rgb(var(--muted))]" />
            <input
              type="text"
              placeholder="Search products..."
              className="flex-1 bg-transparent text-sm outline-none"
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
            />
          </div>

          <select
            value={activeFilters.sort}
            onChange={e => handleFilterChange('sort', e.target.value)}
            className="px-3 py-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] text-sm outline-none focus:ring-2 focus:ring-primary-500"
          >
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>

          <div className="flex rounded-xl border border-[rgb(var(--border))] overflow-hidden">
            <button onClick={() => setViewMode('grid')} className={`p-2 ${viewMode === 'grid' ? 'bg-primary-600 text-white' : 'bg-[rgb(var(--card))] text-[rgb(var(--muted))]'}`}>
              <Grid2X2 size={16} />
            </button>
            <button onClick={() => setViewMode('list')} className={`p-2 ${viewMode === 'list' ? 'bg-primary-600 text-white' : 'bg-[rgb(var(--card))] text-[rgb(var(--muted))]'}`}>
              <List size={16} />
            </button>
          </div>

          <Button
            variant={activeFilterCount > 0 ? 'primary' : 'secondary'}
            size="sm"
            className="lg:hidden"
            onClick={() => setFilterOpen(true)}
          >
            <SlidersHorizontal size={15} />
            Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
          </Button>
        </div>
      </div>

      {/* Active filter tags */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap gap-2 mb-5">
          {Object.entries(activeFilters)
            .filter(([k, v]) => !['sort', 'page'].includes(k) && v !== '')
            .map(([key, value]) => (
              <Badge key={key} variant="primary" className="flex items-center gap-1.5 pr-1">
                <span>{key}: {value}</span>
                <button onClick={() => handleFilterChange(key, '')} className="hover:text-red-500">
                  <X size={11} />
                </button>
              </Badge>
            ))}
          <button onClick={handleClearFilters} className="text-xs text-red-500 font-medium hover:text-red-700">
            Clear All
          </button>
        </div>
      )}

      <div className="flex gap-8">
        {/* Desktop filter sidebar */}
        <aside className="hidden lg:block w-60 flex-shrink-0">
          <div className="sticky top-24 bg-[rgb(var(--card))] border border-[rgb(var(--border))] rounded-2xl p-5">
            <FilterPanel
              filters={availableFilters}
              activeFilters={activeFilters}
              onFilterChange={handleFilterChange}
              onClear={handleClearFilters}
            />
          </div>
        </aside>

        {/* Mobile filter drawer */}
        <AnimatePresence>
          {filterOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/50 z-40 lg:hidden"
                onClick={() => setFilterOpen(false)}
              />
              <motion.aside
                initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="fixed left-0 top-0 bottom-0 w-72 bg-[rgb(var(--bg))] z-50 p-5 overflow-y-auto"
              >
                <FilterPanel
                  filters={availableFilters}
                  activeFilters={activeFilters}
                  onFilterChange={handleFilterChange}
                  onClear={handleClearFilters}
                  isMobile
                  onClose={() => setFilterOpen(false)}
                />
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Product grid */}
        <div className="flex-1 min-w-0">
          {loading ? (
            <div className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1'}`}>
              {[...Array(8)].map((_, i) => <ProductCardSkeleton key={i} />)}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-24">
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="text-lg font-semibold mb-2">No products found</h3>
              <p className="text-sm text-[rgb(var(--muted))] mb-5">Try adjusting your filters or search query</p>
              <Button onClick={handleClearFilters} variant="outline" size="sm">Clear Filters</Button>
            </div>
          ) : (
            <>
              <motion.div
                layout
                className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1'}`}
              >
                {products.map(p => <ProductCard key={p._id} product={p} view={viewMode} />)}
              </motion.div>

              {/* Pagination */}
              {pagination && pagination.pages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-10">
                  <Button
                    variant="secondary" size="sm"
                    disabled={!pagination.hasPrev}
                    onClick={() => handleFilterChange('page', String(pagination.page - 1))}
                  >
                    Previous
                  </Button>
                  {[...Array(Math.min(pagination.pages, 7))].map((_, i) => {
                    const page = i + 1;
                    return (
                      <button
                        key={page}
                        onClick={() => handleFilterChange('page', String(page))}
                        className={`w-9 h-9 rounded-xl text-sm font-medium transition-colors ${
                          pagination.page === page
                            ? 'bg-primary-600 text-white'
                            : 'bg-[rgb(var(--card))] border border-[rgb(var(--border))] hover:border-primary-400 text-[rgb(var(--fg))]'
                        }`}
                      >
                        {page}
                      </button>
                    );
                  })}
                  <Button
                    variant="secondary" size="sm"
                    disabled={!pagination.hasNext}
                    onClick={() => handleFilterChange('page', String(pagination.page + 1))}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-96"><div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>}>
      <ProductsPageContent />
    </Suspense>
  );
}
