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
  Square,
  X,
} from 'lucide-react';
import { MODEL_LIST, MODEL_PERSONAS } from '../engine/personas';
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
  onToast: (msg: string) => void;
}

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
  onToast,
}) => {
  const [text, setText] = useState('');
  const [attachedImage, setAttachedImage] = useState<{
    dataUrl: string;
    name: string;
  } | null>(null);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const modelPickerRef = useRef<HTMLDivElement>(null);

  const currentModel = MODEL_PERSONAS[modelId];

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (modelPickerRef.current && !modelPickerRef.current.contains(e.target as Node)) {
        setModelMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const resizeTextarea = (el: HTMLTextAreaElement) => {
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  const handleSubmit = () => {
    if (disabled || isGenerating || rageQuitActive) return;
    const trimmed = text.trim();
    if (!trimmed && !attachedImage) return;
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
        {attachedImage && (
          <div className="composer-preview-bar">
            <div className="composer-preview-chip">
              <img src={attachedImage.dataUrl} alt="Upload preview" />
              <span style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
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
            <button
              className="icon-btn"
              style={{ width: 34, height: 34 }}
              title="Upload image for wildly wrong AI analysis"
              aria-label="Upload image"
              onClick={() => fileInputRef.current?.click()}
            >
              <Plus size={19} />
            </button>

            <button
              className={`tool-chip ${toolMode === 'deep-research' ? 'active' : ''}`}
              onClick={() => toggleTool('deep-research')}
              title="Scans 420+ fake sources for a 1-sentence useless conclusion"
            >
              <Globe size={15} />
              <span>Deep Research</span>
            </button>

            <button
              className={`tool-chip ${toolMode === 'deep-cope' ? 'active' : ''}`}
              onClick={() => toggleTool('deep-cope')}
              title="Maximum reassurance & long copium manifesto"
            >
              <Flame size={15} />
              <span>Deep Cope</span>
            </button>

            <button
              className={`tool-chip ${toolMode === 'cursed-image' ? 'active' : ''}`}
              onClick={() => toggleTool('cursed-image')}
              title="Guarantees a random internet meme reply"
            >
              <ImagePlus size={15} />
              <span>Random Meme</span>
            </button>

            <button
              className={`tool-chip ${toolMode === 'overthink' ? 'active' : ''}`}
              onClick={() => toggleTool('overthink')}
              title="Longer wall-of-text rant & feral Show Thinking logs"
            >
              <Brain size={15} />
              <span>Overthink</span>
            </button>
          </div>

          <div className="composer-tools-right">
            {/* Inline Gemini-style Model Picker Pill (all models are literally the same copium!) */}
            <div className="composer-model-wrap" ref={modelPickerRef}>
              <button
                className="composer-model-pill"
                onClick={() => setModelMenuOpen((o) => !o)}
                title="Switch Copium model (spoiler: every single one is the same)"
                aria-expanded={modelMenuOpen}
              >
                <span>{currentModel.shortName}</span>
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
              className="icon-btn"
              style={{ width: 36, height: 36 }}
              title="Use microphone"
              aria-label="Microphone"
              onClick={() =>
                onToast('Microphone ignored — I cannot hear you over the sound of my GPU fan.')
              }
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
