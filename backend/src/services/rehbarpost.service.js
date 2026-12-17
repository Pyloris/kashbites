import mongoose from 'mongoose';
import { appConfig } from '../config/app-config.js';
import { Order } from '../database/models/orders.model.js';
import { ShippingConfig } from '../database/models/shipping-configs.model.js';
import { ordersStore, shippingConfigStore } from '../data/store.js';

let cachedWarehouseId = null;
let configHydratedFromDb = false;

const hydrateConfigFromDb = async () => {
    if (configHydratedFromDb || mongoose.connection.readyState !== 1) return;
    try {
        const doc = await ShippingConfig.findOne().sort({ updatedAt: -1 }).lean();
        if (doc) {
            if (doc.providerName !== undefined) shippingConfigStore.providerName = doc.providerName;
            if (doc.rehbarpostApiUrl !== undefined) shippingConfigStore.rehbarpostApiUrl = doc.rehbarpostApiUrl;
            if (doc.rehbarpostApiKey !== undefined) shippingConfigStore.rehbarpostApiKey = doc.rehbarpostApiKey;
            if (doc.rehbarpostWarehouseId !== undefined) shippingConfigStore.rehbarpostWarehouseId = doc.rehbarpostWarehouseId;
            if (doc.outboundWebhookUrl !== undefined) shippingConfigStore.outboundWebhookUrl = doc.outboundWebhookUrl;
            if (doc.secretToken !== undefined) shippingConfigStore.secretToken = doc.secretToken;
            if (doc.isEnabled !== undefined) shippingConfigStore.isEnabled = doc.isEnabled;
            if (doc.autoPushOnNewOrder !== undefined) shippingConfigStore.autoPushOnNewOrder = doc.autoPushOnNewOrder;
        }
        configHydratedFromDb = true;
    } catch {
        // Ignore hydration errors
    }
};

/**
 * Parses a weight string like "500g", "1kg", "250 g" into kilograms (number).
 */
const parseWeightToKg = (weightStr) => {
    if (!weightStr) return 0.5;
    const str = String(weightStr).trim().toLowerCase();
    const num = parseFloat(str);
    if (!Number.isFinite(num) || num <= 0) return 0.5;
    if (str.includes('kg')) return num;
    if (str.includes('g')) return Math.max(0.1, Number((num / 1000).toFixed(3)));
    return num;
};

/**
 * Maps RehbarPost order/shipment statuses to KashBites OrderStatus enum:
 * ['Confirmed', 'Srinagar Cold-Packing', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled']
 */
export const mapRehbarPostStatus = (rawStatus) => {
    const status = String(rawStatus || '').trim().toLowerCase();
    if (!status) return null;

    if (status.includes('deliver') && !status.includes('out') && !status.includes('undeliver') && !status.includes('rto')) {
        return 'Delivered';
    }
    if (status.includes('out for delivery') || status === 'ofd' || status.includes('out_for_delivery')) {
        return 'Out for Delivery';
    }
    if (
        status.includes('ship') ||
        status.includes('transit') ||
        status.includes('dispatch') ||
        status.includes('picked') ||
        status.includes('manifest') ||
        status.includes('awb')
    ) {
        return 'Shipped';
    }
    if (status.includes('pack') || status.includes('process') || status.includes('ready')) {
        return 'Srinagar Cold-Packing';
    }
    if (status.includes('cancel') || status.includes('rto')) {
        return 'Cancelled';
    }
    if (status.includes('confirm') || status.includes('new') || status.includes('pend') || status.includes('creat')) {
        return 'Confirmed';
    }
    return null;
};

const persistOrderFields = async (orderNumber, updates, statusHistoryEntry = null) => {
    const storeOrder = ordersStore.find(
        (o) => o.orderNumber === orderNumber || o.orderId === orderNumber
    );
    if (storeOrder) {
        Object.assign(storeOrder, updates);
        if (statusHistoryEntry) {
            if (!Array.isArray(storeOrder.statusHistory)) storeOrder.statusHistory = [];
            storeOrder.statusHistory.push(statusHistoryEntry);
        }
    }

    if (mongoose.connection.readyState === 1 && orderNumber) {
        const updateDoc = { $set: updates };
        if (statusHistoryEntry) {
            updateDoc.$push = { statusHistory: statusHistoryEntry };
        }
        await Order.updateOne({ orderNumber }, updateDoc).catch((err) =>
            console.warn(`[RehbarPost] DB update failed for ${orderNumber}:`, err.message)
        );
    }
};

