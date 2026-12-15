import React, { useState, useEffect } from 'react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { useGetProductsQuery, useGetCategoriesQuery } from '../../services/products.api.js';
import {
  HeroSectionV2,
  TrustSection,
  CategoryBar,
  PromoStrip,
  ValuePacksSection,
  OrchardJourney,
  HomeTestimonials,
  HarvestNewsletter,
  SignatureBoxBanner,
  KashmirOriginStory,
} from './components/index.js';
import {
  ComparisonTable,
  PurityGuaranteeBanner,
  ProductFaq,
} from '../product-detail/components/index.js';
import { ProductCard } from '../../components/custom/index.js';
import { Button } from '../../components/ui/index.js';

export const HomePage = ({ onSelectProduct, onNavigateToCatalog, searchQuery }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const outletContext = useOutletContext() || {};

  const effectiveSearchQuery = searchQuery ?? outletContext.searchQuery ?? '';
  const handleSelectProduct =
    onSelectProduct || outletContext.onSelectProduct || ((id) => navigate(`/product/${id}`));

  const urlCategory = searchParams.get('category');
  const [selectedCategory, setSelectedCategory] = useState(urlCategory || 'all');
  const [sortBy, setSortBy] = useState('featured');

  useEffect(() => {
    if (urlCategory) {
      setSelectedCategory(urlCategory);
    }
  }, [urlCategory]);

  const { data: categories = [] } = useGetCategoriesQuery();
  const { data: allProducts = [] } = useGetProductsQuery({ category: 'all' });
  const { data: products = [], isLoading } = useGetProductsQuery({
    category: selectedCategory,
    search: effectiveSearchQuery,
    sort: sortBy,
  });

  const signatureProduct =
    allProducts.find((p) => p.slug === 'signature-collection-emerald-box') ||
    products.find((p) => p.slug === 'signature-collection-emerald-box') ||
    allProducts[0] ||
    products[0];

  const handleCategorySelect = (cat) => {
    setSelectedCategory(cat);
  };

  const handleHeroExplore = (cat) => {
    if (cat) setSelectedCategory(cat);
    const el = document.getElementById('products-section');
    el?.scrollIntoView({ behavior: 'smooth' });
    if (onNavigateToCatalog) {
      onNavigateToCatalog(cat);
    }
  };

  return (
    <div className="bg-brand-canvas">
      {/* 1. Hero Section */}
      <HeroSectionV2
        onExplore={handleHeroExplore}
        onSeePacks={() => {
          const el = document.getElementById('packs') || document.getElementById('products-section');
          el?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* 2. 4-Column Trust Bar */}
      <TrustSection />

      {/* 3. Shop Our Dry Fruits Section */}
      <section id="products-section" className="py-10 sm:py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <CategoryBar
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={handleCategorySelect}
          sortBy={sortBy}
          onSortChange={setSortBy}
        />

        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-72 sm:h-96 rounded-2xl bg-brand-sand/50 animate-pulse"></div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-brand-sand">
            <p className="text-sm font-semibold text-brand-emerald">No dry fruits matched your search.</p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setSelectedCategory('all')}
              className="mt-3"
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} onSelect={handleSelectProduct} />
            ))}
          </div>
        )}
      </section>

      {/* 4. Promo & Value Strip */}
      <PromoStrip />

      {/* 5. Buy More, Pay Less Value Packs (Emerald Banner) */}
      <ValuePacksSection products={allProducts} onSelectProduct={handleSelectProduct} />

      {/* 6. Why People Switch to KashBites */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ComparisonTable />
      </div>

      {/* 8. From Our Orchards to Your Kitchen */}
      <OrchardJourney />

      {/* 9. Provenance & Harvest Heritage Story */}
      <KashmirOriginStory />

      {/* 10. Top Customer Testimonials */}
      <HomeTestimonials />

      {/* 11. Purity Guarantee Banner & FAQs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <PurityGuaranteeBanner />
        <ProductFaq />
      </div>

      {/* 12. Be First to the New Harvest */}
      <HarvestNewsletter />
    </div>
  );
};

export default HomePage;
