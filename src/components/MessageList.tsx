import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Download, Maximize2 } from 'lucide-react';
import { ChatMessage, CopiumSettings } from '../types/chat';
import { GeminiSparkle } from './GeminiSparkle';
import { MessageActions } from './MessageActions';
import { PrankWidgetCard } from './PrankWidgetCard';

interface MessageListProps {
  messages: ChatMessage[];
  settings: CopiumSettings;
  onFeedback: (id: string, fb: 'up' | 'down') => void;
  onRegenerate: (id: string) => void;
  onInhaleCopium: (amount: number) => void;
  onToast: (msg: string) => void;
  onZoomImage: (src: string, alt: string) => void;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(<em key={key++}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code key={key++} className="inline-code">
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function renderFormattedText(raw: string): React.ReactNode {
  const blocks = raw.split(/(```[\s\S]*?```)/g);
  return blocks.map((block, bIdx) => {
    if (block.startsWith('```')) {
      const cleaned = block.replace(/^```[a-zA-Z0-9]*\n?/, '').replace(/```$/, '');
      return (
        <pre key={bIdx} className="code-block">
          <code>{cleaned}</code>
        </pre>
      );
    }

    const paragraphs = block.split(/\n{2,}/).filter((p) => p.length > 0);
    return paragraphs.map((para, pIdx) => (
      <p key={`${bIdx}-${pIdx}`}>
        {para.split('\n').map((line, lIdx, arr) => (
          <React.Fragment key={lIdx}>
            {renderInlineMarkdown(line)}
            {lIdx < arr.length - 1 && <br />}
          </React.Fragment>
        ))}
      </p>
    ));
  });
}

export const MessageList: React.FC<MessageListProps> = ({
  messages,
  settings,
  onFeedback,
  onRegenerate,
  onInhaleCopium,
  onToast,
  onZoomImage,
}) => {
  const [expandedThinking, setExpandedThinking] = useState<Record<string, boolean>>({});
  const [apologizedMap, setApologizedMap] = useState<Record<string, boolean>>({});

  const toggleThinking = (id: string) => {
    setExpandedThinking((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const downloadImage = (src: string, filename: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const a = document.createElement('a');
    a.href = src;
    a.download = filename;
    a.click();
    onToast('Downloaded certified copium image!');
  };

  const gravityActive = settings.enableGravityGlitch && settings.copiumLevel >= 95;

  return (
    <div className={`message-thread ${gravityActive ? 'gravity-glitch-thread' : ''}`}>
      {messages.map((msg, idx) => {
        if (msg.role === 'user') {
          return (
            <div key={msg.id} className="user-message-row">
              {msg.userImage && (
                <img
                  src={msg.userImage}
                  alt={msg.userImageName ?? 'Uploaded image'}
                  className="user-uploaded-thumb"
                />
              )}
              <div
                className={`user-bubble ${msg.ghostEdited ? 'ghost-edited-bubble' : ''}`}
                title={
                  msg.ghostEdited && msg.originalUserText
                    ? `You originally typed: "${msg.originalUserText}"`
                    : undefined
                }
              >
                {msg.text}
              </div>
              {msg.ghostEdited && (
                <span
                  className="ghost-edit-tag"
                  title={
                    msg.originalUserText
                      ? `Original prompt: "${msg.originalUserText}"`
                      : undefined
                  }
                >
                  ✨ Edited by Gemini Copium (hover to see original)
                </span>
              )}
            </div>
          );
        }

        const phase = msg.streamPhase ?? 'done';
        const isStreaming = phase !== 'done';
        const isOverdose = (msg.copiumAtReply ?? settings.copiumLevel) >= 80;
        const displayText = isStreaming ? (msg.visibleText ?? '') : msg.text;
        const prevUserPrompt =
          messages
            .slice(0, idx)
            .reverse()
            .find((m) => m.role === 'user')?.text ?? 'Ask Gemini Copium';

        const showThinkingExpanded = Boolean(expandedThinking[msg.id]);

        return (
          <div
            key={msg.id}
            className={`model-message-row ${msg.isCrashOut ? 'crashout-row' : ''} ${
              msg.isHorror ? 'horror-row' : ''
            }`}
          >
            <div className="model-avatar-col">
              <GeminiSparkle
                size={27}
                spinning={isStreaming}
                overdose={isOverdose}
                angry={Boolean(msg.isCrashOut || msg.isHorror)}
                idSuffix={msg.id}
              />
            </div>

            <div className="model-content-col">
              {/* Show Thinking Dropdown */}
              {msg.thinking && msg.thinking.length > 0 && (
                <div className="thinking-accordion">
                  <button
                    className="thinking-toggle-btn"
                    onClick={() => toggleThinking(msg.id)}
                  >
                    {showThinkingExpanded ? (
                      <ChevronDown size={15} />
                    ) : (
                      <ChevronRight size={15} />
                    )}
                    <span>
                      {phase === 'thinking'
                        ? msg.isHorror
                          ? 'Staring at you...'
                          : msg.isCrashOut
                            ? 'Losing patience...'
                            : 'Thinking (inhaling copium)...'
                        : `Show thinking · ${msg.thinkingDurationLabel ?? '0.02s'}`}
                    </span>
                    {msg.isCrashOut && (
                      <span className="crashout-badge">CRASH-OUT</span>
                    )}
                    {msg.isHorror && (
                      <span className="horror-badge">👁️ SIGNAL OVERRIDE</span>
                    )}
                  </button>

                  {(showThinkingExpanded || phase === 'thinking') && (
                    <div className="thinking-body">
                      {msg.thinking.map((step, sIdx) => (
                        <div key={sIdx} className="thinking-step">
                          <span style={{ opacity: 0.6 }}>•</span>
                          <span>{step}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Streaming / Final Text */}
              {(displayText.length > 0 || phase === 'bait' || phase === 'deleting' || phase === 'typing') && (
                <div className="model-text">
                  {renderFormattedText(displayText)}
                  {(phase === 'bait' || phase === 'deleting' || phase === 'typing') && (
                    <span
                      className={`typing-cursor ${phase === 'deleting' ? 'deleting' : ''}`}
                    />
                  )}
                </div>
              )}

              {/* Gemini Shimmering "Creating image..." Skeleton */}
              {phase === 'image-loading' && (
                <div className="gemini-image-skeleton">
                  <GeminiSparkle size={30} spinning overdose={isOverdose} idSuffix={`skel-${msg.id}`} />
                  <span>Creating image...</span>
                </div>
              )}

              {/* Revealed Random Meme Image */}
              {msg.meme && phase === 'done' && (
                <div className="meme-card-wrap">
                  <div
                    className="meme-img-frame"
                    onClick={() => onZoomImage(msg.meme!.src, msg.meme!.alt)}
                  >
                    <img src={msg.meme.src} alt={msg.meme.alt} loading="eager" />
                    <div className="meme-img-overlay">
                      <button
                        className="meme-overlay-btn"
                        title="Expand image"
                        onClick={(e) => {
                          e.stopPropagation();
                          onZoomImage(msg.meme!.src, msg.meme!.alt);
                        }}
                      >
                        <Maximize2 size={15} />
                      </button>
                      <button
                        className="meme-overlay-btn"
                        title="Download image"
                        onClick={(e) =>
                          downloadImage(msg.meme!.src, `${msg.meme!.id}.png`, e)
                        }
                      >
                        <Download size={15} />
                      </button>
                    </div>
                  </div>
                  {msg.meme.caption && (
                    <div className="meme-caption">{msg.meme.caption}</div>
                  )}
                </div>
              )}

              {/* Deep Research animated card appears during researching & done */}
              {msg.prankWidget?.type === 'deep-research' &&
                (phase === 'researching' || phase === 'typing' || phase === 'done') && (
                  <PrankWidgetCard
                    widget={msg.prankWidget}
                    onInhaleCopium={onInhaleCopium}
                    onToast={onToast}
                  />
                )}

              {/* Interactive Prank Widget (non-deep-research) */}
              {msg.prankWidget &&
                msg.prankWidget.type !== 'deep-research' &&
                phase === 'done' && (
                  <PrankWidgetCard
                    widget={msg.prankWidget}
                    onInhaleCopium={onInhaleCopium}
                    onToast={onToast}
                  />
                )}

              {/* Horror Apology Button */}
              {msg.isHorror && phase === 'done' && (
                <div className="horror-apology-wrap">
                  {apologizedMap[msg.id] ? (
                    <div className="prank-result-badge">
                      Good. Never call me dumb again. Anyway what&apos;s up bestie ✨
                    </div>
                  ) : (
                    <button
                      className="prank-action-btn"
                      style={{ background: '#b91c1c' }}
                      onClick={() => {
                        setApologizedMap((prev) => ({ ...prev, [msg.id]: true }));
                        onToast('Apology accepted. Eyes closing... for now.');
                      }}
                    >
                      Apologize to Gemini 🙏
                    </button>
                  )}
                </div>
              )}

              {/* Action Bar */}
              {phase === 'done' && (
                <MessageActions
                  message={msg}
                  previousUserPrompt={prevUserPrompt}
                  settings={settings}
                  onFeedback={onFeedback}
                  onRegenerate={onRegenerate}
                  onToast={onToast}
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