export class RehbarPostService {
    static getCredentials() {
        return {
            apiUrl: String(shippingConfigStore.rehbarpostApiUrl || appConfig.REHBARPOST_API_URL || 'https://api.rehbarpost.com').trim(),
            apiKey: String(shippingConfigStore.rehbarpostApiKey || appConfig.REHBARPOST_API_KEY || '').trim(),
            warehouseId: String(shippingConfigStore.rehbarpostWarehouseId || appConfig.REHBARPOST_WAREHOUSE_ID || '').trim(),
        };
    }

    static isConfigured() {
        const { apiUrl, apiKey } = RehbarPostService.getCredentials();
        return Boolean(apiKey && apiUrl);
    }

    static async request(path, { method = 'GET', body = null, timeoutMs = 10000 } = {}) {
        await hydrateConfigFromDb();
        const { apiUrl, apiKey } = RehbarPostService.getCredentials();
        if (!apiKey || !apiUrl) {
            return { ok: false, skipped: true, status: 0, message: 'RehbarPost API Key is not configured in Admin > Shipping Webhooks' };
        }

        const baseUrl = apiUrl.replace(/\/+$/, '');
        const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), timeoutMs);

        try {
            const headers = {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            };

            const res = await fetch(url, {
                method,
                headers,
                body: body ? JSON.stringify(body) : undefined,
                signal: controller.signal,
            });
            clearTimeout(timeout);

            const text = await res.text();
            let data = null;
            try {
                data = text ? JSON.parse(text) : null;
            } catch {
                data = { raw: text };
            }

            return {
                ok: res.ok,
                skipped: false,
                status: res.status,
                data,
                message: data?.message || data?.error || (res.ok ? 'OK' : `HTTP ${res.status}`),
            };
        } catch (err) {
            clearTimeout(timeout);
            return {
                ok: false,
                skipped: false,
                status: 0,
                data: null,
                message: err?.message || 'Network error calling RehbarPost API',
            };
        }
    }

    static async getDefaultWarehouseId() {
        await hydrateConfigFromDb();
        const { warehouseId } = RehbarPostService.getCredentials();
        if (warehouseId) {
            return warehouseId;
        }
        if (cachedWarehouseId) {
            return cachedWarehouseId;
        }

        const res = await RehbarPostService.request('/operations/external/warehouse/bulk');
        if (res.ok && res.data) {
            const list = Array.isArray(res.data)
                ? res.data
                : Array.isArray(res.data.data)
                  ? res.data.data
                  : Array.isArray(res.data.warehouses)
                    ? res.data.warehouses
                    : [];
            const defaultWh = list.find((w) => w.isDefault) || list[0];
            if (defaultWh?._id || defaultWh?.id) {
                cachedWarehouseId = String(defaultWh._id || defaultWh.id);
                return cachedWarehouseId;
            }
        }
        return null;
    }

    static buildForwardOrderPayload(order, warehouseId = null) {
        const orderNumber = order.orderNumber || order.orderId;
        const addr = order.shippingAddress || {};
        const createdDate = order.createdAt ? new Date(order.createdAt) : new Date();
        const orderDate = Number.isNaN(createdDate.getTime())
            ? new Date().toISOString().slice(0, 10)
            : createdDate.toISOString().slice(0, 10);

        const rawPhone = String(addr.phone || order.customerPhone || '').replace(/[^0-9]/g, '');
        const buyerPhone = rawPhone.length > 10 ? rawPhone.slice(-10) : rawPhone || '9999999999';

        const products = (order.items || []).map((item) => ({
            productName: item.name || 'KashBites Product',
            productQuantity: Number(item.quantity || 1),
            productPrice: Number(item.price || 0),
        }));

        const totalWeightKg = (order.items || []).reduce((sum, item) => {
            return sum + parseWeightToKg(item.weight) * Number(item.quantity || 1);
        }, 0);
        const packageWeight = Math.max(0.5, Number(totalWeightKg.toFixed(2)));

        const payload = {
            orderId: orderNumber,
            orderDate,
            buyerName: addr.fullName || order.customer?.fullName || 'Customer',
            buyerPhone,
            buyerAddress: [addr.addressLine1, addr.addressLine2].filter(Boolean).join(', ') || 'Srinagar',
            buyerLandmark: addr.addressLine2 || '',
            buyerPinCode: String(addr.pincode || '190001'),
            buyerCity: addr.city || 'Srinagar',
            type: 'forward',
            buyerState: addr.state || 'Jammu & Kashmir',
            buyerCountry: 'India',
            paymentMode: String(order.paymentMethod || '').toUpperCase() === 'COD' ? 'cod' : 'prepaid',
            deliveryCharges: Number(order.shippingFee || 0),
            totalAmount: Number(order.total ?? order.totalAmount ?? 0),
            products,
            packageWeight,
            packageWidth: 15,
            packageHeight: 10,
            packageLength: 15,
            volumetricWeight: 0.45,
            deadWeight: packageWeight,
            applicableWeight: Math.max(packageWeight, 0.5),
            channel: 'mannual',
            journey: 'forward',
        };

        if (order.customerId) {
            payload.customer = String(order.customerId);
        }
        if (warehouseId) {
            payload.pickup = warehouseId;
            payload.warehouse = warehouseId;
        }

        return payload;
    }

    /**
     * Pushes a single order to RehbarPost (POST /operations/order/external/)
     */
    static async createOrder(order) {
        const orderNumber = order?.orderNumber || order?.orderId;
        if (!orderNumber) {
            return { success: false, message: 'Order number is required' };
        }

        await hydrateConfigFromDb();
        if (!RehbarPostService.isConfigured()) {
            const msg = 'RehbarPost API Key is not configured';
            await persistOrderFields(orderNumber, { rehbarpostSyncError: msg });
            return { success: false, skipped: true, orderNumber, message: msg };
        }

        const warehouseId = await RehbarPostService.getDefaultWarehouseId();
        const payload = RehbarPostService.buildForwardOrderPayload(order, warehouseId);
        const res = await RehbarPostService.request('/operations/order/external/', {
            method: 'POST',
            body: payload,
        });

        // 200/201 created, or 409 conflict (already exists on RehbarPost)
        if (res.ok || res.status === 409) {
            const syncedAt = new Date().toISOString();
            const rehbarId = res.data?.data?._id || res.data?._id || res.data?.orderId || orderNumber;
            const updates = {
                rehbarpostSynced: true,
                rehbarpostOrderId: String(rehbarId),
                rehbarpostSyncError: '',
                rehbarpostSyncedAt: syncedAt,
                webhookSynced: true,
                courierName: order.courierName || 'RehbarPost',
            };
            Object.assign(order, updates);
            await persistOrderFields(orderNumber, updates);
            console.log(`[RehbarPost] Order ${orderNumber} synced to RehbarPost (status ${res.status})`);
            return {
                success: true,
                orderNumber,
                rehbarpostOrderId: String(rehbarId),
                alreadyExisted: res.status === 409,
                data: res.data,
            };
        }

        const errMsg = res.message || `RehbarPost API error (HTTP ${res.status})`;
        order.rehbarpostSyncError = errMsg;
        await persistOrderFields(orderNumber, { rehbarpostSyncError: errMsg });
        console.warn(`[RehbarPost] Failed to sync order ${orderNumber}: ${errMsg}`);
        return {
            success: false,
            orderNumber,
            status: res.status,
            message: errMsg,
            data: res.data,
        };
    }

    /**
     * Finds all unsynced, non-cancelled orders and pushes them to RehbarPost
     */
    static async syncAllUnsyncedOrders() {
        let candidates = [];
        if (mongoose.connection.readyState === 1) {
            candidates = await Order.find({
                rehbarpostSynced: { $ne: true },
                orderStatus: { $ne: 'Cancelled' },
            })
                .sort({ createdAt: -1 })
                .lean();
        } else {
            candidates = ordersStore.filter(
                (o) => !o.rehbarpostSynced && o.orderStatus !== 'Cancelled'
            );
        }

        const results = [];
        let synced = 0;
        let failed = 0;

        for (const order of candidates) {
            const result = await RehbarPostService.createOrder(order);
            results.push(result);
            if (result.success) {
                synced += 1;
            } else {
                failed += 1;
            }
        }

        return {
            total: candidates.length,
            synced,
            failed,
            results,
        };
    }

    /**
     * Syncs order & shipment statuses from RehbarPost back to KashBites
     */
    static async syncOrderStatuses() {
        await hydrateConfigFromDb();
        if (!RehbarPostService.isConfigured()) {
            return {
                success: false,
                skipped: true,
                updated: 0,
                checked: 0,
                message: 'RehbarPost API Key is not configured',
            };
        }

        // Load active synced orders (not yet Delivered or Cancelled)
        let activeOrders = [];
        if (mongoose.connection.readyState === 1) {
            activeOrders = await Order.find({
                rehbarpostSynced: true,
                orderStatus: { $nin: ['Delivered', 'Cancelled'] },
            }).lean();
        } else {
            activeOrders = ordersStore.filter(
                (o) => o.rehbarpostSynced && !['Delivered', 'Cancelled'].includes(o.orderStatus)
            );
        }

        if (activeOrders.length === 0) {
            return { success: true, checked: 0, updated: 0, updates: [] };
        }

        // Fetch bulk orders and bulk shipments from RehbarPost
        const [ordersRes, shipmentsRes] = await Promise.all([
            RehbarPostService.request('/operations/order/external/bulk'),
            RehbarPostService.request('/operations/shipment/external/forward/bulk'),
        ]);

        const remoteOrders = Array.isArray(ordersRes.data)
            ? ordersRes.data
            : Array.isArray(ordersRes.data?.data)
              ? ordersRes.data.data
              : Array.isArray(ordersRes.data?.orders)
                ? ordersRes.data.orders
                : [];

        const remoteShipments = Array.isArray(shipmentsRes.data)
            ? shipmentsRes.data
            : Array.isArray(shipmentsRes.data?.data)
              ? shipmentsRes.data.data
              : Array.isArray(shipmentsRes.data?.shipments)
                ? shipmentsRes.data.shipments
                : [];

        const remoteOrderMap = new Map();
        for (const ro of remoteOrders) {
            const key = ro.orderId || ro.orderNumber || ro.merchantOrderId;
            if (key) remoteOrderMap.set(String(key), ro);
        }

        const remoteShipmentMap = new Map();
        for (const rs of remoteShipments) {
            const key = rs.orderId || rs.orderNumber || rs.merchantOrderId;
            if (key) remoteShipmentMap.set(String(key), rs);
        }

        const updates = [];

        for (const order of activeOrders) {
            const orderNumber = order.orderNumber || order.orderId;
            let remoteOrder = remoteOrderMap.get(String(orderNumber));
            let remoteShipment = remoteShipmentMap.get(String(orderNumber));

            // Fallback to individual tracking/order lookup if not found in bulk lists
            if (!remoteOrder && !remoteShipment) {
                const trackRes = await RehbarPostService.request(
                    `/operations/shipment/external/tracking/${encodeURIComponent(orderNumber)}`
                );
                if (trackRes.ok && trackRes.data) {
                    remoteShipment = trackRes.data.data || trackRes.data;
                } else {
                    const singleOrderRes = await RehbarPostService.request(
                        `/operations/order/external/${encodeURIComponent(orderNumber)}`
                    );
                    if (singleOrderRes.ok && singleOrderRes.data) {
                        remoteOrder = singleOrderRes.data.data || singleOrderRes.data;
                    }
                }
            }

            const rawStatus =
                remoteShipment?.status ||
                remoteShipment?.currentStatus ||
                remoteShipment?.shipmentStatus ||
                remoteOrder?.status ||
                remoteOrder?.orderStatus;

            const mappedStatus = mapRehbarPostStatus(rawStatus);
            const awb =
                remoteShipment?.awb ||
                remoteShipment?.awbNumber ||
                remoteShipment?.trackingNumber ||
                remoteOrder?.awb;

            const fieldsToUpdate = {};
            let historyEntry = null;

            if (awb && String(awb) !== String(order.trackingNumber || '')) {
                fieldsToUpdate.trackingNumber = String(awb);
                fieldsToUpdate.courierName =
                    remoteShipment?.courierName || remoteShipment?.courier || order.courierName || 'RehbarPost';
            }

            if (mappedStatus && mappedStatus !== order.orderStatus) {
                fieldsToUpdate.orderStatus = mappedStatus;
                historyEntry = {
                    status: mappedStatus,
                    note: `Synced from RehbarPost (${rawStatus})`,
                    updatedBy: 'RehbarPost Sync',
                    timestamp: new Date().toISOString(),
                };
            }

            if (Object.keys(fieldsToUpdate).length > 0) {
                await persistOrderFields(orderNumber, fieldsToUpdate, historyEntry);
                updates.push({
                    orderNumber,
                    previousStatus: order.orderStatus,
                    newStatus: fieldsToUpdate.orderStatus || order.orderStatus,
                    trackingNumber: fieldsToUpdate.trackingNumber || order.trackingNumber,
                });
            }
        }

        return {
            success: true,
            checked: activeOrders.length,
            updated: updates.length,
            updates,
        };
    }
}

export default RehbarPostService;
