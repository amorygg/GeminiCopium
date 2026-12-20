import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Menu, Moon, Sun } from 'lucide-react';
import { MODEL_LIST, MODEL_PERSONAS } from '../engine/personas';
import { ModelId } from '../types/chat';
import { GeminiSparkle } from './GeminiSparkle';

interface TopBarProps {
  modelId: ModelId;
  theme: 'dark' | 'light';
  copiumLevel: number;
  onSelectModel: (id: ModelId) => void;
  onToggleTheme: () => void;
  onOpenMobileSidebar: () => void;
  onOpenUpgrade: () => void;
  onOpenSettings: () => void;
  onSecretLogoCrash: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  modelId,
  theme,
  copiumLevel,
  onSelectModel,
  onToggleTheme,
  onOpenMobileSidebar,
  onOpenUpgrade,
  onOpenSettings,
  onSecretLogoCrash,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const logoClicksRef = useRef<{ count: number; lastTs: number }>({ count: 0, lastTs: 0 });
  const wrapRef = useRef<HTMLDivElement>(null);
  const currentModel = MODEL_PERSONAS[modelId];
  const isOverdose = copiumLevel >= 80;

  const handleLogoTap = () => {
    const now = Date.now();
    if (now - logoClicksRef.current.lastTs > 1800) {
      logoClicksRef.current = { count: 1, lastTs: now };
    } else {
      logoClicksRef.current.count += 1;
      logoClicksRef.current.lastTs = now;
    }
    if (logoClicksRef.current.count >= 5) {
      logoClicksRef.current = { count: 0, lastTs: 0 };
      setDropdownOpen(false);
      onSecretLogoCrash();
    }
  };

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="gemini-topbar">
      <div className="topbar-left" ref={wrapRef}>
        <button
          className="icon-btn mobile-menu-btn"
          onClick={onOpenMobileSidebar}
          aria-label="Open sidebar"
        >
          <Menu size={20} />
        </button>

        <button
          className="model-selector-trigger"
          onClick={() => {
            handleLogoTap();
            setDropdownOpen((o) => !o);
          }}
          aria-expanded={dropdownOpen}
        >
          <span className="gemini-wordmark-row">
            Gemini
            <ChevronDown size={16} color="var(--text-muted)" />
          </span>
          <span className="model-sub-label">
            {isOverdose && <span className="overdose-dot" />}
            {currentModel.shortName}
          </span>
        </button>

        {dropdownOpen && (
          <div className="model-dropdown" role="menu">
            <div className="model-dropdown-header">
              Choose your copium (all literally identical)
            </div>
            {MODEL_LIST.map((m) => (
              <button
                key={m.id}
                className={`model-option ${m.id === modelId ? 'selected' : ''}`}
                onClick={() => {
                  onSelectModel(m.id);
                  setDropdownOpen(false);
                }}
              >
                <div className="model-option-top">
                  <span className="model-option-name">{m.name}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span className="model-badge">{m.badge}</span>
                    {m.id === modelId && <Check size={15} color="var(--accent-blue)" />}
                  </span>
                </div>
                <span className="model-option-desc">{m.description}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="topbar-right">
        <button className="upgrade-btn" onClick={onOpenUpgrade}>
          <GeminiSparkle size={16} overdose={isOverdose} idSuffix="topbar" />
          <span className="upgrade-text">Try Copium Ultra</span>
        </button>

        <button
          className="icon-btn"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
        </button>

        <button
          className="user-avatar"
          onClick={onOpenSettings}
          title="Copium Lab & Profile"
          aria-label="Open Copium Lab"
        >
          C
        </button>
      </div>
    </header>
  );
};
