import React, { useState } from 'react';
import { Check, CreditCard, Sparkles, X } from 'lucide-react';
import { ModelId } from '../types/chat';
import { GeminiSparkle } from './GeminiSparkle';

interface UpgradeModalProps {
  open: boolean;
  currentModelId: ModelId;
  onClose: () => void;
  onActivatePlan: (plan: 'pro' | 'ultra') => void;
}

interface PlanTier {
  id: 'free' | 'pro' | 'ultra';
  name: string;
  badge?: string;
  monthlyPrice: string;
  annualPrice: string;
  tagline: string;
  perks: string[];
  cta: string;
  featured?: boolean;
}

const PLANS: PlanTier[] = [
  {
    id: 'free',
    name: 'Copium Free',
    monthlyPrice: '$0',
    annualPrice: '$0',
    tagline: 'Starter delusion for casual bad decisions.',
    perks: [
      '0.00% factual accuracy guaranteed',
      '24 real internet memes on random events',
      'Access to all 6 identical Copium models',
      'Basic ALL CAPS swearing crash-outs',
    ],
    cta: 'Current Plan',
  },
  {
    id: 'pro',
    name: 'Copium Pro',
    badge: 'MOST POPULAR',
    monthlyPrice: '$420',
    annualPrice: '$5,420',
    tagline: 'Professional-grade gaslighting for teams.',
    perks: [
      'Everything in Free (literally identical backend)',
      'Priority spaghetti JPEGs instead of working code',
      'Fake Bikini Bottom Satellite IP traces',
      'Deep Research across 420+ Uncle Facebook posts',
      'A shiny PRO badge nobody asked for',
    ],
    cta: 'Pay $420 in Fake Money',
  },
  {
    id: 'ultra',
    name: 'Copium Ultra Max',
    badge: 'PEAK DELULU',
    monthlyPrice: '$9,999',
    annualPrice: '$129,999',
    tagline: 'Unlocks instant 100% Too High Moving Mode.',
    perks: [
      'Instant 100% Copium Overdose + Moving UI Event',
      '3 AM Gravity Glitch & Reality Expired banner',
      'Dedicated cosmic pigeon business consultant',
      'Wrong Name Memory Leak™ enterprise support',
      'Zero refunds (we spent it on iced coffee)',
    ],
    cta: 'Go Ultra Max ($9,999 Fake)',
    featured: true,
  },
];

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  open,
  currentModelId,
  onClose,
  onActivatePlan,
}) => {
  const [annual, setAnnual] = useState(false);
  const [processingPlan, setProcessingPlan] = useState<'pro' | 'ultra' | null>(null);

  if (!open) return null;

  const handleCheckout = (plan: 'pro' | 'ultra') => {
    if (processingPlan) return;
    setProcessingPlan(plan);
    window.setTimeout(() => {
      setProcessingPlan(null);
      onActivatePlan(plan);
    }, 1150);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-panel upgrade-modal-wide"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title">
            <GeminiSparkle size={24} overdose idSuffix="upgrade-modal" />
            <span>Upgrade to Gemini Copium Plans</span>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={19} />
          </button>
        </div>

        <div className="upgrade-sub-row">
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
            Choose a ridiculously overpriced parody plan. No credit card needed — paid strictly in imaginary Monopoly money.
          </p>
          <div className="billing-toggle">
            <button
              className={`billing-pill ${!annual ? 'active' : ''}`}
              onClick={() => setAnnual(false)}
            >
              Monthly
            </button>
            <button
              className={`billing-pill ${annual ? 'active' : ''}`}
              onClick={() => setAnnual(true)}
            >
              Yearly (Costs More!)
            </button>
          </div>
        </div>

        {processingPlan ? (
          <div className="fake-checkout-box">
            <CreditCard size={34} color="#ef4444" />
            <h3>
              Charging {processingPlan === 'ultra' ? '$9,999.00' : '$420.00'} in Monopoly Money...
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Contacting Bank of Delusion · Bypassing reality check · Deploying identical backend...
            </p>
          </div>
        ) : (
          <div className="upgrade-tiers-grid">
            {PLANS.map((plan) => {
              const isCurrent =
                (plan.id === 'free' &&
                  currentModelId !== 'copium-pro' &&
                  currentModelId !== 'copium-ultra') ||
                (plan.id === 'pro' && currentModelId === 'copium-pro') ||
                (plan.id === 'ultra' && currentModelId === 'copium-ultra');

              return (
                <div
                  key={plan.id}
                  className={`upgrade-tier-card ${plan.featured ? 'featured' : ''}`}
                >
                  <div className="tier-top">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <span className="tier-name">{plan.name}</span>
                      {plan.badge && (
                        <span className={`tier-badge ${plan.featured ? 'ultra' : ''}`}>
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <div className="tier-price">
                      {annual ? plan.annualPrice : plan.monthlyPrice}
                      <span>/{annual ? 'yr' : 'mo'}</span>
                    </div>
                    <p className="tier-tagline">{plan.tagline}</p>
                  </div>

                  <ul className="tier-perks">
                    {plan.perks.map((perk) => (
                      <li key={perk}>
                        <Check size={14} color={plan.featured ? '#ef4444' : '#34d399'} style={{ flexShrink: 0, marginTop: 2 }} />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>

                  {plan.id === 'free' ? (
                    <button
                      className="tier-btn secondary"
                      disabled
                    >
                      {isCurrent ? 'Active (0% Accuracy)' : 'Free Tier'}
                    </button>
                  ) : (
                    <button
                      className={`tier-btn ${plan.featured ? 'ultra' : 'primary'}`}
                      onClick={() => handleCheckout(plan.id as 'pro' | 'ultra')}
                    >
                      {plan.featured && <Sparkles size={14} />}
                      <span>{isCurrent ? `Re-Activate ${plan.name}` : plan.cta}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
