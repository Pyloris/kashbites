import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useOutletContext } from 'react-router-dom';
import { useGetProductByIdQuery } from '../../services/products.api.js';
import {
  useGetReviewsQuery,
  useSubmitReviewMutation,
} from '../../services/reviews.api.js';
import {
  ProductGallery,
  ProductInfo,
  PurchaseVariantsSection,
  TrustStrip,
  ProductFaq,
  RelatedProducts,
  StickyCartBar,
  ReviewSection,
  ReviewForm,
} from './components/index.js';
import { ReelsSection } from '../home/components/reels-section.jsx';
import {
  CertificateModal,
  PackagingVideoModal,
} from '../../components/custom/index.js';
import { Button } from '../../components/ui/index.js';
import { SeoHead } from '../../components/custom/SeoHead.jsx';
import { trackViewContent } from '../../helpers/analytics.js';
import { ChevronLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

const ProductDetailContent = ({ product, onBack }) => {
  const { isAuthenticated, user } = useAuth();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedWeight, setSelectedWeight] = useState(
    product.netWeights?.[0]?.weight || '500g'
  );
  const [quantity, setQuantity] = useState(1);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewSubmitSuccess, setReviewSubmitSuccess] = useState(false);

  const { data: reviews = [] } = useGetReviewsQuery(product._id);
  const [submitReviewMutation] = useSubmitReviewMutation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product._id]);

  const activeWeightObj = product.netWeights?.find((w) => w.weight === selectedWeight);
  const unitPrice = Number(activeWeightObj?.price || product.price || 0);
  const unitOriginal = Number(activeWeightObj?.originalPrice || Math.round(unitPrice * 1.25));
  const discountPercent =
    unitOriginal > unitPrice ? Math.round(((unitOriginal - unitPrice) / unitOriginal) * 100) : 0;

  useEffect(() => {
    trackViewContent({
      id: product._id,
      name: product.name,
      category: product.category,
      price: Number(product.netWeights?.[0]?.price || product.price || 0),
    });
  }, [product._id, product.name, product.category, product.netWeights, product.price]);

  const handleReviewSubmit = async (reviewData) => {
    try {
      const res = await submitReviewMutation({
        productId: product._id,
        ...reviewData,
      }).unwrap();
      if (res) {
        setReviewSubmitSuccess(true);
        setShowReviewForm(false);
        setTimeout(() => setReviewSubmitSuccess(false), 5000);
      }
    } catch (err) {
      console.error('Error submitting review:', err);
    }
  };

  const avgRating =
    reviews.length > 0
      ? Number(
          (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
        )
      : Number(product.rating || 5);

  const productSlug = product.slug || product._id;
  const seoTitle = `${product.name} | KashBites`;
  const seoDescription =
    (product.description || product.tagline || `${product.name} — authentic Kashmir-origin dry fruits from KashBites.`).slice(0, 158);
  const reviewCount = reviews.length || Number(product.reviewCount || 0);
  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    sku: String(product._id),
    productID: String(product._id),
    name: product.name,
    description: seoDescription,
    image: product.images?.filter(Boolean) || [],
    brand: { '@type': 'Brand', name: 'KashBites' },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: unitPrice,
      availability: product.inStock === false ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      url: `https://kashbites.com/product/${productSlug}`,
    },
    ...(reviewCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: avgRating,
            reviewCount,
          },
        }
      : {}),
  };

  return (
    <div className="bg-brand-canvas min-h-screen pb-16">
      <SeoHead
        title={seoTitle}
        description={seoDescription}
        path={`/product/${productSlug}`}
        image={product.images?.[0]}
        jsonLd={productJsonLd}
        productMeta={{
          id: product._id,
          price: unitPrice,
          currency: 'INR',
          availability: product.inStock === false ? 'out of stock' : 'in stock',
          brand: 'KashBites',
          category: product.category,
        }}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-16 md:pb-0">
        <div id="buy" className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          <div className="lg:col-span-6">
            <ProductGallery
              product={product}
              selectedImageIndex={selectedImageIndex}
              onSelectImage={setSelectedImageIndex}
              onOpenCert={() => setIsCertModalOpen(true)}
              onOpenVideo={() => setIsVideoModalOpen(true)}
              discountPercent={discountPercent}
            />
          </div>

          <div className="lg:col-span-6">
            <ProductInfo
              product={product}
              selectedWeight={selectedWeight}
              onSelectWeight={setSelectedWeight}
              quantity={quantity}
              onQuantityChange={setQuantity}
              avgRating={avgRating}
              reviewsCount={reviews.length}
            />
          </div>
        </div>

        <TrustStrip />

        <ReelsSection className="mt-10 sm:mt-12 pt-10 sm:pt-12 pb-6 sm:pb-8 border-t border-brand-sand/70 space-y-6" />

        <PurchaseVariantsSection product={product} />

        <ReviewSection
          reviews={reviews}
          canWriteReview={isAuthenticated}
          showReviewForm={showReviewForm}
          onToggleReviewForm={() => setShowReviewForm(!showReviewForm)}
          reviewSubmitSuccess={reviewSubmitSuccess}
        >
          <ReviewForm user={user} onSubmitReview={handleReviewSubmit} />
        </ReviewSection>

        <ProductFaq product={product} />

        <RelatedProducts currentProductId={product._id} />
      </div>

      <StickyCartBar
        product={product}
        selectedWeight={selectedWeight}
        quantity={quantity}
      />

      <CertificateModal
        isOpen={isCertModalOpen}
        onClose={() => setIsCertModalOpen(false)}
        certificate={product.certificate}
        productName={product.name}
      />

      <PackagingVideoModal
        isOpen={isVideoModalOpen}
        onClose={() => setIsVideoModalOpen(false)}
        packagingVideo={product.packagingVideo}
        productName={product.name}
      />
    </div>
  );
};

export const ProductDetailPage = ({ initialProduct, onBack }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const outletContext = useOutletContext() || {};

  const { data: fetchedProduct, isLoading: isProductQueryLoading } =
    useGetProductByIdQuery(id, {
      skip: !id || Boolean(initialProduct),
    });

  const product = initialProduct || fetchedProduct || null;
  const isLoadingProduct = !initialProduct && isProductQueryLoading;

  const handleBack = onBack || outletContext.onBack || (() => navigate(-1));

  if (isLoadingProduct) {
    return (
      <div className="bg-brand-canvas min-h-[60vh] flex items-center justify-center py-20">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-full border-4 border-brand-emerald border-t-brand-gold animate-spin"></div>
          <p className="text-sm font-semibold text-brand-emerald">
            Loading Kashmir Valley Harvest...
          </p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="bg-brand-canvas min-h-[60vh] flex items-center justify-center py-20 px-4">
        <div className="text-center space-y-4 max-w-md bg-white p-8 rounded-2xl border border-brand-sand">
          <h2 className="font-serif-brand text-2xl font-bold text-brand-text-display">
            Product Not Found
          </h2>
          <p className="text-xs text-brand-text-muted">
            The requested Kashmiri dry fruit is currently unavailable.
          </p>
          <Button variant="primary" size="sm" onClick={handleBack}>
            Back to All Dry Fruits
          </Button>
        </div>
      </div>
    );
  }

  return <ProductDetailContent product={product} onBack={handleBack} />;
};

export default ProductDetailPage;
