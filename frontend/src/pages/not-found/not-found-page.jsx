import React from 'react';
import { NotFoundContent } from './components/index.js';
import { SeoHead } from '../../components/custom/SeoHead.jsx';

export const NotFoundPage = () => {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 bg-brand-canvas">
      <SeoHead
        title="Page Not Found | KashBites"
        description="The page you requested could not be found on KashBites."
        path="/404"
        noIndex
      />
      <NotFoundContent />
    </div>
  );
};

export default NotFoundPage;
