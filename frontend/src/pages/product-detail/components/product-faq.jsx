import React from 'react';
import { ChevronDown } from 'lucide-react';
import { appConfig } from '../../../config/app-config.js';

const DEFAULT_FAQS = [
  {
    question: 'Are these dry fruits 100% sourced from Kashmir?',
    answer:
      'Yes. Every batch is procured directly from partner orchards in Shopian, Pulwama, and Pampore and nitrogen-sealed at our Kashmir packaging atelier.',
  },
  {
    question: 'Are any chemical bleaches or preservatives used?',
    answer:
      'Never. We sun-cure our harvests naturally in mountain air without sulphites, artificial polish, or chemical bleaching.',
  },
  {
    question: 'How long does Standard Shipping take?',
    answer:
      'Orders ship directly from Srinagar via Standard Shipping and typically arrive within 1–2 days in J&K, 2–3 days in metro cities, and 3–5 days across India.',
  },
  {
    question: 'What if I am not satisfied with the freshness or purity?',
    answer:
      'Every order is backed by our 100% Purity Replacement Guarantee. Contact us within 48 hours of delivery and we will replace it at no extra cost.',
  },
];

export const ProductFaq = ({ product }) => {
  const faqs =
    Array.isArray(product?.faqs) && product.faqs.length > 0 ? product.faqs : DEFAULT_FAQS;

  return (
    <section className="mt-12 pt-10 border-t border-brand-sand">
      <div className="mb-6">
        <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold text-brand-text-display">
          Questions, answered
        </h2>
        <p className="text-xs text-brand-text-muted mt-1">
          Still not sure? Write to{' '}
          <a
            href={`mailto:${appConfig.brand.contact.supportEmail}`}
            className="text-brand-emerald font-semibold underline"
          >
            {appConfig.brand.contact.supportEmail}
          </a>
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-brand-sand divide-y divide-brand-sand/70 overflow-hidden shadow-2xs">
        {faqs.map((faq, idx) => (
          <details key={`${faq.question}-${idx}`} className="group">
            <summary className="list-none flex items-center justify-between gap-4 px-5 py-4 cursor-pointer text-sm font-semibold text-brand-text-display hover:bg-brand-canvas/40 transition-colors">
              <span>{faq.question}</span>
              <ChevronDown className="w-4 h-4 text-brand-emerald shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <div className="px-5 pb-4 text-xs text-brand-text-muted leading-relaxed">
              {faq.answer}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
};

export default ProductFaq;
