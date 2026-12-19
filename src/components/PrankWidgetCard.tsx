import React, { useState } from 'react';
import { AlertTriangle, Pill, ShieldAlert } from 'lucide-react';
import { PrankWidget } from '../types/chat';

interface PrankWidgetCardProps {
  widget: PrankWidget;
  onInhaleCopium: (amount: number) => void;
  onToast: (msg: string) => void;
}

const CAPTCHA_EMOJIS = ['🐸', '🔥', '🦆', '💀', '🍝', '🛸', '🧠', '🍌', '🤡'];

export const PrankWidgetCard: React.FC<PrankWidgetCardProps> = ({
  widget,
  onInhaleCopium,
  onToast,
}) => {
  const [selectedTiles, setSelectedTiles] = useState<number[]>([]);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const [ramProgress, setRamProgress] = useState<number | null>(null);

  if (widget.type === 'captcha') {
    const toggleTile = (idx: number) => {
      setSelectedTiles((prev) =>
        prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
      );
    };

    return (
      <div className="prank-card">
        <div className="prank-card-header">
          <ShieldAlert size={17} color="#a8c7fa" />
          <span>{widget.promptTitle ?? 'Verify you are coping'}</span>
        </div>
        <p className="prank-card-sub">
          {widget.subtitle ?? 'Select all tiles containing your remaining sanity:'}
        </p>
        <div className="captcha-grid">
          {CAPTCHA_EMOJIS.map((emoji, idx) => (
            <button
              key={idx}
              className={`captcha-tile ${selectedTiles.includes(idx) ? 'selected' : ''}`}
              onClick={() => toggleTile(idx)}
            >
              {emoji}
            </button>
          ))}
        </div>
        {doneMessage ? (
          <div className="prank-result-badge">{doneMessage}</div>
        ) : (
          <button
            className="prank-action-btn"
            onClick={() => {
              setDoneMessage('Verification failed: 100% cooked. Proceeding on vibes anyway.');
              onInhaleCopium(8);
              onToast('Sanity check failed successfully (+8% Copium).');
            }}
          >
            Verify Sanity
          </button>
        )}
      </div>
    );
  }

  if (widget.type === 'quota') {
    const handleDownloadRam = () => {
      if (ramProgress !== null) return;
      setRamProgress(15);
      let pct = 15;
      const timer = window.setInterval(() => {
        pct += 45;
        if (pct >= 420) {
          window.clearInterval(timer);
          setRamProgress(420);
          setDoneMessage('Downloaded 420% imaginary RAM. Braincell still missing.');
          onInhaleCopium(10);
          onToast('Successfully downloaded fake RAM (+10% Copium).');
        } else {
          setRamProgress(pct);
        }
      }, 180);
    };

    return (
      <div className="prank-card">
        <div className="prank-card-header">
          <AlertTriangle size={17} color="#fbbf24" />
          <span>{widget.promptTitle ?? '0 / 1 Braincells Remaining'}</span>
        </div>
        <p className="prank-card-sub">
          {widget.subtitle ?? 'Model is currently running on a hamster wheel.'}
        </p>
        {ramProgress !== null && !doneMessage && (
          <div style={{ fontSize: 12.5, color: 'var(--accent-blue)' }}>
            Downloading emergency RAM... {ramProgress}%
          </div>
        )}
        {doneMessage ? (
          <div className="prank-result-badge">{doneMessage}</div>
        ) : (
          <button className="prank-action-btn" onClick={handleDownloadRam}>
            Download More RAM (Free)
          </button>
        )}
      </div>
    );
  }

  // copium-rx
  return (
    <div className="prank-card">
      <div className="prank-card-header">
        <Pill size={17} color="#34d399" />
        <span>{widget.promptTitle ?? 'Official Copium Prescription'}</span>
      </div>
      <p className="prank-card-sub">
        {widget.subtitle ?? 'Dosage: 420mg Pure Delusion. Refills: Infinite.'}
      </p>
      {doneMessage ? (
        <div className="prank-result-badge">{doneMessage}</div>
      ) : (
        <button
          className="prank-action-btn"
          style={{ background: '#059669' }}
          onClick={() => {
            onInhaleCopium(12);
            setDoneMessage('Dosage administered! Confidence +100%, Accuracy 0%.');
            onToast('Inhaled fresh copium (+12% Copium Level).');
          }}
        >
          Inhale Copium (+12%)
        </button>
      )}
    </div>
  );
};
