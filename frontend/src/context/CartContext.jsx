import React, { createContext, useContext, useState, useEffect } from 'react';
import { useValidateCouponMutation } from '../services/orders.api.js';
import { trackAddToCart } from '../helpers/analytics.js';
import { useSettings } from './SettingsContext.jsx';

const CartContext = createContext(undefined);

export const CartProvider = ({ children }) => {
    const [validateCouponMutation] = useValidateCouponMutation();
    const { settings } = useSettings();
    const freeShippingThreshold = Number(settings?.freeShippingThreshold ?? 999);
    const standardShippingFee = Number(settings?.standardShippingFee ?? 60);
    const [items, setItems] = useState(() => {
        try {
            const saved = localStorage.getItem('kashbites_cart');
            return saved ? JSON.parse(saved) : [];
        } catch {
            return [];
        }
    });
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
    const [checkoutSource, setCheckoutSource] = useState(() => {
        try {
            return sessionStorage.getItem('kashbites_checkout_source') || 'cart';
        } catch {
            return 'cart';
        }
    }); // 'cart' | 'buy_now'
    const [buyNowItem, setBuyNowItem] = useState(() => {
        try {
            const saved = sessionStorage.getItem('kashbites_buy_now_item');
            return saved ? JSON.parse(saved) : null;
        } catch {
            return null;
        }
    });
    const [couponCode, setCouponCode] = useState('');
    const [discountPercent, setDiscountPercent] = useState(0);
    const [flatDiscount, setFlatDiscount] = useState(0);
    const [maxDiscountAmount, setMaxDiscountAmount] = useState(null);

    useEffect(() => {
        try {
            localStorage.setItem('kashbites_cart', JSON.stringify(items));
        } catch (e) {
            console.warn('LocalStorage error:', e);
        }
    }, [items]);

    useEffect(() => {
        try {
            sessionStorage.setItem('kashbites_checkout_source', checkoutSource);
            if (buyNowItem) {
                sessionStorage.setItem('kashbites_buy_now_item', JSON.stringify(buyNowItem));
            } else {
                sessionStorage.removeItem('kashbites_buy_now_item');
            }
        } catch {
            // ignore sessionStorage errors
        }
    }, [checkoutSource, buyNowItem]);

    const addToCart = (product, weight, quantity = 1) => {
        const selectedWeightObj = weight
            ? product.netWeights?.find((w) => w.weight === weight) || product.netWeights?.[0]
            : product.netWeights?.[0];
        const chosenWeight = selectedWeightObj ? selectedWeightObj.weight : '500g';
        const chosenPrice = selectedWeightObj ? selectedWeightObj.price : product.price;

        setItems((prev) => {
            const existingIndex = prev.findIndex((item) => item.productId === product._id && item.weight === chosenWeight);
            if (existingIndex > -1) {
                const next = [...prev];
                next[existingIndex] = {
                    ...next[existingIndex],
                    quantity: next[existingIndex].quantity + quantity,
                };
                return next;
            }
            return [
                ...prev,
                {
                    productId: product._id,
                    name: product.name,
                    price: chosenPrice,
                    weight: chosenWeight,
                    quantity,
                    image:
                (Array.isArray(selectedWeightObj?.images) && selectedWeightObj.images[0]) ||
                product.primaryImage ||
                (product.images && product.images[0]),
                    slug: product.slug,
                },
            ];
        });
        setIsCartOpen(true);
        trackAddToCart({
            id: product._id,
            name: product.name,
            variant: chosenWeight,
            price: chosenPrice,
            quantity,
        });
    };

    const addPurchaseVariantToCart = (parentProduct, variant, quantity = 1) => {
        if (!parentProduct || !variant) return;
        const variantId = String(variant._id || variant.name);
        const comboWeight = variant.linkedProducts?.length
            ? `${variant.linkedProducts.length} ${variant.linkedProducts.length === 1 ? 'Item' : 'Items'} Combo`
            : 'Combo';

        setItems((prev) => {
            const existingIndex = prev.findIndex(
                (item) => item.purchaseVariantId === variantId && item.parentProductId === parentProduct._id
            );
            if (existingIndex > -1) {
                const next = [...prev];
                next[existingIndex] = {
                    ...next[existingIndex],
                    quantity: next[existingIndex].quantity + quantity,
                };
                return next;
            }
            return [
                ...prev,
                {
                    productId: variantId,
                    purchaseVariantId: variantId,
                    parentProductId: parentProduct._id,
                    name: variant.name,
                    price: Number(variant.discountedPrice ?? variant.originalPrice ?? 0),
                    originalPrice: Number(variant.originalPrice ?? variant.discountedPrice ?? 0),
                    weight: comboWeight,
                    quantity,
                    image:
                        (Array.isArray(variant.images) && variant.images[0]) ||
                        variant.linkedProducts?.[0]?.image ||
                        parentProduct.primaryImage ||
                        (parentProduct.images && parentProduct.images[0]) ||
                        '',
                    slug: parentProduct.slug,
                    linkedProducts: variant.linkedProducts || [],
                },
            ];
        });
        setIsCartOpen(true);
        trackAddToCart({
            id: variantId,
            name: variant.name,
            variant: comboWeight,
            price: variant.discountedPrice ?? variant.originalPrice ?? 0,
            quantity,
        });
    };

    const updateQuantity = (productId, weight, quantity) => {
        if (quantity <= 0) {
            removeFromCart(productId, weight);
            return;
        }
        setItems((prev) =>
            prev.map((item) => {
                if (item.productId === productId && item.weight === weight) {
                    return { ...item, quantity };
                }
                return item;
            })
        );
    };

    const removeFromCart = (productId, weight) => {
        setItems((prev) => prev.filter((item) => !(item.productId === productId && item.weight === weight)));
    };

    const clearCart = () => {
        setItems([]);
    };

    const subtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);

    const applyCoupon = async (code, { email, phone } = {}) => {
        const trimmed = String(code || '').trim().toUpperCase();
        if (!trimmed) {
            return { success: false, message: 'Please enter a promo code.' };
        }
        const currentCheckoutSubtotal = checkoutSource === 'buy_now' && buyNowItem
            ? buyNowItem.price * buyNowItem.quantity
            : subtotal;

        try {
            const res = await validateCouponMutation({
                code: trimmed,
                subtotal: currentCheckoutSubtotal,
                email: email || undefined,
                phone: phone || undefined,
            }).unwrap();

            if (res.success && res.data) {
                setCouponCode(res.data.code);
                if (res.data.discountType === 'FLAT') {
                    setFlatDiscount(Number(res.data.discountValue));
                    setDiscountPercent(0);
                    setMaxDiscountAmount(null);
                } else {
                    setDiscountPercent(Number(res.data.discountValue) / 100);
                    setFlatDiscount(0);
                    setMaxDiscountAmount(
                        res.data.maxDiscountAmount ? Number(res.data.maxDiscountAmount) : null
                    );
                }
                return { success: true, coupon: res.data };
            }
            return { success: false, message: res?.message || 'Invalid coupon code.' };
        } catch (err) {
            return {
                success: false,
                message: err?.data?.message || err?.message || 'Invalid or expired promo code.',
            };
        }
    };

    const removeCoupon = () => {
        setCouponCode('');
        setDiscountPercent(0);
        setFlatDiscount(0);
        setMaxDiscountAmount(null);
    };

    const rawPercentDiscount = Math.round(subtotal * discountPercent);
    const cappedPercentDiscount = maxDiscountAmount
        ? Math.min(rawPercentDiscount, maxDiscountAmount)
        : rawPercentDiscount;
    const discount = flatDiscount > 0
        ? Math.min(flatDiscount, subtotal)
        : Math.min(cappedPercentDiscount, subtotal);

    const shippingFee = subtotal === 0 || subtotal >= freeShippingThreshold ? 0 : standardShippingFee;
    const total = Math.max(0, subtotal - discount + shippingFee);
    const totalItemsCount = items.reduce((acc, item) => acc + item.quantity, 0);

    /**
     * Buy Now flow:
     * Directly initiates independent checkout for single item WITHOUT touching the user's cart
     */
    const buyNow = (product, weight, quantity = 1) => {
        const selectedWeightObj = weight
            ? product.netWeights?.find((w) => w.weight === weight) || product.netWeights?.[0]
            : product.netWeights?.[0];
        const chosenWeight = selectedWeightObj ? selectedWeightObj.weight : '500g';
        const chosenPrice = selectedWeightObj ? selectedWeightObj.price : product.price;

        const singleItem = {
            productId: product._id,
            name: product.name,
            price: chosenPrice,
            weight: chosenWeight,
            quantity,
            image:
                (Array.isArray(selectedWeightObj?.images) && selectedWeightObj.images[0]) ||
                product.primaryImage ||
                (product.images && product.images[0]),
            slug: product.slug,
        };

        setBuyNowItem(singleItem);
        setCheckoutSource('buy_now');
        setIsCartOpen(false);
        setIsCheckoutOpen(true);
    };

    /**
     * Cart checkout entry point
     */
    const openCartCheckout = () => {
        setCheckoutSource('cart');
        setBuyNowItem(null);
        setIsCartOpen(false);
        setIsCheckoutOpen(true);
    };

    /**
     * Active items & pricing dynamically scoped to checkout source
     */
    const checkoutItems = checkoutSource === 'buy_now' && buyNowItem ? [buyNowItem] : items;
    const checkoutSubtotal = checkoutItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const rawCheckoutPercentDiscount = Math.round(checkoutSubtotal * discountPercent);
    const cappedCheckoutPercentDiscount = maxDiscountAmount
        ? Math.min(rawCheckoutPercentDiscount, maxDiscountAmount)
        : rawCheckoutPercentDiscount;
    const checkoutDiscount = flatDiscount > 0
        ? Math.min(flatDiscount, checkoutSubtotal)
        : Math.min(cappedCheckoutPercentDiscount, checkoutSubtotal);
    const checkoutShippingFee = checkoutSubtotal === 0 || checkoutSubtotal >= freeShippingThreshold ? 0 : standardShippingFee;
    const checkoutTotal = Math.max(0, checkoutSubtotal - checkoutDiscount + checkoutShippingFee);

    const closeCheckout = () => {
        setIsCheckoutOpen(false);
        setBuyNowItem(null);
        setCheckoutSource('cart');
    };

    const handleCheckoutSuccess = (order) => {
        if (checkoutSource === 'cart') {
            clearCart();
        }
        setBuyNowItem(null);
        setCheckoutSource('cart');
    };

    return (
        <CartContext.Provider
            value={{
                items,
                isCartOpen,
                setIsCartOpen,
                isCheckoutOpen,
                setIsCheckoutOpen,
                closeCheckout,
                openCartCheckout,
                checkoutSource,
                buyNowItem,
                checkoutItems,
                checkoutSubtotal,
                checkoutDiscount,
                checkoutShippingFee,
                checkoutTotal,
                handleCheckoutSuccess,
                addToCart,
                addPurchaseVariantToCart,
                updateQuantity,
                removeFromCart,
                clearCart,
                subtotal,
                discount,
                shippingFee,
                total,
                couponCode,
                applyCoupon,
                removeCoupon,
                totalItemsCount,
                buyNow,
            }}
        >
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => {
    const context = useContext(CartContext);
    if (!context) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
};

export default CartContext;
