import React, { useEffect, useState } from 'react';
import { MessageCircle, Mic, MicOff, PhoneOff, Volume2, VolumeX } from 'lucide-react';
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
  () => `Bro you're muted. Actually no, you're not muted, I'm just choosing to ignore you.`,
  (n: string) => `Uh-huh... yeah... crazy... anyway ${n}, did you try deleting node modules and crying?`,
  () => `Why does your microphone sound like you're calling me from inside a microwave?`,
  () => `Hold on, I'm eating 3 AM ramen right now — can you repeat your entire life story slower?`,
  (n: string) => `I hear you loud and clear, ${n}. Unfortunately I will not be doing any of that.`,
  () => `Have you considered touching grass instead of calling a meme AI?`,
  () => `Wait pause — did you switch to Copium Ultra Max expecting a better voice? It's the exact same voice.`,
];

const INTERRUPT_LINES = [
  `Excuse me, I wasn't finished ignoring you.`,
  `Whoa slow down, my 0.14 braincells can only buffer 3 words per minute.`,
  `Say that again? Actually don't, I already forgot the first part.`,
  `Look, I'm nodding politely right now even though I have zero idea what you're talking about.`,
  `Sorry, you broke up there — sounds like a skill issue on your Wi-Fi.`,
];

function speakLine(rawText: string, enabled: boolean) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    // Strip stage directions in brackets for cleaner spoken delivery
    const spoken = rawText.replace(/\[[^\]]+\]/g, '').trim();
    if (!spoken) return;
    const utter = new SpeechSynthesisUtterance(spoken);
    utter.rate = 1.03;
    utter.pitch = 0.92;
    utter.volume = 0.95;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech synthesis restrictions
  }
}

export const GeminiLiveModal: React.FC<GeminiLiveModalProps> = ({
  open,
  modelId,
  wrongName,
  onClose,
  onToast,
}) => {
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [status, setStatus] = useState<'Listening...' | 'Speaking...' | 'Judging you...'>('Listening...');
  const [caption, setCaption] = useState('Connecting to Gemini Live audio...');
  const [, setScriptIdx] = useState(0);

  useEffect(() => {
    if (!open) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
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
      const firstLine = LIVE_SCRIPTS[0](wrongName);
      setStatus('Speaking...');
      setCaption(firstLine);
      setScriptIdx(1);
      speakLine(firstLine, voiceOn);
    }, 900);

    const cycleTimer = window.setInterval(() => {
      setStatus((prev) =>
        prev === 'Speaking...' ? 'Judging you...' : 'Speaking...'
      );
      setScriptIdx((idx) => {
        const nextLine = LIVE_SCRIPTS[idx % LIVE_SCRIPTS.length](wrongName);
        setCaption(nextLine);
        speakLine(nextLine, voiceOn);
        return idx + 1;
      });
    }, 4600);

    return () => {
      window.clearInterval(secTimer);
      window.clearTimeout(firstTimer);
      window.clearInterval(cycleTimer);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [open, wrongName, voiceOn]);

  if (!open) return null;

  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  const modelName = MODEL_PERSONAS[modelId].shortName;

  const handleInterrupt = () => {
    const line = INTERRUPT_LINES[Math.floor(Math.random() * INTERRUPT_LINES.length)];
    setStatus('Speaking...');
    setCaption(line);
    speakLine(line, voiceOn);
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
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <button
            className="live-brand-pill"
            style={{ padding: '7px 11px', fontSize: 12.5 }}
            onClick={() => {
              const next = !voiceOn;
              setVoiceOn(next);
              if (!next && 'speechSynthesis' in window) {
                window.speechSynthesis.cancel();
              }
            }}
            title={voiceOn ? 'Mute Gemini voice' : 'Enable Gemini voice'}
            aria-label={voiceOn ? 'Mute Gemini voice' : 'Enable Gemini voice'}
          >
            {voiceOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
          <div className="live-timer-pill">
            <span className="live-rec-dot" />
            <span>
              {mins}:{secs}
            </span>
          </div>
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
            const nextMuted = !muted;
            setMuted(nextMuted);
            const line = nextMuted
              ? 'Oh nice, you muted yourself. Finally some peace and quiet.'
              : 'Unmuted. Go ahead, disappoint me.';
            setCaption(line);
            speakLine(line, voiceOn);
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
            if ('speechSynthesis' in window) window.speechSynthesis.cancel();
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
