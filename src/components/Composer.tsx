import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Brain,
  Check,
  ChevronDown,
  Flame,
  Globe,
  ImagePlus,
  Mic,
  Plus,
  SlidersHorizontal,
  Square,
  Upload,
  X,
} from 'lucide-react';
import { MODEL_LIST, MODEL_PERSONAS } from '../engine/personas';
import { unlockAudio } from '../engine/soundEffects';
import { ModelId, ToolMode } from '../types/chat';

interface ComposerProps {
  disabled: boolean;
  isGenerating: boolean;
  rageQuitActive: boolean;
  modelId: ModelId;
  toolMode: ToolMode;
  onSelectModel: (id: ModelId) => void;
  onChangeToolMode: (mode: ToolMode) => void;
  onSend: (text: string, image?: { dataUrl: string; name: string }) => void;
  onStop: () => void;
  onBegToReturn: () => void;
  onOpenLive: () => void;
  onToast: (msg: string) => void;
}

const TOOL_META: Record<
  Exclude<ToolMode, 'none'>,
  { label: string; sub: string; icon: React.ComponentType<{ size?: number }> }
> = {
  'deep-research': {
    label: 'Deep Research',
    sub: 'Scan 420+ sources for an exhaustive report',
    icon: Globe,
  },
  'deep-cope': {
    label: 'Deep Cope',
    sub: 'Maximum reassurance & copium manifesto',
    icon: Flame,
  },
  'cursed-image': {
    label: 'Random Meme',
    sub: 'Guarantees an internet meme reply',
    icon: ImagePlus,
  },
  overthink: {
    label: 'Overthink',
    sub: 'Extended essays & deep reasoning traces',
    icon: Brain,
  },
};

