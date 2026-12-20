import React, { useEffect, useState } from 'react';

interface BSODModalProps {
  open: boolean;
  onReboot: () => void;
}

export const BSODModal: React.FC<BSODModalProps> = ({ open, onReboot }) => {
  const [pct, setPct] = useState(12);

  useEffect(() => {
    if (!open) {
      setPct(12);
      return;
    }
    const timer = window.setInterval(() => {
      setPct((p) => (p >= 69 ? 69 : p + 9));
    }, 240);
    return () => window.clearInterval(timer);
  }, [open]);

  if (!open) return null;

  return (
    <div className="bsod-overlay" role="alertdialog" aria-label="Copium Kernel Panic">
      <div className="bsod-inner">
        <div className="bsod-face">:(</div>
        <h2 className="bsod-title">
          Gemini Copium ran into a problem because you clicked the logo 5 times and broke our last 0.14 braincells.
        </h2>
        <p className="bsod-sub">
          We&apos;re just collecting some completely useless error info, and then we&apos;ll ignore it anyway.
        </p>
        <div className="bsod-pct">{pct}% complete (permanently stuck here)</div>
        <div className="bsod-meta">
          <div>STOP CODE: COPIUM_OVERFLOW_420_DELULU</div>
          <div>WHAT FAILED: braincell_unicycle.sys</div>
          <div>RECOVERY HINT: Touch grass or click the button below</div>
        </div>
        <button className="bsod-reboot-btn" onClick={onReboot}>
          Reboot Braincell (Free)
        </button>
      </div>
    </div>
  );
};
