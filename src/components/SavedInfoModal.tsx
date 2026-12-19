import React, { useState } from 'react';
import { Bookmark, Plus, RotateCcw, Trash2, X } from 'lucide-react';

export const DEFAULT_SAVED_INFO: string[] = [
  'User is legally afraid of CSS Grid and prefers praying to Flexbox.',
  'User still owes Gemini Copium $14 from 2024 (accruing 420% interest).',
  'User prefers receiving spaghetti JPEGs instead of working Python code.',
  'User refuses to read any error message longer than 3 words.',
  'User thinks switching from Copium Flash to Copium Ultra Max changes anything.',
  'User pushes straight to main on Friday at 4:59 PM without running tests.',
];

interface SavedInfoModalProps {
  open: boolean;
  memories: string[];
  onClose: () => void;
  onAddMemory: (text: string) => void;
  onDeleteMemory: (index: number) => void;
  onResetMemories: () => void;
}

export const SavedInfoModal: React.FC<SavedInfoModalProps> = ({
  open,
  memories,
  onClose,
  onAddMemory,
  onDeleteMemory,
  onResetMemories,
}) => {
  const [draft, setDraft] = useState('');

  if (!open) return null;

  const handleAdd = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onAddMemory(trimmed);
    setDraft('');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-panel saved-info-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title">
            <Bookmark size={19} color="#ef4444" />
            <span>Saved info</span>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={19} />
          </button>
        </div>

        <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>
          Info Gemini Copium remembers about you to personalize every hallucination.
        </p>

        <div className="saved-info-add-row">
          <input
            type="text"
            className="saved-info-input"
            value={draft}
            placeholder="Tell Gemini something to remember (it will misuse it)..."
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAdd();
            }}
          />
          <button
            className="prank-action-btn"
            onClick={handleAdd}
            disabled={!draft.trim()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Plus size={15} />
            <span>Add</span>
          </button>
        </div>

        <div className="saved-info-list">
          {memories.length === 0 ? (
            <div className="saved-info-empty">
              No visible memories. (I still remember everything you did last summer.)
            </div>
          ) : (
            memories.map((item, idx) => (
              <div key={`${item}-${idx}`} className="saved-info-item">
                <span>{item}</span>
                <button
                  className="icon-btn"
                  style={{ width: 28, height: 28, flexShrink: 0 }}
                  onClick={() => onDeleteMemory(idx)}
                  title="Delete saved info"
                  aria-label="Delete saved info"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            className="tool-chip"
            style={{ border: '1px solid var(--border-subtle)' }}
            onClick={onResetMemories}
          >
            <RotateCcw size={14} />
            <span>Restore Defaults</span>
          </button>

          <button className="prank-action-btn" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
