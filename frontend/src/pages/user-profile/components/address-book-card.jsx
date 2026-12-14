import React, { useState } from 'react';
import { Card, Badge, Button, Input, Alert } from '../../../components/ui/index.js';
import { Plus, CheckCircle2, Phone, Trash2, MapPin } from 'lucide-react';

export const AddressBookCard = ({
  user,
  onAddAddress,
  onDeleteAddress,
  onSetDefaultAddress,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    fullName: user?.name || '',
    phone: user?.phone || '',
    addressLine1: '',
    addressLine2: '',
    city: 'Srinagar',
    state: 'Jammu & Kashmir',
    pincode: '190001',
    isDefault: false,
  });

  const resetForm = () => {
    setErrorMessage('');
    setNewAddress({
      label: 'Home',
      fullName: user?.name || '',
      phone: user?.phone || '',
      addressLine1: '',
      addressLine2: '',
      city: 'Srinagar',
      state: 'Jammu & Kashmir',
      pincode: '190001',
      isDefault: false,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!newAddress.fullName.trim()) {
      setErrorMessage('Please enter a recipient full name.');
      return;
    }
    const cleanPhone = newAddress.phone.replace(/[^0-9]/g, '');
    if (cleanPhone.length < 10) {
      setErrorMessage('Please enter a valid 10-digit contact phone number.');
      return;
    }
    if (!newAddress.addressLine1.trim()) {
      setErrorMessage('Please enter your street / flat address.');
      return;
    }
    if (!newAddress.city.trim() || !newAddress.state.trim()) {
      setErrorMessage('Please enter your city and state.');
      return;
    }
    const cleanPincode = newAddress.pincode.replace(/[^0-9]/g, '');
    if (cleanPincode.length !== 6) {
      setErrorMessage('Please enter a valid 6-digit PIN code.');
      return;
    }

    setIsSubmitting(true);
    try {
      const success = await onAddAddress({
        ...newAddress,
        pincode: cleanPincode,
      });
      if (success) {
        setShowAddForm(false);
        resetForm();
      } else {
        setErrorMessage('Failed to save address. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif-brand text-lg font-bold text-brand-text-display">
            Saved Shipping Addresses
          </h3>
          <p className="text-xs text-brand-text-muted">
            Air-courier delivery destinations for your Kashmir packages.
          </p>
        </div>

        {!showAddForm && (
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              resetForm();
              setShowAddForm(true);
            }}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Add New Address
          </Button>
        )}
      </div>

      {showAddForm && (
        <Card className="border-2 border-brand-emerald p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-brand-sand">
            <div>
              <h4 className="font-serif-brand text-lg font-bold text-brand-emerald">
                Add Delivery Address
              </h4>
              <p className="text-[11px] text-brand-text-muted">
                Enter recipient and destination details for faster checkout.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                resetForm();
              }}
              className="text-xs font-semibold text-brand-text-subtle hover:text-brand-text-display cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {errorMessage && <Alert variant="error" message={errorMessage} />}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-semibold text-brand-text-display block mb-1.5">
                  Address Label
                </label>
                <select
                  value={newAddress.label}
                  onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-brand-sand bg-white text-brand-text-display focus:outline-none focus:border-brand-emerald"
                >
                  <option value="Home">Home</option>
                  <option value="Office">Office</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <Input
                label="Full Name *"
                type="text"
                required
                placeholder="e.g. Mohammad Owais"
                value={newAddress.fullName}
                onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
              />

              <Input
                label="Contact Phone *"
                type="tel"
                required
                placeholder="e.g. 9876543210"
                value={newAddress.phone}
                onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Address Line 1 *"
                type="text"
                required
                placeholder="House / Flat No., Street Name, Locality"
                value={newAddress.addressLine1}
                onChange={(e) => setNewAddress({ ...newAddress, addressLine1: e.target.value })}
              />

              <Input
                label="Address Line 2 (Optional)"
                type="text"
                placeholder="Apartment, Suite, Landmark (e.g. Near Dal Gate)"
                value={newAddress.addressLine2}
                onChange={(e) => setNewAddress({ ...newAddress, addressLine2: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="City / Town *"
                type="text"
                required
                placeholder="e.g. Srinagar"
                value={newAddress.city}
                onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
              />
              <Input
                label="State *"
                type="text"
                required
                placeholder="e.g. Jammu & Kashmir"
                value={newAddress.state}
                onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
              />
              <Input
                label="6-Digit Pincode *"
                type="text"
                required
                maxLength={6}
                placeholder="e.g. 190001"
                value={newAddress.pincode}
                onChange={(e) =>
                  setNewAddress({ ...newAddress, pincode: e.target.value.replace(/[^0-9]/g, '') })
                }
              />
            </div>

            <div className="pt-3 border-t border-brand-sand flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-brand-text-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={newAddress.isDefault}
                  onChange={(e) =>
                    setNewAddress({ ...newAddress, isDefault: e.target.checked })
                  }
                  className="rounded text-brand-emerald focus:ring-brand-emerald"
                />
                Set as default destination
              </label>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowAddForm(false);
                    resetForm();
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={isSubmitting}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Saving...' : 'Save Address'}
                </Button>
              </div>
            </div>
          </form>
        </Card>
      )}

      {(!user.addresses || user.addresses.length === 0) && !showAddForm ? (
        <Card className="p-8 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-full bg-brand-emerald-tint flex items-center justify-center text-brand-emerald">
            <MapPin className="w-6 h-6" />
          </div>
          <h4 className="font-serif-brand text-base font-bold text-brand-text-display">
            No Saved Delivery Addresses
          </h4>
          <p className="text-xs text-brand-text-muted max-w-sm mx-auto">
            Add your home or office address for faster checkout on future Kashmir harvest orders.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {user.addresses?.map((addr) => (
          <Card
            key={addr.id}
            className={`p-5 ${
              addr.isDefault ? 'border-brand-emerald ring-1 ring-brand-emerald' : ''
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <Badge variant="neutral" size="sm">
                {addr.label}
              </Badge>
              {addr.isDefault ? (
                <Badge variant="origin" size="sm">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> Primary Destination
                </Badge>
              ) : (
                <button
                  onClick={() => onSetDefaultAddress(addr.id)}
                  className="text-[11px] text-brand-gold hover:underline font-semibold cursor-pointer"
                >
                  Set as Default
                </button>
              )}
            </div>

            <p className="font-bold text-sm text-brand-text-display">{addr.fullName}</p>
            <p className="text-xs text-brand-text-muted mt-1">
              {addr.addressLine1}
              {addr.addressLine2 ? `, ${addr.addressLine2}` : ''}
            </p>
            <p className="text-xs text-brand-text-muted">
              {addr.city}, {addr.state} - <strong>{addr.pincode}</strong>
            </p>
            <p className="text-xs text-brand-text-subtle mt-2 flex items-center gap-1">
              <Phone className="w-3 h-3" /> {addr.phone}
            </p>

            <div className="pt-3 mt-3 border-t border-brand-sand flex justify-end">
              <button
                onClick={() => onDeleteAddress(addr.id)}
                className="text-xs text-red-600 hover:text-red-800 flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </Card>
        ))}
        </div>
      )}
    </div>
  );
};

export default AddressBookCard;
