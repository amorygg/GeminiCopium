import React, { useEffect } from 'react';
import { playHorrorStinger } from '../engine/soundEffects';

interface HorrorJumpscareProps {
  active: boolean;
  headline: string;
  onFinish: () => void;
}

export const HorrorJumpscare: React.FC<HorrorJumpscareProps> = ({
  active,
  headline,
  onFinish,
}) => {
  useEffect(() => {
    if (!active) return;
    playHorrorStinger();
    const timer = window.setTimeout(() => {
      onFinish();
    }, 1850);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFinish();
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [active, onFinish]);

  if (!active) return null;

  return (
    <div
      className="horror-jumpscare-overlay"
      onClick={onFinish}
      role="alert"
      aria-live="assertive"
    >
      <div className="horror-scanlines" />
      <div className="horror-entity-wrap">
        <img
          src="/memes/horror-gemini.jpg"
          alt="Cursed Gemini Entity"
          className="horror-entity-img"
        />
      </div>
      <div className="horror-text-overlay">{headline}</div>
    </div>
  );
};
