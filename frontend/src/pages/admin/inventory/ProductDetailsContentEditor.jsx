import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2, BookOpen } from 'lucide-react';

export const ProductDetailsContentEditor = ({
  ingredients = '',
  allergenInfo = '',
  highlights = [],
  usageWays = [],
  faqs = [],
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="p-4 rounded-xl border border-brand-sand bg-brand-canvas/40 space-y-3">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between text-left cursor-pointer"
      >
        <div>
          <span className="font-bold text-brand-emerald uppercase tracking-wider flex items-center gap-1.5 text-xs">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Product Specs, Highlights, Usage &amp; FAQs</span>
          </span>
          <p className="text-[10px] text-brand-text-muted mt-0.5">
            Optional per-product storytelling &amp; specs (uses KashBites defaults if left blank).
          </p>
        </div>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 text-brand-emerald shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-brand-emerald shrink-0" />
        )}
      </button>

      {isOpen && (
        <div className="space-y-4 pt-3 border-t border-brand-sand/60">
          {/* Ingredients & Allergen */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold text-brand-text-muted uppercase tracking-wider block mb-1">
                Ingredients
              </label>
              <input
                type="text"
                value={ingredients}
                onChange={(e) => onChange({ ingredients: e.target.value })}
                placeholder="e.g. 100% Kashmiri walnut kernels, nothing else"
                className="w-full p-2 rounded-lg border border-brand-sand text-xs bg-white focus:outline-none focus:border-brand-emerald"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-brand-text-muted uppercase tracking-wider block mb-1">
                Allergen Info
              </label>
              <input
                type="text"
                value={allergenInfo}
                onChange={(e) => onChange({ allergenInfo: e.target.value })}
                placeholder="e.g. Contains tree nuts"
                className="w-full p-2 rounded-lg border border-brand-sand text-xs bg-white focus:outline-none focus:border-brand-emerald"
              />
            </div>
          </div>

          {/* Product Highlights */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-brand-text-muted uppercase tracking-wider">
                What Makes It Different ({highlights.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    highlights: [...highlights, { title: '', description: '' }],
                  })
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-brand-emerald text-brand-emerald text-[10px] font-bold hover:bg-brand-emerald hover:text-white cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Highlight
              </button>
            </div>
            {highlights.map((h, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-white p-2 rounded-lg border border-brand-sand">
                <input
                  type="text"
                  value={h.title || ''}
                  onChange={(e) => {
                    const next = [...highlights];
                    next[idx] = { ...next[idx], title: e.target.value };
                    onChange({ highlights: next });
                  }}
                  placeholder="Title (e.g. Glacier-fed valleys)"
                  className="sm:col-span-4 p-1.5 rounded border border-brand-sand text-xs focus:outline-none focus:border-brand-emerald"
                />
                <input
                  type="text"
                  value={h.description || ''}
                  onChange={(e) => {
                    const next = [...highlights];
                    next[idx] = { ...next[idx], description: e.target.value };
                    onChange({ highlights: next });
                  }}
                  placeholder="Short description..."
                  className="sm:col-span-7 p-1.5 rounded border border-brand-sand text-xs focus:outline-none focus:border-brand-emerald"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({ highlights: highlights.filter((_, i) => i !== idx) })
                  }
                  className="sm:col-span-1 flex items-center justify-center text-red-600 hover:bg-red-50 rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Usage Ways */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-brand-text-muted uppercase tracking-wider">
                Ways to Enjoy ({usageWays.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    usageWays: [...usageWays, { title: '', description: '' }],
                  })
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-brand-emerald text-brand-emerald text-[10px] font-bold hover:bg-brand-emerald hover:text-white cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Usage
              </button>
            </div>
            {usageWays.map((u, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-white p-2 rounded-lg border border-brand-sand">
                <input
                  type="text"
                  value={u.title || ''}
                  onChange={(e) => {
                    const next = [...usageWays];
                    next[idx] = { ...next[idx], title: e.target.value };
                    onChange({ usageWays: next });
                  }}
                  placeholder="Title (e.g. Breakfast)"
                  className="sm:col-span-4 p-1.5 rounded border border-brand-sand text-xs focus:outline-none focus:border-brand-emerald"
                />
                <input
                  type="text"
                  value={u.description || ''}
                  onChange={(e) => {
                    const next = [...usageWays];
                    next[idx] = { ...next[idx], description: e.target.value };
                    onChange({ usageWays: next });
                  }}
                  placeholder="e.g. Over oats or muesli"
                  className="sm:col-span-7 p-1.5 rounded border border-brand-sand text-xs focus:outline-none focus:border-brand-emerald"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({ usageWays: usageWays.filter((_, i) => i !== idx) })
                  }
                  className="sm:col-span-1 flex items-center justify-center text-red-600 hover:bg-red-50 rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* FAQs */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-brand-text-muted uppercase tracking-wider">
                Product FAQs ({faqs.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    faqs: [...faqs, { question: '', answer: '' }],
                  })
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-brand-emerald text-brand-emerald text-[10px] font-bold hover:bg-brand-emerald hover:text-white cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add FAQ
              </button>
            </div>
            {faqs.map((f, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-white p-2 rounded-lg border border-brand-sand">
                <input
                  type="text"
                  value={f.question || ''}
                  onChange={(e) => {
                    const next = [...faqs];
                    next[idx] = { ...next[idx], question: e.target.value };
                    onChange({ faqs: next });
                  }}
                  placeholder="Question..."
                  className="sm:col-span-5 p-1.5 rounded border border-brand-sand text-xs focus:outline-none focus:border-brand-emerald"
                />
                <input
                  type="text"
                  value={f.answer || ''}
                  onChange={(e) => {
                    const next = [...faqs];
                    next[idx] = { ...next[idx], answer: e.target.value };
                    onChange({ faqs: next });
                  }}
                  placeholder="Answer..."
                  className="sm:col-span-6 p-1.5 rounded border border-brand-sand text-xs focus:outline-none focus:border-brand-emerald"
                />
                <button
                  type="button"
                  onClick={() => onChange({ faqs: faqs.filter((_, i) => i !== idx) })}
                  className="sm:col-span-1 flex items-center justify-center text-red-600 hover:bg-red-50 rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetailsContentEditor;
