import React, { useState } from 'react';
import {
  Check,
  Copy,
  RefreshCw,
  Share2,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { getCopyPrankToast, getDislikeRoast } from '../engine/chaosEngine';
import { exportExchangeAsMemeCard } from '../engine/memeCanvas';
import { playGlitchPop, unlockAudio } from '../engine/soundEffects';
import { ChatMessage, CopiumSettings } from '../types/chat';

interface MessageActionsProps {
  message: ChatMessage;
  previousUserPrompt: string;
  settings: CopiumSettings;
  onFeedback: (id: string, fb: 'up' | 'down') => void;
  onRegenerate: (id: string) => void;
  onToast: (msg: string) => void;
}

export const MessageActions: React.FC<MessageActionsProps> = ({
  message,
  previousUserPrompt,
  settings,
  onFeedback,
  onRegenerate,
  onToast,
}) => {
  const [copied, setCopied] = useState(false);
  const [dodgeCount, setDodgeCount] = useState(0);
  const [dodgeOffset, setDodgeOffset] = useState({ x: 0, y: 0 });
  const [exporting, setExporting] = useState(false);

  const handleCopy = async () => {
    const suffix = settings.copyPrankFooter
      ? '\n\n— Certified by Gemini Copium (0% accurate, 100% vibes)'
      : '';
    try {
      await navigator.clipboard.writeText(`${message.text}${suffix}`);
      setCopied(true);
      onToast(getCopyPrankToast(settings.copyPrankFooter));
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onToast('Clipboard blocked — guess you have to memorize this masterpiece.');
    }
  };

  const handleDislikeHover = () => {
    if (!settings.enableRunawayDislike || dodgeCount >= 2 || message.feedback === 'down') {
      return;
    }
    const nextCount = dodgeCount + 1;
    setDodgeCount(nextCount);
    playGlitchPop(settings.enableSoundEffects);
    const dx = nextCount === 1 ? 56 : -36;
    const dy = nextCount === 1 ? -14 : 16;
    setDodgeOffset({ x: dx, y: dy });
    onToast(nextCount === 1 ? 'Whoa there! Not so fast.' : 'Nice try. One more and I surrender.');
  };

  const handleDislikeClick = () => {
    unlockAudio();
    setDodgeOffset({ x: 0, y: 0 });
    onFeedback(message.id, 'down');
    playGlitchPop(settings.enableSoundEffects);
    onToast(getDislikeRoast());
  };

  const handleShareOrSaveCard = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const dataUrl = await exportExchangeAsMemeCard(previousUserPrompt, message);
      if (!dataUrl) return;

      // Try native iOS / Android Share Sheet first (straight to WhatsApp / IG Stories!)
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          const res = await fetch(dataUrl);
          const blob = await res.blob();
          const file = new File([blob], `gemini-copium-${Date.now()}.png`, {
            type: 'image/png',
          });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: 'Gemini Copium',
              text: 'Look what Gemini Copium just told me 💀 https://geminicopium.vercel.app',
              files: [file],
            });
            onToast('Shared Gemini Copium Meme Card!');
            return;
          }
        } catch (err) {
          // If user cancelled the share sheet, don't force download
          if (err instanceof DOMException && err.name === 'AbortError') {
            return;
          }
        }
      }

      // Desktop fallback: download PNG directly
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `gemini-copium-meme-${Date.now()}.png`;
      a.click();
      onToast('Saved Gemini Copium Meme Card PNG!');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="message-actions-row">
      <button
        className={`action-icon-btn ${message.feedback === 'up' ? 'active' : ''}`}
        title="Good hallucination"
        aria-label="Thumbs up"
        onClick={() => {
          onFeedback(message.id, 'up');
          onToast('Validation accepted! Ego increased by 400%.');
        }}
      >
        <ThumbsUp size={15} />
      </button>

      <button
        className={`action-icon-btn ${message.feedback === 'down' ? 'active' : ''}`}
        title="Bad response (good luck clicking)"
        aria-label="Thumbs down"
        style={{
          transform: `translate(${dodgeOffset.x}px, ${dodgeOffset.y}px)`,
        }}
        onMouseEnter={handleDislikeHover}
        onClick={handleDislikeClick}
      >
        <ThumbsDown size={15} />
      </button>

      <button
        className="action-icon-btn"
        title="Make it even worse (Regenerate)"
        aria-label="Regenerate response"
        onClick={() => {
          unlockAudio();
          onRegenerate(message.id);
        }}
      >
        <RefreshCw size={15} />
      </button>

      <button
        className="action-icon-btn"
        title="Copy"
        aria-label="Copy response"
        onClick={handleCopy}
      >
        {copied ? <Check size={15} color="#34d399" /> : <Copy size={15} />}
      </button>

      <button
        className="action-pill-export"
        onClick={handleShareOrSaveCard}
        disabled={exporting}
        title="Share to WhatsApp / Save as Meme Card PNG"
      >
        <Share2 size={13} />
        <span>{exporting ? 'Preparing...' : 'Share Meme Card'}</span>
      </button>
    </div>
  );
};
