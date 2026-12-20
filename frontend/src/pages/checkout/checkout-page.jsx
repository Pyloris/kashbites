import React, { useState, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useCart } from '../../context/CartContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  useSubmitOrderMutation,
  useInitiateRazorpayOrderMutation,
  useVerifyRazorpayPaymentMutation,
  useCancelTemporaryOrderMutation,
} from '../../services/orders.api.js';
import { useGetMeQuery } from '../../services/auth.api.js';
import { appConfig } from '../../config/app-config.js';
import { trackInitiateCheckout, trackPurchase } from '../../helpers/analytics.js';
import { Input, Button, Badge, Alert } from '../../components/ui/index.js';
import { RaisinConfetti } from './RaisinConfetti.jsx';
import {
  CheckCircle2,
  ShieldCheck,
  Truck,
  CreditCard,
  Banknote,
  QrCode,
  Lock,
  ShoppingBag,
  ChevronLeft,
  MapPin,
  ArrowRight,
  Check,
  Plus,
  Tag,
  X,
  Loader2,
} from 'lucide-react';

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const CHECKOUT_ADDRESS_STORAGE_KEY = 'kashbites_checkout_address';

const readStoredCheckoutAddress = () => {
  try {
    const raw = localStorage.getItem(CHECKOUT_ADDRESS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
};

const writeStoredCheckoutAddress = (addr) => {
  try {
    localStorage.setItem(CHECKOUT_ADDRESS_STORAGE_KEY, JSON.stringify(addr));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
};

const STEPS = [
  { id: 1, title: 'Delivery Address', shortTitle: 'Address', subtitle: 'Choose or add address & contact' },
  { id: 2, title: 'Payment & Pay', shortTitle: 'Payment', subtitle: 'Select payment method & complete' },
  { id: 3, title: 'Order Confirmed', shortTitle: 'Confirmed', subtitle: 'Receipt & tracking details' },
];

export const CheckoutPage = () => {
  const navigate = useNavigate();
  const outletContext = useOutletContext() || {};
  const {
    checkoutSource,
    checkoutItems,
    checkoutSubtotal,
    checkoutDiscount,
    checkoutShippingFee,
    checkoutTotal,
    couponCode,
    applyCoupon,
    removeCoupon,
    handleCheckoutSuccess,
  } = useCart();

  const { user, checkoutGuest } = useAuth();

  const [couponInput, setCouponInput] = useState(couponCode || '');
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');

  const { data: freshUser, isFetching: isFetchingUser } = useGetMeQuery(undefined, {
    skip: !user,
    refetchOnMountOrArgChange: true,
  });
  const activeUser = freshUser || user;
  const savedAddresses = Array.isArray(activeUser?.addresses) ? activeUser.addresses : [];

  const [submitOrderMutation] = useSubmitOrderMutation();
  const [initiateRazorpayOrder] = useInitiateRazorpayOrderMutation();
  const [verifyRazorpayPayment] = useVerifyRazorpayPaymentMutation();
  const [cancelTemporaryOrder] = useCancelTemporaryOrderMutation();

  const [currentStep, setCurrentStep] = useState(1);
  const [showMobileSummary, setShowMobileSummary] = useState(false);
  const [selectedSavedAddrId, setSelectedSavedAddrId] = useState(null);
  const [address, setAddress] = useState(() => {
    const hasSaved = Array.isArray(user?.addresses) && user.addresses.length > 0;
    const stored = !user || !hasSaved ? readStoredCheckoutAddress() : null;
    return {
      fullName: stored?.fullName || user?.name || '',
      email: stored?.email || user?.email || '',
      phone: stored?.phone || user?.phone || '',
      addressLine1: stored?.addressLine1 || '',
      addressLine2: stored?.addressLine2 || '',
      city: stored?.city ?? 'Srinagar',
      state: stored?.state ?? 'Jammu & Kashmir',
      pincode: stored?.pincode ?? '190001',
    };
  });

  const [paymentMethod, setPaymentMethod] = useState('ONLINE');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isContinuingToPayment, setIsContinuingToPayment] = useState(false);

  const potentialOnlineDiscount = Math.round(
    (Math.max(0, checkoutSubtotal - checkoutDiscount) * 5) / 100
  );
  const onlineDiscount = paymentMethod === 'ONLINE' ? potentialOnlineDiscount : 0;
  const payableTotal = Math.max(
    0,
    checkoutSubtotal - checkoutDiscount - onlineDiscount + checkoutShippingFee
  );
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [noticeMessage, setNoticeMessage] = useState('');
  const [completedOrder, setCompletedOrder] = useState(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentStep]);

  const hasTrackedCheckoutRef = React.useRef(false);

  useEffect(() => {
    if (!hasTrackedCheckoutRef.current && currentStep === 1 && checkoutItems.length > 0) {
      hasTrackedCheckoutRef.current = true;
      trackInitiateCheckout({
        total: payableTotal,
        items: checkoutItems,
      });
    }
  }, [currentStep, checkoutItems, payableTotal]);

  useEffect(() => {
    const orderNumber = completedOrder?.orderNumber || completedOrder?.orderId || completedOrder?._id;
    if (currentStep === 3 && orderNumber) {
      trackPurchase({
        orderNumber,
        total: completedOrder.total ?? completedOrder.totalAmount ?? payableTotal,
        items: completedOrder.items || checkoutItems,
      });
    }
  }, [currentStep, completedOrder, payableTotal, checkoutItems]);

  useEffect(() => {
    if (selectedSavedAddrId === 'new') return;
    if (activeUser && savedAddresses.length > 0) {
      const defaultAddr = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
      setSelectedSavedAddrId(defaultAddr.id || defaultAddr._id || 'addr-0');
      setAddress({
        fullName: defaultAddr.fullName || activeUser.name || '',
        email: activeUser.email || '',
        phone: defaultAddr.phone || activeUser.phone || '',
        addressLine1: defaultAddr.addressLine1 || '',
        addressLine2: defaultAddr.addressLine2 || '',
        city: defaultAddr.city || 'Srinagar',
        state: defaultAddr.state || 'Jammu & Kashmir',
        pincode: defaultAddr.pincode || '190001',
      });
    } else if (activeUser) {
      const stored = readStoredCheckoutAddress();
      setAddress((prev) => ({
        ...prev,
        fullName: stored?.fullName || prev.fullName || activeUser.name || '',
        email: stored?.email || prev.email || activeUser.email || '',
        phone: stored?.phone || prev.phone || activeUser.phone || '',
        addressLine1: stored?.addressLine1 ?? prev.addressLine1,
        addressLine2: stored?.addressLine2 ?? prev.addressLine2,
        city: stored?.city ?? prev.city,
        state: stored?.state ?? prev.state,
        pincode: stored?.pincode ?? prev.pincode,
      }));
    }
  }, [activeUser, savedAddresses.length, selectedSavedAddrId]);

  const handleSelectSavedAddress = (saved, idx) => {
    const addrId = saved.id || saved._id || `addr-${idx}`;
    setSelectedSavedAddrId(addrId);
    setAddress({
      fullName: saved.fullName || activeUser?.name || '',
      email: activeUser?.email || address.email || '',
      phone: saved.phone || activeUser?.phone || '',
      addressLine1: saved.addressLine1 || '',
      addressLine2: saved.addressLine2 || '',
      city: saved.city || 'Srinagar',
      state: saved.state || 'Jammu & Kashmir',
      pincode: saved.pincode || '190001',
    });
    setErrorMessage('');
  };

  const handleUseNewAddress = () => {
    setSelectedSavedAddrId('new');
    setAddress({
      fullName: activeUser?.name || '',
      email: activeUser?.email || '',
      phone: activeUser?.phone || '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: '',
      pincode: '',
    });
    setErrorMessage('');
  };

  const getFieldValidationError = (field, val) => {
    const value = String(val || '').trim();
    switch (field) {
      case 'fullName':
        return value ? '' : 'Full name is required.';
      case 'email':
        return value && value.includes('@') && value.includes('.')
          ? ''
          : 'Enter a valid email address.';
      case 'phone':
        return value.replace(/[^0-9]/g, '').length >= 10
          ? ''
          : 'Enter a valid 10-digit mobile number.';
      case 'addressLine1':
        return value ? '' : 'Street / house address is required.';
      case 'city':
        return value ? '' : 'City / town is required.';
      case 'state':
        return value ? '' : 'State is required.';
      case 'pincode':
        return value.replace(/[^0-9]/g, '').length === 6
          ? ''
          : 'Enter a valid 6-digit PIN code.';
      default:
        return '';
    }
  };

  const handleFieldChange = (field, value) => {
    setAddress((prev) => {
      const next = { ...prev, [field]: value };
      writeStoredCheckoutAddress(next);
      return next;
    });
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({
        ...prev,
        [field]: getFieldValidationError(field, value),
      }));
    }
  };

  const handleFieldBlur = (field) => {
    const err = getFieldValidationError(field, address[field]);
    setFieldErrors((prev) => ({ ...prev, [field]: err }));
  };

  const validateAddressStep = () => {
    setErrorMessage('');
    const fields = ['fullName', 'email', 'phone', 'addressLine1', 'city', 'state', 'pincode'];
    const nextErrors = {};
    let firstError = '';
    for (const f of fields) {
      const err = getFieldValidationError(f, address[f]);
      if (err) {
        nextErrors[f] = err;
        if (!firstError) firstError = err;
      }
    }
    setFieldErrors(nextErrors);
    if (firstError) {
      setErrorMessage(firstError);
      return false;
    }
    return true;
  };

  const handleContinueToPayment = async (e) => {
    e.preventDefault();
    if (!validateAddressStep()) {
      return;
    }

    if (!user) {
      setIsContinuingToPayment(true);
      try {
        await checkoutGuest({
          fullName: address.fullName,
          email: address.email,
          phone: address.phone,
          shippingAddress: address,
        });
      } finally {
        setIsContinuingToPayment(false);
      }
    }

    setCurrentStep(2);
  };

  const handlePlaceOrder = async () => {
    setErrorMessage('');
    setNoticeMessage('');

    if (!validateAddressStep()) {
      setCurrentStep(1);
      return;
    }

    if (!checkoutItems || checkoutItems.length === 0) {
      setErrorMessage('Your checkout parcel is empty. Please add a product first.');
      return;
    }

    setIsSubmitting(true);

    if (paymentMethod === 'COD') {
      try {
        const order = await submitOrderMutation({
          items: checkoutItems,
          shippingAddress: address,
          paymentMethod: 'COD',
          couponCode,
          source: checkoutSource,
        }).unwrap();

        if (order) {
          setCompletedOrder(order);
          handleCheckoutSuccess(order);
          setCurrentStep(3);
        }
      } catch (err) {
        console.error('COD order creation failed:', err);
        setErrorMessage(err?.data?.message || err?.message || 'Failed to place COD order. Please try again.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    try {
      const initRes = await initiateRazorpayOrder({
        items: checkoutItems,
        shippingAddress: address,
        couponCode,
        source: checkoutSource,
      }).unwrap();

      const rzpData = initRes?.data || initRes;
      if (!rzpData || !rzpData.razorpayOrderId) {
        throw new Error('Backend failed to issue Razorpay order ID.');
      }

      const { temporaryOrderId, razorpayOrderId, amount, currency, keyId } = rzpData;

      const isScriptLoaded = await loadRazorpayScript();
      if (!isScriptLoaded || !window.Razorpay) {
        throw new Error('Razorpay Checkout SDK failed to load. Please check your network connection.');
      }

      const options = {
        key: keyId || appConfig.razorpay.keyId,
        amount,
        currency: currency || 'INR',
        name: 'KashBites',
        description:
          checkoutSource === 'buy_now'
            ? `Express Checkout · ${checkoutItems[0]?.name || 'Direct Harvest'}`
            : `KashBites Order · ${checkoutItems.length} Harvest Products`,
        image: '/assets/aistudio/WhatsApp_Image_2026-11-03_at_6.27.20_PM__1__737dbd41.webp',
        order_id: razorpayOrderId,
        prefill: {
          name: address.fullName,
          email: address.email,
          contact: address.phone,
        },
        notes: {
          temporaryOrderId,
          checkoutSource,
        },
        theme: {
          color: '#0f382c',
        },
        handler: async function (response) {
          setIsSubmitting(true);
          try {
            const verifyRes = await verifyRazorpayPayment({
              temporaryOrderId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            }).unwrap();

            const confirmedOrder = verifyRes?.order || verifyRes?.data?.order || verifyRes;
            setCompletedOrder(confirmedOrder);
            handleCheckoutSuccess(confirmedOrder);
            setCurrentStep(3);
          } catch (verifyErr) {
            console.error('Payment verification error:', verifyErr);
            setErrorMessage(
              verifyErr?.data?.message ||
                verifyErr?.message ||
                'Payment verification failed. If your account was debited, your order will automatically confirm within a few minutes.'
            );
          } finally {
            setIsSubmitting(false);
          }
        },
        modal: {
          ondismiss: async function () {
            setIsSubmitting(false);
            setNoticeMessage('Payment checkout was dismissed. Your selected parcel remains saved; you can retry anytime.');
            try {
              await cancelTemporaryOrder({
                temporaryOrderId,
                reason: 'Customer closed Razorpay popup',
              }).unwrap();
            } catch {
              // Non-blocking cleanup
            }
          },
        },
      };

      const rzpInstance = new window.Razorpay(options);
      rzpInstance.on('payment.failed', function (failResp) {
        setIsSubmitting(false);
        const reason = failResp?.error?.description || failResp?.error?.reason || 'Payment was declined by the bank.';
        setErrorMessage(`Payment Unsuccessful: ${reason}. Please retry or choose another payment method.`);
      });

      rzpInstance.open();
    } catch (err) {
      console.error('Razorpay checkout initiation error:', err);
      setErrorMessage(err?.data?.message || err?.message || 'Failed to initialize online payment. Please try again.');
      setIsSubmitting(false);
    }
  };

  if ((!checkoutItems || checkoutItems.length === 0) && !completedOrder) {
    return (
      <div className="bg-brand-canvas min-h-[70vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white rounded-2xl border border-brand-sand p-8 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 mx-auto rounded-full bg-brand-emerald-tint flex items-center justify-center text-brand-emerald">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <h1 className="font-serif-brand text-2xl font-bold text-brand-text-display">
            Your Checkout Parcel is Empty
          </h1>
          <p className="text-xs text-brand-text-muted">
            Add freshly harvested Kashmiri dry fruits to your cart or choose Express Checkout on any product.
          </p>
          <Button
            variant="primary"
            size="md"
            leftIcon={<ShoppingBag className="w-4 h-4" />}
            onClick={() => navigate('/catalog')}
          >
            Browse Harvest Catalog
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-brand-canvas min-h-screen pb-16">
      {/* Top Bar */}
      <div className="bg-white border-b border-brand-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
          <Button
            variant="ghost"
            size="xs"
            onClick={() => navigate(-1)}
            leftIcon={<ChevronLeft className="w-4 h-4 text-brand-emerald" />}
            className="!px-0 font-bold"
          >
            Back
          </Button>
          <div className="flex items-center gap-2">
            <Badge variant={checkoutSource === 'buy_now' ? 'gold' : 'origin'} size="sm">
              {checkoutSource === 'buy_now' ? 'Express Checkout' : 'Cart Checkout'}
            </Badge>
            <span className="text-[11px] font-semibold text-brand-text-subtle hidden sm:inline">
              Direct from Srinagar
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="mb-6">
          <h1 className="font-serif-brand text-2xl sm:text-3xl font-bold text-brand-text-display">
            {currentStep === 3 ? 'Order Confirmed' : 'Secure Checkout'}
          </h1>
          <p className="text-xs text-brand-text-muted mt-1">
            {checkoutSource === 'buy_now'
              ? 'Instant single-product checkout — your existing cart items remain untouched.'
              : 'Hand-harvested in Kashmir, cold-packed & air-couriered to your doorstep.'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Mobile Collapsible Order Summary */}
          {currentStep !== 3 && (
            <div className="lg:hidden bg-white rounded-2xl border border-brand-sand overflow-hidden shadow-2xs">
              <button
                type="button"
                onClick={() => setShowMobileSummary(!showMobileSummary)}
                className="w-full px-4 py-3.5 flex items-center justify-between text-xs font-bold text-brand-text-display cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-brand-emerald" />
                  <span>
                    {showMobileSummary ? 'Hide Order Summary' : 'Show Order Summary'} ({checkoutItems.length})
                  </span>
                </span>
                <span className="font-mono text-sm text-brand-emerald">₹{payableTotal}</span>
              </button>
              {showMobileSummary && (
                <div className="px-4 pb-4 pt-2 border-t border-brand-sand space-y-2.5 text-xs">
                  {checkoutItems.map((item, idx) => (
                    <div key={idx} className="flex justify-between gap-2">
                      <span className="text-brand-text-muted truncate">
                        {item.quantity}x {item.name} ({item.weight})
                      </span>
                      <span className="font-mono font-semibold text-brand-text-display shrink-0">
                        ₹{Number(item.price) * Number(item.quantity)}
                      </span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-brand-sand flex justify-between text-brand-text-muted">
                    <span>Shipping:</span>
                    <span className="font-mono font-bold text-brand-emerald">
                      {checkoutShippingFee === 0 ? 'FREE' : `₹${checkoutShippingFee}`}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* LEFT: Stepper & Active Stage */}
          <div className={currentStep === 3 ? 'lg:col-span-12 space-y-6' : 'lg:col-span-8 space-y-6'}>
            {/* Stepper Progress Bar */}
            <div className="bg-white rounded-2xl border border-brand-sand p-3 sm:p-5 shadow-xs">
              <div className="grid grid-cols-3 gap-2 sm:gap-4">
                {STEPS.map((step) => {
                  const isDone = currentStep > step.id;
                  const isActive = currentStep === step.id;
                  const canJumpBack = step.id === 1 && currentStep === 2;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      disabled={!canJumpBack}
                      onClick={() => canJumpBack && setCurrentStep(1)}
                      className={`flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-left gap-1.5 sm:gap-2.5 p-2 sm:p-2.5 rounded-xl border transition-all ${
                        isActive
                          ? 'border-brand-emerald bg-brand-emerald-tint/60'
                          : isDone
                          ? 'border-brand-emerald/30 bg-white hover:bg-brand-canvas cursor-pointer'
                          : 'border-brand-sand/60 bg-brand-canvas/40 opacity-60 cursor-default'
                      }`}
                    >
                      <div
                        className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-[11px] sm:text-xs font-bold shrink-0 ${
                          isDone
                            ? 'bg-brand-emerald text-white'
                            : isActive
                            ? 'bg-brand-emerald text-brand-gold'
                            : 'bg-brand-sand text-brand-text-muted'
                        }`}
                      >
                        {isDone ? <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : step.id}
                      </div>
                      <div className="min-w-0 w-full">
                        <div className="text-[11px] sm:text-xs font-bold text-brand-text-display leading-tight">
                          <span className="sm:hidden">{step.shortTitle}</span>
                          <span className="hidden sm:inline">{step.title}</span>
                        </div>
                        <div className="text-[10px] text-brand-text-muted truncate hidden sm:block">
                          {step.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {errorMessage && <Alert variant="error" message={errorMessage} />}
            {noticeMessage && <Alert variant="info" message={noticeMessage} />}

            {/* STAGE 1: ADDRESS & DETAILS */}
            {currentStep === 1 && (
              <form
                onSubmit={handleContinueToPayment}
                className="bg-white rounded-2xl border border-brand-sand p-4 sm:p-6 shadow-xs space-y-5 sm:space-y-6"
              >
                <div className="flex items-start sm:items-center justify-between gap-3 border-b border-brand-sand pb-3">
                  <div>
                    <h2 className="font-serif-brand text-lg sm:text-xl font-bold text-brand-text-display">
                      1. Delivery Address &amp; Contact Details
                    </h2>
                    <p className="text-xs text-brand-text-muted">
                      {user ? 'Select a saved address or enter a new delivery destination.' : 'Guest checkout enabled — no password required.'}
                    </p>
                  </div>
                  <MapPin className="w-5 h-5 text-brand-emerald shrink-0" />
                </div>

                {/* Saved Addresses Selector (fetched live for logged-in user) */}
                {activeUser && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-brand-text-muted">
                        Saved Addresses ({savedAddresses.length})
                      </span>
                      <button
                        type="button"
                        onClick={handleUseNewAddress}
                        className="inline-flex items-center gap-1 text-xs font-bold text-brand-emerald hover:underline cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add New Address</span>
                      </button>
                    </div>
                    {isFetchingUser && savedAddresses.length === 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="h-20 rounded-xl bg-brand-sand/40 animate-pulse" />
                        <div className="h-20 rounded-xl bg-brand-sand/40 animate-pulse" />
                      </div>
                    ) : savedAddresses.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {savedAddresses.map((saved, idx) => {
                          const addrId = saved.id || saved._id || `addr-${idx}`;
                          const isSelected = selectedSavedAddrId === addrId;
                          return (
                            <button
                              key={addrId}
                              type="button"
                              onClick={() => handleSelectSavedAddress(saved, idx)}
                              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                                isSelected
                                  ? 'border-brand-emerald bg-brand-emerald-tint/50 ring-1 ring-brand-emerald'
                                  : 'border-brand-sand hover:bg-brand-canvas'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-xs font-bold text-brand-text-display">
                                  {saved.label || 'Delivery Address'}
                                </span>
                                {saved.isDefault && (
                                  <Badge variant="origin" size="sm">
                                    Default
                                  </Badge>
                                )}
                              </div>
                              <p className="text-[11px] text-brand-text-display font-medium truncate">
                                {saved.fullName} · {saved.phone}
                              </p>
                              <p className="text-[11px] text-brand-text-muted line-clamp-2 mt-0.5">
                                {saved.addressLine1}
                                {saved.addressLine2 ? `, ${saved.addressLine2}` : ''}, {saved.city}, {saved.state} - {saved.pincode}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-brand-text-muted">
                        No saved addresses found yet. Enter your delivery details below.
                      </p>
                    )}
                  </div>
                )}

                {/* Address Form Fields — only shown for guests, users without saved addresses, or when adding a new address */}
                {(!activeUser || (!isFetchingUser && savedAddresses.length === 0) || selectedSavedAddrId === 'new') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Full Name"
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={address.fullName}
                    error={fieldErrors.fullName}
                    onChange={(e) => handleFieldChange('fullName', e.target.value)}
                    onBlur={() => handleFieldBlur('fullName')}
                  />

                  <Input
                    label="Phone Number (for SMS & tracking)"
                    type="tel"
                    required
                    placeholder="e.g. 9876543210"
                    value={address.phone}
                    error={fieldErrors.phone}
                    onChange={(e) => handleFieldChange('phone', e.target.value)}
                    onBlur={() => handleFieldBlur('phone')}
                  />

                  <div className="sm:col-span-2">
                    <Input
                      label="Email Address (for invoice & digital receipt)"
                      type="email"
                      required
                      placeholder="e.g. rahul.sharma@example.com"
                      value={address.email}
                      error={fieldErrors.email}
                      onChange={(e) => handleFieldChange('email', e.target.value)}
                      onBlur={() => handleFieldBlur('email')}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <Input
                      label="Flat / House No. / Street Address"
                      type="text"
                      required
                      placeholder="House/Apartment, Street name, Locality"
                      value={address.addressLine1}
                      error={fieldErrors.addressLine1}
                      onChange={(e) => handleFieldChange('addressLine1', e.target.value)}
                      onBlur={() => handleFieldBlur('addressLine1')}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <Input
                      label="Apartment, Suite, Landmark (Optional)"
                      type="text"
                      placeholder="e.g. Near Dal Gate, Behind Police Station"
                      value={address.addressLine2}
                      onChange={(e) => handleFieldChange('addressLine2', e.target.value)}
                    />
                  </div>

                  <Input
                    label="City / Town"
                    type="text"
                    required
                    placeholder="e.g. New Delhi, Mumbai, Srinagar"
                    value={address.city}
                    error={fieldErrors.city}
                    onChange={(e) => handleFieldChange('city', e.target.value)}
                    onBlur={() => handleFieldBlur('city')}
                  />

                  <Input
                    label="State"
                    type="text"
                    required
                    placeholder="e.g. Jammu & Kashmir, Delhi, Maharashtra"
                    value={address.state}
                    error={fieldErrors.state}
                    onChange={(e) => handleFieldChange('state', e.target.value)}
                    onBlur={() => handleFieldBlur('state')}
                  />

                  <div className="sm:col-span-2">
                    <Input
                      label="6-Digit PIN Code"
                      type="text"
                      required
                      maxLength={6}
                      placeholder="e.g. 190001"
                      value={address.pincode}
                      error={fieldErrors.pincode}
                      onChange={(e) =>
                        handleFieldChange('pincode', e.target.value.replace(/[^0-9]/g, ''))
                      }
                      onBlur={() => handleFieldBlur('pincode')}
                    />
                  </div>
                </div>
                )}

                <div className="pt-4 border-t border-brand-sand flex justify-end">
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={isContinuingToPayment}
                    className="w-full sm:w-auto btn-gloss"
                    rightIcon={<ArrowRight className="w-4 h-4" />}
                  >
                    {isContinuingToPayment ? 'Continuing...' : 'Continue to Payment'}
                  </Button>
                </div>
              </form>
            )}

            {/* STAGE 2: PAYMENT METHOD & PAY */}
            {currentStep === 2 && (
              <div className="bg-white rounded-2xl border border-brand-sand p-5 sm:p-6 shadow-xs space-y-6">
                <div className="flex items-center justify-between border-b border-brand-sand pb-3">
                  <div>
                    <h2 className="font-serif-brand text-xl font-bold text-brand-text-display">
                      2. Select Payment Method &amp; Pay
                    </h2>
                    <p className="text-xs text-brand-text-muted">
                      Delivering to {address.fullName} · {address.addressLine1}, {address.city} - {address.pincode}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('ONLINE')}
                    className={`p-4 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      paymentMethod === 'ONLINE'
                        ? 'border-brand-emerald bg-brand-emerald-tint ring-2 ring-brand-emerald shadow-xs'
                        : 'border-brand-sand bg-white hover:bg-brand-canvas'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-brand-emerald" />
                        <span className="font-bold text-sm text-brand-text-display">
                          Online Payment (Razorpay)
                        </span>
                      </div>
                      <span className="badge-shine-wiggle text-[10px] bg-brand-emerald-darker text-white border border-brand-gold/60 font-extrabold px-2.5 py-0.5 rounded-full shadow-sm">
                        5% Discount
                      </span>
                    </div>
                    <p className="text-xs text-brand-text-muted leading-relaxed">
                      UPI (GPay, PhonePe, Paytm), Debit/Credit Cards, NetBanking &amp; Wallets.
                    </p>
                    <div className="flex items-center gap-2 mt-3 pt-2 border-t border-brand-sand-subtle text-[11px] text-brand-emerald font-semibold">
                      <QrCode className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Pay online for an instant 5% discount{potentialOnlineDiscount > 0 ? ` (Save ₹${potentialOnlineDiscount})` : ''}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('COD')}
                    className={`p-4 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      paymentMethod === 'COD'
                        ? 'border-brand-emerald bg-brand-emerald-tint ring-2 ring-brand-emerald shadow-xs'
                        : 'border-brand-sand bg-white hover:bg-brand-canvas'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Banknote className="w-5 h-5 text-brand-emerald" />
                      <span className="font-bold text-sm text-brand-text-display">
                        Cash on Delivery (COD)
                      </span>
                    </div>
                    <p className="text-xs text-brand-text-muted leading-relaxed">
                      Inspect the Kashmiri authenticity seal before paying cash or UPI to the courier.
                    </p>
                    <div className="flex items-center gap-2 mt-3 pt-2 border-t border-brand-sand-subtle text-[11px] text-brand-text-muted">
                      <Truck className="w-3.5 h-3.5 text-brand-gold shrink-0" /> Standard pricing (no 5% online discount)
                    </div>
                  </button>
                </div>

                <div className="pt-4 border-t border-brand-sand flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    className="w-full sm:w-auto"
                    leftIcon={<ChevronLeft className="w-4 h-4" />}
                    onClick={() => setCurrentStep(1)}
                    disabled={isSubmitting}
                  >
                    Edit Address
                  </Button>

                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    className="w-full sm:w-auto btn-gloss"
                    disabled={isSubmitting || checkoutItems.length === 0}
                    loading={isSubmitting}
                    leftIcon={
                      paymentMethod === 'ONLINE' ? (
                        <Lock className="w-4 h-4 text-brand-gold" />
                      ) : (
                        <ShieldCheck className="w-4 h-4 text-brand-gold" />
                      )
                    }
                    onClick={handlePlaceOrder}
                  >
                    {isSubmitting
                      ? 'Processing Secure Checkout...'
                      : paymentMethod === 'ONLINE'
                      ? `Pay Now via Razorpay · ₹${payableTotal}`
                      : `Confirm Cash on Delivery · ₹${payableTotal}`}
                  </Button>
                </div>
              </div>
            )}

            {/* STAGE 3: ORDER CONFIRMATION */}
            {currentStep === 3 && completedOrder && (
              <>
                <RaisinConfetti />
                <div className="w-full bg-white rounded-2xl border border-brand-sand p-6 sm:p-8 shadow-sm space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-brand-sand">
                  <div className="flex items-start sm:items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-brand-emerald-tint flex items-center justify-center text-brand-emerald shrink-0">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <div>
                      <Badge
                        variant={completedOrder.paymentStatus === 'Paid' ? 'origin' : 'gold'}
                        className="mb-1.5"
                      >
                        {completedOrder.paymentStatus === 'Paid'
                          ? 'Payment Verified via Razorpay (Paid)'
                          : 'Payment Pending on Delivery (COD)'}
                      </Badge>
                      <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold text-brand-text-display">
                        Thank you, {completedOrder.shippingAddress?.fullName || 'Customer'}!
                      </h2>
                      <p className="text-xs text-brand-text-muted mt-0.5">
                        Your order{' '}
                        <strong className="font-mono text-brand-emerald text-sm">
                          {completedOrder.orderNumber}
                        </strong>{' '}
                        has been scheduled for Srinagar cold-packing.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    {outletContext.openTracking && (
                      <Button
                        variant="outline"
                        size="md"
                        leftIcon={<Truck className="w-4 h-4" />}
                        onClick={() => outletContext.openTracking(completedOrder.orderNumber)}
                      >
                        Track Order
                      </Button>
                    )}
                    <Button
                      variant="primary"
                      size="md"
                      leftIcon={<ShoppingBag className="w-4 h-4" />}
                      onClick={() => navigate('/catalog')}
                    >
                      Continue Shopping
                    </Button>
                  </div>
                </div>

                {/* Two-column Details & Receipt */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-5 bg-brand-canvas/40 p-5 rounded-xl border border-brand-sand text-xs space-y-4">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-brand-text-subtle font-bold block mb-1">
                        Delivery Destination
                      </span>
                      <p className="font-bold text-brand-text-display text-sm">
                        {completedOrder.shippingAddress?.fullName}
                      </p>
                      <p className="text-brand-emerald font-semibold mt-0.5">
                        {completedOrder.shippingAddress?.addressLine1}
                        {completedOrder.shippingAddress?.addressLine2
                          ? `, ${completedOrder.shippingAddress.addressLine2}`
                          : ''}
                      </p>
                      <p className="text-brand-text-muted">
                        {completedOrder.shippingAddress?.city}, {completedOrder.shippingAddress?.state} -{' '}
                        <strong>{completedOrder.shippingAddress?.pincode}</strong>
                      </p>
                      <p className="text-brand-text-subtle mt-1.5">
                        {completedOrder.shippingAddress?.phone} · {completedOrder.shippingAddress?.email}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-brand-sand flex items-center justify-between">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-brand-text-subtle font-bold block">
                          Payment Method
                        </span>
                        <strong className="text-brand-text-display">
                          {completedOrder.paymentMethod === 'ONLINE'
                            ? 'Online (Razorpay)'
                            : 'Cash on Delivery (COD)'}
                        </strong>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] uppercase tracking-wider text-brand-text-subtle font-bold block">
                          Order Status
                        </span>
                        <strong className="text-brand-emerald">
                          {completedOrder.orderStatus || 'Confirmed'}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7 bg-brand-canvas/40 p-5 rounded-xl border border-brand-sand text-xs space-y-3">
                    <span className="text-[10px] uppercase tracking-wider text-brand-text-subtle font-bold block">
                      Items in Your Harvest Parcel
                    </span>

                    {Array.isArray(completedOrder.items) && completedOrder.items.length > 0 && (
                      <div className="divide-y divide-brand-sand">
                        {completedOrder.items.map((item, idx) => (
                          <div key={idx} className="py-2.5 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              {item.image && (
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  className="w-10 h-10 rounded-lg object-cover border border-brand-sand shrink-0"
                                />
                              )}
                              <div className="min-w-0">
                                <p className="font-semibold text-brand-text-display truncate">
                                  {item.name}
                                </p>
                                <p className="text-[11px] text-brand-text-muted">
                                  {item.quantity}x · {item.weight}
                                </p>
                              </div>
                            </div>
                            <span className="font-mono font-bold text-brand-emerald shrink-0">
                              ₹{Number(item.price) * Number(item.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="pt-3 border-t border-brand-sand space-y-1.5">
                      <div className="flex justify-between text-brand-text-muted">
                        <span>Subtotal:</span>
                        <span className="font-mono text-brand-text-display">
                          ₹{completedOrder.subtotal ?? completedOrder.total}
                        </span>
                      </div>
                      {Number(completedOrder.discount || 0) > 0 && (
                        <div className="flex justify-between text-brand-emerald font-semibold">
                          <span>Harvest Privilege Discount:</span>
                          <span className="font-mono">-₹{completedOrder.discount}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-brand-text-muted">
                        <span>Standard Shipping:</span>
                        <span className="font-mono text-brand-emerald font-bold">
                          {Number(completedOrder.shippingFee || 0) === 0
                            ? 'FREE'
                            : `₹${completedOrder.shippingFee}`}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-brand-sand flex justify-between items-center text-sm font-bold text-brand-text-display">
                        <span>Total Amount:</span>
                        <span className="font-mono text-lg text-brand-emerald">
                          ₹{completedOrder.total}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              </>
            )}
          </div>

          {/* RIGHT: Order Summary Sidebar (Steps 1 & 2) */}
          {currentStep !== 3 && (
            <div className="lg:col-span-4 lg:sticky lg:top-24">
              <div className="bg-white rounded-2xl border border-brand-sand p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-brand-sand">
                  <h3 className="font-serif-brand text-lg font-bold text-brand-text-display">
                    Order Summary
                  </h3>
                  <span className="text-xs font-semibold text-brand-text-muted">
                    {checkoutItems.length} {checkoutItems.length === 1 ? 'item' : 'items'}
                  </span>
                </div>

                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  {checkoutItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 text-xs">
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-12 h-12 rounded-lg object-cover border border-brand-sand shrink-0"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-brand-text-display truncate">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-brand-text-muted">
                          {item.quantity}x · {item.weight}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        {item.originalPrice && item.originalPrice > item.price && (
                          <div className="font-mono text-[10px] text-brand-text-subtle line-through">
                            ₹{Number(item.originalPrice) * Number(item.quantity)}
                          </div>
                        )}
                        <div className="font-mono font-bold text-brand-emerald">
                          ₹{Number(item.price) * Number(item.quantity)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-brand-sand space-y-2">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-brand-text-muted flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-brand-emerald" />
                    <span>Coupon Code</span>
                  </label>

                  {couponCode ? (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-brand-emerald-tint/60 border border-brand-emerald/30 text-xs">
                      <div className="min-w-0">
                        <span className="font-mono font-bold text-brand-emerald">{couponCode}</span>
                        <span className="text-brand-text-muted ml-1.5">applied</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          removeCoupon();
                          setCouponInput('');
                          setCouponError('');
                          setCouponSuccess('');
                        }}
                        aria-label="Remove coupon"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:underline cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => {
                          setCouponInput(e.target.value.toUpperCase());
                          if (couponError) setCouponError('');
                        }}
                        onKeyDown={async (e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (!couponInput.trim() || couponLoading) return;
                            setCouponLoading(true);
                            setCouponError('');
                            setCouponSuccess('');
                            const res = await applyCoupon(couponInput.trim(), {
                              email: address.email || activeUser?.email,
                              phone: address.phone || activeUser?.phone,
                            });
                            setCouponLoading(false);
                            if (res?.success) {
                              setCouponSuccess(`Coupon ${res.coupon?.code || couponInput.trim()} applied!`);
                            } else {
                              setCouponError(res?.message || 'Invalid coupon code.');
                            }
                          }
                        }}
                        placeholder="Enter code (e.g. FIRST10)"
                        className="flex-1 min-w-0 text-xs uppercase font-mono px-3 py-2 rounded-xl border border-brand-sand bg-brand-canvas focus:outline-none focus:border-brand-emerald"
                      />
                      <button
                        type="button"
                        disabled={couponLoading || !couponInput.trim()}
                        onClick={async () => {
                          setCouponLoading(true);
                          setCouponError('');
                          setCouponSuccess('');
                          const res = await applyCoupon(couponInput.trim(), {
                            email: address.email || activeUser?.email,
                            phone: address.phone || activeUser?.phone,
                          });
                          setCouponLoading(false);
                          if (res?.success) {
                            setCouponSuccess(`Coupon ${res.coupon?.code || couponInput.trim()} applied!`);
                          } else {
                            setCouponError(res?.message || 'Invalid coupon code.');
                          }
                        }}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-brand-emerald text-white hover:bg-brand-emerald-dark disabled:opacity-50 transition-colors cursor-pointer inline-flex items-center gap-1.5 shrink-0"
                      >
                        {couponLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        Apply
                      </button>
                    </div>
                  )}

                  {couponError && (
                    <p className="text-[11px] text-red-600 font-medium">{couponError}</p>
                  )}
                  {couponSuccess && !couponError && (
                    <p className="text-[11px] text-brand-emerald font-medium">{couponSuccess}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-brand-sand space-y-2 text-xs">
                  <div className="flex justify-between text-brand-text-muted">
                    <span>Subtotal:</span>
                    <span className="font-mono text-brand-text-display">₹{checkoutSubtotal}</span>
                  </div>

                  {checkoutDiscount > 0 && (
                    <div className="flex justify-between text-brand-emerald font-semibold">
                      <span>Harvest Privilege Discount:</span>
                      <span className="font-mono">-₹{checkoutDiscount}</span>
                    </div>
                  )}

                  {onlineDiscount > 0 && (
                    <div className="flex justify-between text-brand-emerald font-semibold">
                      <span>Online Payment Discount (5%):</span>
                      <span className="font-mono">-₹{onlineDiscount}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-brand-text-muted">
                    <span>Standard Shipping:</span>
                    <span className="font-mono text-brand-emerald font-bold">
                      {checkoutShippingFee === 0 ? 'FREE' : `₹${checkoutShippingFee}`}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-brand-sand flex justify-between items-center text-sm font-bold text-brand-text-display">
                    <span>Total Payable:</span>
                    <span className="font-mono text-lg text-brand-emerald">₹{payableTotal}</span>
                  </div>
                </div>

                <p className="text-[11px] text-center text-brand-text-muted pt-1">
                  100% Himalayan Authenticity Guarantee · Standard Shipping from Srinagar
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
