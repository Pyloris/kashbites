import React, { useState } from 'react';
import { Sparkles, ArrowRight } from 'lucide-react';
import { appConfig } from '../../../config/app-config.js';
import { Button, Alert } from '../../../components/ui/index.js';

export const HarvestNewsletter = () => {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage(null);
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setStatusMessage({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${appConfig.api.baseUrl}/prelaunch/lead`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanEmail.split('@')[0],
          email: cleanEmail,
          source: 'homepage_harvest_list',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success !== false) {
        setStatusMessage({
          type: 'success',
          text: 'You are on the Harvest List! Watch your inbox for fresh batch alerts and FIRST10 perks.',
        });
        setEmail('');
      } else {
        setStatusMessage({
          type: 'error',
          text: data.message || 'Unable to join right now. Please try again.',
        });
      }
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Network error. Please try again in a moment.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="rounded-2xl bg-brand-emerald-deep text-white p-6 sm:p-10 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6 space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-gold-bright">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Seasonal Harvest Alerts</span>
            </span>
            <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold">
              Be first to the new harvest
            </h2>
            <p className="text-xs sm:text-sm text-brand-sand-light max-w-md">
              Get a message when fresh Kashmiri walnuts, Mamra almonds, and saffron arrive from our partner orchards.
            </p>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address..."
                className="flex-1 px-4 py-3 rounded-xl bg-white text-brand-text-display text-xs sm:text-sm placeholder:text-brand-text-subtle focus:outline-none"
              />
              <Button
                type="submit"
                variant="gold"
                size="lg"
                loading={isSubmitting}
                className="btn-gloss shrink-0"
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Join the harvest list
              </Button>
            </form>

            {statusMessage && (
              <Alert variant={statusMessage.type} message={statusMessage.text} />
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HarvestNewsletter;