export const Composer: React.FC<ComposerProps> = ({
  disabled,
  isGenerating,
  rageQuitActive,
  modelId,
  toolMode,
  onSelectModel,
  onChangeToolMode,
  onSend,
  onStop,
  onBegToReturn,
  onOpenLive,
  onToast,
}) => {
  const [text, setText] = useState('');
  const [attachedImage, setAttachedImage] = useState<{
    dataUrl: string;
    name: string;
  } | null>(null);
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const plusMenuRef = useRef<HTMLDivElement>(null);
  const modelPickerRef = useRef<HTMLDivElement>(null);

  const currentModel = MODEL_PERSONAS[modelId];
  const activeToolInfo = toolMode !== 'none' ? TOOL_META[toolMode] : null;
  const ActiveToolIcon = activeToolInfo?.icon;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (modelPickerRef.current && !modelPickerRef.current.contains(e.target as Node)) {
        setModelMenuOpen(false);
      }
      if (plusMenuRef.current && !plusMenuRef.current.contains(e.target as Node)) {
        setPlusMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const resizeTextarea = (el: HTMLTextAreaElement) => {
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
  };

  const handleSubmit = () => {
    if (disabled || isGenerating || rageQuitActive) return;
    const trimmed = text.trim();
    if (!trimmed && !attachedImage) return;
    unlockAudio();
    onSend(trimmed || 'What is in this image?', attachedImage ?? undefined);
    setText('');
    setAttachedImage(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onToast('Only images allowed (so I can confidently misidentify them).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachedImage({ dataUrl: reader.result, name: file.name });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleTool = (mode: ToolMode) => {
    onChangeToolMode(toolMode === mode ? 'none' : mode);
  };

  return (
    <div className="composer-outer">
      {rageQuitActive && (
        <div className="rage-quit-banner">
          <span>
            <strong>Gemini Copium has left the chat.</strong> You pushed its 0.14 braincells too far.
          </span>
          <button className="prank-action-btn" onClick={onBegToReturn}>
            Beg Gemini to Come Back 🙏
          </button>
        </div>
      )}

      <div className={`composer-box ${rageQuitActive ? 'composer-locked' : ''}`}>
        {(attachedImage || activeToolInfo) && (
          <div className="composer-preview-bar">
            {attachedImage && (
              <div className="composer-preview-chip">
                <img src={attachedImage.dataUrl} alt="Upload preview" />
                <span
                  style={{
                    maxWidth: 160,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {attachedImage.name}
                </span>
                <button
                  className="icon-btn"
                  style={{ width: 22, height: 22 }}
                  onClick={() => setAttachedImage(null)}
                  aria-label="Remove image"
                >
                  <X size={13} />
                </button>
              </div>
            )}

            {activeToolInfo && ActiveToolIcon && (
              <div
                className={`composer-active-mode-pill ${
                  toolMode !== 'overthink' ? 'mobile-only-active-pill' : ''
                }`}
              >
                <ActiveToolIcon size={14} />
                <span>{activeToolInfo.label}</span>
                <button
                  className="icon-btn"
                  style={{ width: 20, height: 20 }}
                  onClick={() => onChangeToolMode('none')}
                  aria-label={`Disable ${activeToolInfo.label}`}
                >
                  <X size={12} />
                </button>
              </div>
            )}
          </div>
        )}

        <textarea
          ref={textareaRef}
          className="composer-textarea"
          rows={1}
          value={text}
          placeholder="Ask Gemini Copium"
          onChange={(e) => {
            setText(e.target.value);
            resizeTextarea(e.target);
          }}
          onKeyDown={handleKeyDown}
        />

        <div className="composer-controls-row">
          <div className="composer-tools-left">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />

            {/* + Popover Menu (Upload image + Overthink on desktop, ALL tools on mobile!) */}
            <div className="plus-menu-wrap" ref={plusMenuRef}>
              <button
                className={`icon-btn ${plusMenuOpen || toolMode === 'overthink' ? 'plus-btn-active' : ''}`}
                style={{ width: 34, height: 34 }}
                title="Add image or tools"
                aria-label="More options"
                aria-expanded={plusMenuOpen}
                onClick={() => setPlusMenuOpen((o) => !o)}
              >
                <Plus size={19} />
              </button>

              {/* Mobile-only compact "Tools" chip that toggles the same clean menu */}
              <button
                className={`tool-chip mobile-tools-trigger ${toolMode !== 'none' ? 'active' : ''}`}
                onClick={() => setPlusMenuOpen((o) => !o)}
                aria-expanded={plusMenuOpen}
              >
                <SlidersHorizontal size={14} />
                <span>Tools</span>
              </button>

              {plusMenuOpen && (
                <div className="plus-popover-menu" role="menu">
                  <button
                    className="plus-menu-item"
                    onClick={() => {
                      setPlusMenuOpen(false);
                      fileInputRef.current?.click();
                    }}
                  >
                    <Upload size={16} />
                    <div className="plus-menu-item-text">
                      <span className="plus-menu-item-title">Upload image</span>
                      <span className="plus-menu-item-sub">Analyze any photo with 99.97% confidence</span>
                    </div>
                  </button>

                  {(Object.keys(TOOL_META) as Array<Exclude<ToolMode, 'none'>>).map((key) => {
                    const meta = TOOL_META[key];
                    const Icon = meta.icon;
                    const isMobileOnly = key !== 'overthink';
                    return (
                      <button
                        key={key}
                        className={`plus-menu-item ${toolMode === key ? 'active' : ''} ${
                          isMobileOnly ? 'mobile-menu-only-item' : ''
                        }`}
                        onClick={() => {
                          toggleTool(key);
                          setPlusMenuOpen(false);
                        }}
                      >
                        <Icon size={16} />
                        <div className="plus-menu-item-text">
                          <span className="plus-menu-item-title">{meta.label}</span>
                          <span className="plus-menu-item-sub">{meta.sub}</span>
                        </div>
                        {toolMode === key && (
                          <Check size={15} color="var(--accent-blue)" style={{ marginLeft: 'auto' }} />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Desktop inline tool chips (hidden on narrow mobile screens so Send/Model never clip!) */}
            <button
              className={`tool-chip desktop-tool-chip ${toolMode === 'deep-research' ? 'active' : ''}`}
              onClick={() => toggleTool('deep-research')}
              title="Scans 420+ sources for an exhaustive research report"
            >
              <Globe size={15} />
              <span>Deep Research</span>
            </button>

            <button
              className={`tool-chip desktop-tool-chip ${toolMode === 'deep-cope' ? 'active' : ''}`}
              onClick={() => toggleTool('deep-cope')}
              title="Maximum reassurance & copium manifesto"
            >
              <Flame size={15} />
              <span>Deep Cope</span>
            </button>

            <button
              className={`tool-chip desktop-tool-chip ${toolMode === 'cursed-image' ? 'active' : ''}`}
              onClick={() => toggleTool('cursed-image')}
              title="Guarantees an internet meme reply"
            >
              <ImagePlus size={15} />
              <span>Random Meme</span>
            </button>
          </div>

          <div className="composer-tools-right">
            <div className="composer-model-wrap" ref={modelPickerRef}>
              <button
                className="composer-model-pill"
                onClick={() => setModelMenuOpen((o) => !o)}
                title="Switch Gemini Copium model"
                aria-expanded={modelMenuOpen}
              >
                <span className="composer-model-label">{currentModel.shortName}</span>
                <ChevronDown size={14} />
              </button>

              {modelMenuOpen && (
                <div className="composer-model-menu" role="menu">
                  <div className="model-dropdown-header">
                    Select Model (100% Same Copium)
                  </div>
                  {MODEL_LIST.map((m) => (
                    <button
                      key={m.id}
                      className={`model-option ${m.id === modelId ? 'selected' : ''}`}
                      onClick={() => {
                        onSelectModel(m.id);
                        setModelMenuOpen(false);
                      }}
                    >
                      <div className="model-option-top">
                        <span className="model-option-name">{m.name}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <span className="model-badge">{m.badge}</span>
                          {m.id === modelId && <Check size={14} color="var(--accent-blue)" />}
                        </span>
                      </div>
                      <span className="model-option-desc">{m.tagline}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              className="icon-btn composer-mic-btn"
              style={{ width: 34, height: 34 }}
              title="Start Gemini Live voice call"
              aria-label="Gemini Live voice call"
              onClick={onOpenLive}
            >
              <Mic size={18} />
            </button>

            {isGenerating ? (
              <button
                className="send-btn"
                onClick={onStop}
                title="Stop hallucinating"
                aria-label="Stop generating"
              >
                <Square size={14} fill="currentColor" />
              </button>
            ) : (
              <button
                className="send-btn"
                onClick={handleSubmit}
                disabled={rageQuitActive || (!text.trim() && !attachedImage)}
                title="Send message"
                aria-label="Send message"
              >
                <ArrowUp size={19} strokeWidth={2.4} />
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="composer-disclaimer">
        Gemini Copium makes stuff up on purpose. All 6 models are literally the exact same copium.
      </p>
    </div>
  );
};
