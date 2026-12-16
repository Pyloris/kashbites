import React from 'react';
import { Card, Badge, Button, OptimizedImage } from '../../../components/ui/index.js';
import { Package, Truck, MapPin, ShoppingBag, Image as ImageIcon } from 'lucide-react';

const getStatusBadgeVariant = (status) => {
  switch (status) {
    case 'Delivered':
      return 'origin';
    case 'Shipped':
    case 'Out for Delivery':
      return 'blue';
    case 'Cancelled':
      return 'danger';
    default:
      return 'gold';
  }
};

export const OrdersHistoryCard = ({
  orders = [],
  isLoading,
  onTrackOrder,
  onBackToShop,
}) => {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="bg-white rounded-2xl border border-brand-sand p-5 sm:p-6 space-y-4 animate-pulse"
          >
            <div className="flex items-center justify-between pb-3 border-b border-brand-sand">
              <div className="space-y-2">
                <div className="h-4 w-40 bg-brand-sand/60 rounded" />
                <div className="h-3 w-28 bg-brand-sand/40 rounded" />
              </div>
              <div className="h-8 w-32 bg-brand-sand/50 rounded-xl" />
            </div>
            <div className="flex items-center gap-3 py-2">
              <div className="w-12 h-12 bg-brand-sand/50 rounded-lg" />
              <div className="space-y-1.5 flex-1">
                <div className="h-3.5 w-48 bg-brand-sand/60 rounded" />
                <div className="h-3 w-24 bg-brand-sand/40 rounded" />
              </div>
            </div>
            <div className="pt-3 border-t border-brand-sand flex justify-between">
              <div className="h-3.5 w-48 bg-brand-sand/40 rounded" />
              <div className="h-4 w-24 bg-brand-sand/60 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="text-center py-16 px-4 bg-white rounded-2xl border border-brand-sand">
        <div className="w-14 h-14 mx-auto rounded-full bg-brand-emerald-tint flex items-center justify-center text-brand-emerald mb-3">
          <Package className="w-7 h-7" />
        </div>
        <h4 className="font-serif-brand text-xl font-bold text-brand-text-display">
          No harvest orders yet
        </h4>
        <p className="text-xs text-brand-text-muted mt-1 mb-5 max-w-sm mx-auto">
          Taste the purest single-origin walnuts, almonds, and saffron from Srinagar.
        </p>
        <Button
          variant="primary"
          size="md"
          leftIcon={<ShoppingBag className="w-4 h-4" />}
          onClick={onBackToShop}
        >
          Explore Fresh 2026 Harvest
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {orders.map((order) => {
        const isPaid = order.paymentStatus === 'Paid';
        const shippingFee = Number(order.shippingFee || 0);
        const discount = Number(order.discount || 0);

        return (
          <Card
            key={order.orderNumber}
            className="p-5 sm:p-6 space-y-4 hover:shadow-md transition-shadow"
          >
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-brand-sand gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono font-bold text-sm text-brand-text-display">
                    Order #{order.orderNumber}
                  </span>
                  <Badge variant={getStatusBadgeVariant(order.orderStatus)} size="sm">
                    {order.orderStatus}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-brand-text-subtle">
                  <span>
                    Placed on{' '}
                    {new Date(order.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                  {order.shippingAddress?.city && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-brand-gold-dark" />
                      {order.shippingAddress.city}
                      {order.shippingAddress.pincode ? ` - ${order.shippingAddress.pincode}` : ''}
                    </span>
                  )}
                </div>
              </div>

              <Button
                variant="primary"
                size="xs"
                onClick={() => onTrackOrder(order.orderNumber)}
                leftIcon={<Truck className="w-3.5 h-3.5" />}
              >
                Track
              </Button>
            </div>

            {/* Items */}
            <div className="divide-y divide-brand-sand/60">
              {order.items.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs py-2.5 first:pt-0 last:pb-0 gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {item.image ? (
                      <OptimizedImage
                        src={item.image}
                        alt={item.name}
                        variant="thumb"
                        className="w-12 h-12 object-cover rounded-xl border border-brand-sand shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl border border-brand-sand bg-brand-canvas flex items-center justify-center text-brand-text-subtle shrink-0">
                        <ImageIcon className="w-5 h-5 opacity-40" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="font-bold text-brand-text-display block truncate">
                        {item.name}
                      </span>
                      <span className="text-[11px] text-brand-text-muted">
                        {item.weight} × {item.quantity}
                      </span>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-brand-emerald shrink-0">
                    ₹{Number(item.price) * Number(item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="pt-3.5 border-t border-brand-sand flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-brand-text-muted">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  Payment:{' '}
                  <strong className="text-brand-text-display">
                    {order.paymentMethod} ({order.paymentStatus})
                  </strong>
                </span>
                {order.trackingNumber && (
                  <span className="text-[11px] text-brand-gold-dark font-medium">
                    AWB: {order.trackingNumber}
                    {order.courierName ? ` (${order.courierName})` : ''}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center sm:justify-end gap-x-3 gap-y-1">
                {shippingFee > 0 && (
                  <span className="text-[11px]">Shipping: ₹{shippingFee}</span>
                )}
                {discount > 0 && (
                  <span className="text-[11px] text-brand-emerald font-semibold">
                    Discount: -₹{discount}
                  </span>
                )}
                <div>
                  <span className="text-[11px]">
                    {isPaid ? 'Total Paid: ' : 'Total Payable: '}
                  </span>
                  <span className="font-mono font-bold text-sm text-brand-emerald">
                    ₹{order.total}
                  </span>
                </div>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
};

export default OrdersHistoryCard;
