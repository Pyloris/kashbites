import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useGetProductsQuery } from '../../../services/products.api.js';

export const RelatedProducts = ({ currentProductId }) => {
  const navigate = useNavigate();
  const { data: products = [], isLoading } = useGetProductsQuery();

  const related = products
    .filter((p) => String(p._id) !== String(currentProductId))
    .slice(0, 4);

  if (isLoading) {
    return (
      <section className="mt-12 pt-10 border-t border-brand-sand">
        <div className="h-7 w-56 bg-brand-sand/50 rounded animate-pulse mb-6" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-64 rounded-2xl bg-white border border-brand-sand animate-pulse" />
          ))}
        </div>
      </section>
    );
  }

  if (related.length === 0) return null;

  return (
    <section className="mt-12 pt-10 border-t border-brand-sand">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold text-brand-text-display">
          More from the valley
        </h2>
        <button
          type="button"
          onClick={() => navigate('/catalog')}
          className="inline-flex items-center gap-1 text-xs font-bold text-brand-emerald hover:underline cursor-pointer"
        >
          <span>View All</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {related.map((item) => (
          <button
            key={item._id}
            type="button"
            onClick={() => navigate(`/product/${item._id}`)}
            className="bg-white rounded-2xl border border-brand-sand overflow-hidden text-left hover:shadow-md transition-shadow cursor-pointer flex flex-col"
          >
            <div className="aspect-square bg-brand-canvas/60 overflow-hidden border-b border-brand-sand">
              <img
                src={item.primaryImage || item.images?.[0]}
                alt={item.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-3.5 space-y-1 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-serif-brand text-sm font-bold text-brand-text-display line-clamp-1">
                  {item.name}
                </h3>
                <p className="text-[11px] text-brand-text-muted line-clamp-2 mt-0.5">
                  {item.tagline || item.subtitle}
                </p>
              </div>
              <div className="pt-2 font-mono text-xs font-bold text-brand-emerald">
                ₹{item.netWeights?.[0]?.price ?? item.price}
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};

export default RelatedProducts;
