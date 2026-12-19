import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Globe,
  MapPin,
  Pill,
  ShieldAlert,
  Terminal,
} from 'lucide-react';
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
  const [traceStep, setTraceStep] = useState(0);
  const [researchDoneCount, setResearchDoneCount] = useState(0);

  // Animate fake hacker location trace lines dramatically on mount
  useEffect(() => {
    if (widget.type !== 'fake-trace') return;
    setTraceStep(0);
    const timers = [1, 2, 3, 4, 5].map((step) =>
      window.setTimeout(() => setTraceStep(step), step * 260)
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [widget.type, widget.fakeTrace?.fakeIp]);

  // Animate fake Deep Research sources checking off
  useEffect(() => {
    if (widget.type !== 'deep-research' || !widget.deepResearch) return;
    const total = widget.deepResearch.sources.length;
    setResearchDoneCount(0);
    const timers = Array.from({ length: total }, (_, idx) =>
      window.setTimeout(() => setResearchDoneCount(idx + 1), (idx + 1) * 320)
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [widget.type, widget.deepResearch]);

  if (widget.type === 'fake-trace' && widget.fakeTrace) {
    const t = widget.fakeTrace;
    return (
      <div className="prank-card fake-trace-card">
        <div className="prank-card-header" style={{ color: '#f87171' }}>
          <Terminal size={16} color="#ef4444" />
          <span>COPIUM SATELLITE TRACE™ (100% FAKE PARODY)</span>
        </div>
        <div className="fake-trace-terminal">
          <div className="trace-line">
            <span className="trace-key">&gt; STATUS:</span>{' '}
            <span style={{ color: '#f87171' }}>
              {traceStep < 5 ? 'TRIANGULATING VIBES...' : 'TARGET LOCATED (IMAGINARY)'}
            </span>
          </div>
          {traceStep >= 1 && (
            <div className="trace-line">
              <span className="trace-key">&gt; FAKE IP:</span> {t.fakeIp}
            </div>
          )}
          {traceStep >= 2 && (
            <div className="trace-line">
              <span className="trace-key">&gt; ADDRESS:</span>{' '}
              <span style={{ color: '#fbbf24' }}>{t.fakeAddress}</span>
            </div>
          )}
          {traceStep >= 3 && (
            <div className="trace-line">
              <span className="trace-key">&gt; COORDS:</span> {t.fakeCoords}
            </div>
          )}
          {traceStep >= 4 && (
            <div className="trace-line">
              <span className="trace-key">&gt; ISP / DEVICE:</span> {t.fakeIsp} · {t.fakeDevice}
            </div>
          )}
          {traceStep >= 5 && (
            <div className="trace-line trace-threat">
              <MapPin size={13} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{t.threatNote}</span>
            </div>
          )}
        </div>
        {doneMessage ? (
          <div className="prank-result-badge">{doneMessage}</div>
        ) : (
          <button
            className="prank-action-btn"
            style={{ background: '#dc2626' }}
            onClick={() => {
              setDoneMessage('VPN spoofed to Bikini Bottom! (Chill bro, I literally made all of this up.)');
              onToast('Relax — 100% fictional meme coordinates 😂');
            }}
          >
            Activate Cardboard VPN
          </button>
        )}
      </div>
    );
  }

  if (widget.type === 'deep-research' && widget.deepResearch) {
    const dr = widget.deepResearch;
    const finished = researchDoneCount >= dr.sources.length;
    return (
      <div className="prank-card deep-research-card">
        <div className="prank-card-header">
          <Globe size={16} color="#a8c7fa" />
          <span>
            Deep Research · {finished ? `Scanned ${dr.totalSourcesClaimed} questionable sources` : `Browsing ${dr.totalSourcesClaimed} fake sources...`}
          </span>
        </div>
        <div className="research-source-list">
          {dr.sources.map((src, idx) => {
            const checked = idx < researchDoneCount;
            return (
              <div
                key={idx}
                className={`research-source-item ${checked ? 'done' : ''}`}
              >
                <CheckCircle2
                  size={14}
                  color={checked ? '#34d399' : 'var(--text-muted)'}
                  style={{ flexShrink: 0 }}
                />
                <span>{src}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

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
