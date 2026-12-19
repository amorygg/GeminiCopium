import React from 'react';
import { Check, X } from 'lucide-react';
import { GeminiSparkle } from './GeminiSparkle';

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
  onActivateUltra: () => void;
}

const PERKS = [
  '0.00% factual accuracy guaranteed by SLA',
  'Priority access to sending spaghetti JPEGs instead of code',
  '2,000,000 token window filled exclusively with frog memes',
  'Complimentary 3 AM existential pigeon consultation',
  'Dedicated gaslighting agent who insists your bug is a feature',
];

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  open,
  onClose,
  onActivateUltra,
}) => {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <GeminiSparkle size={22} overdose idSuffix="upgrade-modal" />
            <span>Gemini Copium Ultra</span>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={19} />
          </button>
        </div>

        <div
          style={{
            padding: '16px',
            borderRadius: 16,
            background:
              'linear-gradient(135deg, rgba(66,133,244,0.14), rgba(155,114,203,0.16), rgba(217,101,112,0.14))',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em' }}>
            $999.99{' '}
            <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-muted)' }}>
              / month (paid in pure delusion)
            </span>
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 6 }}>
            Unlock our most unhinged model yet — zero real answers, maximum copium velocity.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {PERKS.map((perk) => (
            <div
              key={perk}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontSize: 13.5,
                color: 'var(--text-primary)',
              }}
            >
              <Check size={16} color="#34d399" style={{ flexShrink: 0 }} />
              <span>{perk}</span>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
          <button className="tool-chip" onClick={onClose}>
            Stay Sane
          </button>
          <button className="prank-action-btn" onClick={onActivateUltra}>
            Activate Ultra Delulu (Free)
          </button>
        </div>
      </div>
    </div>
  );
};
