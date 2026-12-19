import mongoose, { Schema } from 'mongoose';

const OrderSchema = new Schema({
    orderNumber: { type: String, required: true, unique: true },
    items: [
        {
            productId: { type: String, required: true },
            name: { type: String, required: true },
            weight: { type: String, required: true },
            price: { type: Number, required: true },
            quantity: { type: Number, required: true },
            image: { type: String, required: true },
        },
    ],
    shippingAddress: {
        fullName: { type: String, required: true },
        phone: { type: String, required: true },
        email: { type: String },
        addressLine1: { type: String, required: true },
        addressLine2: { type: String },
        city: { type: String, required: true },
        state: { type: String, required: true },
        pincode: { type: String, required: true },
    },
    customerId: { type: String },
    couponCode: { type: String, uppercase: true, default: '' },
    customerEmail: { type: String },
    customerPhone: { type: String },
    paymentMethod: { type: String, enum: ['COD', 'UPI', 'CARD', 'ONLINE'], default: 'COD' },
    paymentStatus: { type: String, enum: ['Pending', 'Paid', 'Processing', 'Refunded', 'Failed'], default: 'Pending' },
    orderStatus: {
        type: String,
        enum: ['Confirmed', 'Srinagar Cold-Packing', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'],
        default: 'Confirmed',
    },
    trackingNumber: { type: String },
    courierName: { type: String },
    webhookSynced: { type: Boolean, default: false },
    rehbarpostSynced: { type: Boolean, default: false },
    rehbarpostOrderId: { type: String },
    rehbarpostSyncError: { type: String },
    rehbarpostSyncedAt: { type: String },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String },
    temporaryOrderId: { type: String },
    checkoutSource: { type: String, enum: ['cart', 'buy_now'], default: 'cart' },
    statusHistory: [
        {
            status: { type: String },
            note: { type: String },
            updatedBy: { type: String },
            timestamp: { type: String },
        },
    ],
    subtotal: { type: Number, required: true },
    shippingFee: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    onlineDiscount: { type: Number, default: 0 },
    total: { type: Number, required: true },
}, { timestamps: true });

export const Order = mongoose.models.Order || mongoose.model('Order', OrderSchema);

export default Order;
