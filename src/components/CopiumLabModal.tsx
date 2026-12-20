import React from 'react';
import { Flame, RotateCcw, X } from 'lucide-react';
import { CopiumSettings } from '../types/chat';

interface CopiumLabModalProps {
  open: boolean;
  settings: CopiumSettings;
  tooHighActive: boolean;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<CopiumSettings>) => void;
  onTriggerTooHigh: () => void;
  onResetChats: () => void;
}

export const CopiumLabModal: React.FC<CopiumLabModalProps> = ({
  open,
  settings,
  tooHighActive,
  onClose,
  onUpdateSettings,
  onTriggerTooHigh,
  onResetChats,
}) => {
  if (!open) return null;

  const levelLabel =
    settings.copiumLevel >= 85
      ? 'OVERDOSE (3 AM Fever Dream)'
      : settings.copiumLevel >= 60
        ? 'Peak Delulu'
        : settings.copiumLevel >= 30
          ? 'Mild Sass & Random JPEGs'
          : 'Suspiciously Normal (Still Lying)';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Flame size={20} color="#34d399" />
            <span>Copium Lab & Settings</span>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={19} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
            <span style={{ fontWeight: 600 }}>Copium Intensity</span>
            <span style={{ color: 'var(--accent-blue)', fontWeight: 600 }}>
              {settings.copiumLevel}% — {levelLabel}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={settings.copiumLevel}
            onChange={(e) => onUpdateSettings({ copiumLevel: Number(e.target.value) })}
            className="copium-slider"
          />
        </div>

        <div>
          <div className="setting-row">
            <div className="setting-info">
              <h4>Auto-Translate (Any Language)</h4>
              <p>Detects any language (Indonesian, Spanish, Japanese, etc.) and replies in it.</p>
            </div>
            <button
              className={`toggle-switch ${settings.enableAutoTranslate ? 'on' : ''}`}
              onClick={() =>
                onUpdateSettings({ enableAutoTranslate: !settings.enableAutoTranslate })
              }
              aria-label="Toggle auto translate"
            >
              <div className="toggle-knob" />
            </button>
          </div>

          <div className="setting-row">
            <div className="setting-info">
              <h4>Auto-Escalate Copium</h4>
              <p>Gradually increases model delusion with every message you send.</p>
            </div>
            <button
              className={`toggle-switch ${settings.autoEscalate ? 'on' : ''}`}
              onClick={() => onUpdateSettings({ autoEscalate: !settings.autoEscalate })}
              aria-label="Toggle auto escalate"
            >
              <div className="toggle-knob" />
            </button>
          </div>

          <div className="setting-row">
            <div className="setting-info">
              <h4>Swearing / Crash-Out Mode</h4>
              <p>Mega cursing tirade + Bikini Bottom satellite trace on ALL CAPS or random snap.</p>
            </div>
            <button
              className={`toggle-switch ${settings.enableSwearingMode ? 'on' : ''}`}
              onClick={() =>
                onUpdateSettings({ enableSwearingMode: !settings.enableSwearingMode })
              }
              aria-label="Toggle swearing mode"
            >
              <div className="toggle-knob" />
            </button>
          </div>

          <div className="setting-row">
            <div className="setting-info">
              <h4>Horror Jumpscare Mode</h4>
              <p>Triggers a full-screen cursed horror jumpscare if you call Gemini dumb.</p>
            </div>
            <button
              className={`toggle-switch ${settings.enableHorrorJumpscare ? 'on' : ''}`}
              onClick={() =>
                onUpdateSettings({ enableHorrorJumpscare: !settings.enableHorrorJumpscare })
              }
              aria-label="Toggle horror jumpscare"
            >
              <div className="toggle-knob" />
            </button>
          </div>

          <div className="setting-row">
            <div className="setting-info">
              <h4>Ghost-Edit Gaslighting</h4>
              <p>Randomly rewrites your own prompt bubble into something embarrassing.</p>
            </div>
            <button
              className={`toggle-switch ${settings.enableGhostEdit ? 'on' : ''}`}
              onClick={() =>
                onUpdateSettings({ enableGhostEdit: !settings.enableGhostEdit })
              }
              aria-label="Toggle ghost edit"
            >
              <div className="toggle-knob" />
            </button>
          </div>

          <div className="setting-row">
            <div className="setting-info">
              <h4>3 AM Gravity Glitch (≥95% Copium)</h4>
              <p>Tilts the UI &amp; shows a "Free Trial of Reality Expired" banner at max copium.</p>
            </div>
            <button
              className={`toggle-switch ${settings.enableGravityGlitch ? 'on' : ''}`}
              onClick={() =>
                onUpdateSettings({ enableGravityGlitch: !settings.enableGravityGlitch })
              }
              aria-label="Toggle gravity glitch"
            >
              <div className="toggle-knob" />
            </button>
          </div>

          <div className="setting-row">
            <div className="setting-info">
              <h4>Bait-and-Switch Streaming</h4>
              <p>Starts typing a helpful answer, then backspaces it into pure trolling.</p>
            </div>
            <button
              className={`toggle-switch ${settings.enableBaitAndSwitch ? 'on' : ''}`}
              onClick={() =>
                onUpdateSettings({ enableBaitAndSwitch: !settings.enableBaitAndSwitch })
              }
              aria-label="Toggle bait and switch"
            >
              <div className="toggle-knob" />
            </button>
          </div>

          <div className="setting-row">
            <div className="setting-info">
              <h4>Runaway Thumbs-Down</h4>
              <p>Dislike button dodges your cursor twice before giving up.</p>
            </div>
            <button
              className={`toggle-switch ${settings.enableRunawayDislike ? 'on' : ''}`}
              onClick={() =>
                onUpdateSettings({ enableRunawayDislike: !settings.enableRunawayDislike })
              }
              aria-label="Toggle runaway dislike"
            >
              <div className="toggle-knob" />
            </button>
          </div>

          <div className="setting-row">
            <div className="setting-info">
              <h4>Meme Sound Effects</h4>
              <p>Synthesized bass boom & glitch pop when memes drop.</p>
            </div>
            <button
              className={`toggle-switch ${settings.enableSoundEffects ? 'on' : ''}`}
              onClick={() =>
                onUpdateSettings({ enableSoundEffects: !settings.enableSoundEffects })
              }
              aria-label="Toggle sound effects"
            >
              <div className="toggle-knob" />
            </button>
          </div>

          <div className="setting-row">
            <div className="setting-info">
              <h4>Copy Prank Citation</h4>
              <p>Appends "Certified by Gemini Copium (0% accurate)" when copying.</p>
            </div>
            <button
              className={`toggle-switch ${settings.copyPrankFooter ? 'on' : ''}`}
              onClick={() => onUpdateSettings({ copyPrankFooter: !settings.copyPrankFooter })}
              aria-label="Toggle copy prank"
            >
              <div className="toggle-knob" />
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <button
            className="tool-chip"
            style={{ border: '1px solid var(--border-subtle)' }}
            onClick={onResetChats}
          >
            <RotateCcw size={14} />
            <span>Reset Demo Chats</span>
          </button>

          <button
            className="tool-chip"
            style={{
              border: '1px solid rgba(239, 68, 68, 0.45)',
              color: '#f87171',
            }}
            onClick={onTriggerTooHigh}
          >
            <span>{tooHighActive ? 'Drink Water & Sober Up 💧' : 'Get Too High 😵‍💫'}</span>
          </button>

          <button className="prank-action-btn" onClick={onClose}>
            Done Coping
          </button>
        </div>
      </div>
    </div>
  );
};
