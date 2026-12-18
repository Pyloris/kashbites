import React, { createContext, useContext, useState, useEffect } from 'react';
import appConfig from '../config/app-config';

export const DEFAULT_SITE_SETTINGS = {
    freeShippingThreshold: appConfig.commerce?.freeShippingThreshold ?? 999,
    standardShippingFee: appConfig.commerce?.standardShippingFee ?? 60,
    firstOrderPromoCode: 'FIRST10',
    firstOrderDiscountPercent: 10,
    currency: 'INR',
    currencySymbol: appConfig.commerce?.currencySymbol || '₹',
    estimatedDeliveryDays: '3-15 business days',
};

const SettingsContext = createContext({
    settings: DEFAULT_SITE_SETTINGS,
    loading: false,
    refreshSettings: async () => {},
});

export function SettingsProvider({ children }) {
    const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS);
    const [loading, setLoading] = useState(true);

    const fetchSettings = async () => {
        try {
            const res = await fetch(`${appConfig.api.baseUrl}/settings`);
            if (!res.ok) return;
            const json = await res.json();
            const data = json?.data || json;
            if (data && typeof data === 'object') {
                setSettings({
                    ...DEFAULT_SITE_SETTINGS,
                    ...data,
                    freeShippingThreshold: Number(data.freeShippingThreshold ?? DEFAULT_SITE_SETTINGS.freeShippingThreshold),
                    standardShippingFee: Number(data.standardShippingFee ?? DEFAULT_SITE_SETTINGS.standardShippingFee),
                    firstOrderDiscountPercent: Number(data.firstOrderDiscountPercent ?? DEFAULT_SITE_SETTINGS.firstOrderDiscountPercent),
                });
            }
        } catch {
            // Keep default settings when API is unreachable
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSettings();
    }, []);

    return (
        <SettingsContext.Provider value={{ settings, loading, refreshSettings: fetchSettings }}>
            {children}
        </SettingsContext.Provider>
    );
}

export function useSettings() {
    return useContext(SettingsContext);
}
