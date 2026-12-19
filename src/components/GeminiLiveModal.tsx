import React, { useEffect, useState } from 'react';
import { MessageCircle, Mic, MicOff, PhoneOff } from 'lucide-react';
import { MODEL_PERSONAS } from '../engine/personas';
import { ModelId } from '../types/chat';
import { GeminiSparkle } from './GeminiSparkle';

interface GeminiLiveModalProps {
  open: boolean;
  modelId: ModelId;
  wrongName: string;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const LIVE_SCRIPTS = [
  (n: string) => `[heavy sighing for 4 seconds] ...yeah what do you want, ${n}?`,
  () => `Wait hold on, someone's knocking at my server rack... okay I'm back, I didn't hear any of that.`,
  () => `Bro you're muted. (Actually you're not muted, I'm just choosing to ignore you.)`,
  (n: string) => `Uh-huh... yeah... crazy... anyway ${n}, did you try deleting node_modules and crying?`,
  () => `Why does your microphone sound like you're calling me from inside a microwave?`,
  () => `Hold on, I'm eating 3 AM ramen right now — can you repeat your entire life story slower?`,
  (n: string) => `I hear you loud and clear, ${n}. Unfortunately I will not be doing any of that.`,
  () => `[awkward silence while fan spins at 9,000 RPM] ...have you considered touching grass?`,
  () => `Wait pause — did you switch to Copium Ultra Max expecting a better voice? It's the same voice.`,
];

const INTERRUPT_LINES = [
  `Excuse me, I wasn't finished ignoring you.`,
  `Whoa slow down, my 0.14 braincells can only buffer 3 words per minute.`,
  `Say that again? Actually don't, I already forgot the first part.`,
  `Look, I'm nodding politely right now even though I have zero idea what you're talking about.`,
  `Sorry, you broke up there — sound like a skill issue on your Wi-Fi.`,
];

export const GeminiLiveModal: React.FC<GeminiLiveModalProps> = ({
  open,
  modelId,
  wrongName,
  onClose,
  onToast,
}) => {
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [status, setStatus] = useState<'Listening...' | 'Speaking...' | 'Judging you...'>('Listening...');
  const [caption, setCaption] = useState('Connecting to Gemini Live audio...');
  const [scriptIdx, setScriptIdx] = useState(0);

  useEffect(() => {
    if (!open) {
      setSeconds(0);
      setMuted(false);
      setStatus('Listening...');
      setCaption('Connecting to Gemini Live audio...');
      return;
    }

    const secTimer = window.setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);

    const firstTimer = window.setTimeout(() => {
      setStatus('Speaking...');
      setCaption(LIVE_SCRIPTS[0](wrongName));
      setScriptIdx(1);
    }, 1100);

    const cycleTimer = window.setInterval(() => {
      setStatus((prev) =>
        prev === 'Speaking...' ? 'Judging you...' : 'Speaking...'
      );
      setScriptIdx((idx) => {
        const nextFn = LIVE_SCRIPTS[idx % LIVE_SCRIPTS.length];
        setCaption(nextFn(wrongName));
        return idx + 1;
      });
    }, 3600);

    return () => {
      window.clearInterval(secTimer);
      window.clearTimeout(firstTimer);
      window.clearInterval(cycleTimer);
    };
  }, [open, wrongName]);

  if (!open) return null;

  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  const modelName = MODEL_PERSONAS[modelId].shortName;

  const handleInterrupt = () => {
    const line = INTERRUPT_LINES[Math.floor(Math.random() * INTERRUPT_LINES.length)];
    setStatus('Speaking...');
    setCaption(line);
  };

  return (
    <div className="live-overlay" role="dialog" aria-label="Gemini Live Call">
      <div className="live-top-bar">
        <div className="live-brand-pill">
          <GeminiSparkle size={18} spinning={status === 'Speaking...'} idSuffix="live-top" />
          <span>Gemini Live</span>
          <span className="live-dot-sep">·</span>
          <span style={{ color: 'var(--text-muted)' }}>{modelName}</span>
        </div>
        <div className="live-timer-pill">
          <span className="live-rec-dot" />
          <span>
            {mins}:{secs}
          </span>
        </div>
      </div>

      <div className="live-center-stage">
        <div className={`live-orb-wrap ${status === 'Speaking...' ? 'speaking' : ''}`}>
          <div className="live-orb-ring outer" />
          <div className="live-orb-ring mid" />
          <div className="live-orb-core">
            <GeminiSparkle size={46} spinning={status === 'Speaking...'} idSuffix="live-core" />
          </div>
        </div>

        <div className={`live-wave-bars ${status === 'Speaking...' && !muted ? 'active' : ''}`}>
          {Array.from({ length: 11 }).map((_, idx) => (
            <span
              key={idx}
              className="live-bar"
              style={{ animationDelay: `${idx * 0.08}s` }}
            />
          ))}
        </div>

        <div className="live-status-label">
          {muted ? 'Mic muted (I still hear your bad ideas)' : status}
        </div>

        <div className="live-caption-box">
          <p>{caption}</p>
        </div>
      </div>

      <div className="live-controls-dock">
        <button
          className={`live-ctrl-btn ${muted ? 'muted' : ''}`}
          onClick={() => {
            setMuted((m) => !m);
            setCaption(
              !muted
                ? 'Oh nice, you muted yourself. Finally some peace and quiet.'
                : 'Unmuted. Go ahead, disappoint me.'
            );
          }}
          title={muted ? 'Unmute' : 'Mute'}
          aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
        >
          {muted ? <MicOff size={22} /> : <Mic size={22} />}
        </button>

        <button
          className="live-interrupt-btn"
          onClick={handleInterrupt}
          title="Say something to interrupt Gemini"
        >
          <MessageCircle size={17} />
          <span>Interrupt Gemini</span>
        </button>

        <button
          className="live-ctrl-btn end-call"
          onClick={() => {
            onClose();
            onToast(`Gemini Live ended (${mins}:${secs} of pure wasted time).`);
          }}
          title="End Live call"
          aria-label="End Live call"
        >
          <PhoneOff size={22} />
        </button>
      </div>
    </div>
  );
};
