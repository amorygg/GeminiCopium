import React from 'react';
import {
  Bookmark,
  Flame,
  HelpCircle,
  Menu,
  MessageSquare,
  Plus,
  Settings,
  Trash2,
} from 'lucide-react';
import { ChatSession } from '../types/chat';

interface SidebarProps {
  sessions: ChatSession[];
  activeSessionId: string | null;
  collapsed: boolean;
  mobileOpen: boolean;
  copiumLevel: number;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onNewChat: () => void;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string, e: React.MouseEvent) => void;
  onOpenSavedInfo: () => void;
  onOpenSettings: () => void;
  onShowHelp: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  sessions,
  activeSessionId,
  collapsed,
  mobileOpen,
  copiumLevel,
  onToggleCollapse,
  onCloseMobile,
  onNewChat,
  onSelectSession,
  onDeleteSession,
  onOpenSavedInfo,
  onOpenSettings,
  onShowHelp,
}) => {
  const isOverdose = copiumLevel >= 80;

  return (
    <>
      <div
        className={`mobile-backdrop ${mobileOpen ? 'visible' : ''}`}
        onClick={onCloseMobile}
      />
      <aside
        className={`gemini-sidebar ${collapsed ? 'collapsed' : ''} ${
          mobileOpen ? 'mobile-open' : ''
        }`}
      >
        <div className="sidebar-top">
          <button
            className="icon-btn"
            onClick={() => {
              if (mobileOpen) onCloseMobile();
              else onToggleCollapse();
            }}
            title={collapsed ? 'Expand menu' : 'Collapse menu'}
            aria-label="Toggle sidebar"
          >
            <Menu size={20} />
          </button>
        </div>

        <button
          className="new-chat-btn"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          title="New chat"
        >
          <Plus size={19} />
          {(!collapsed || mobileOpen) && <span>New chat</span>}
        </button>

        {(!collapsed || mobileOpen) && (
          <>
            <div className="sidebar-section-label">Recent</div>
            <div className="sidebar-history">
              {sessions.map((session) => (
                <div
                  key={session.id}
                  role="button"
                  tabIndex={0}
                  className={`history-item ${session.id === activeSessionId ? 'active' : ''}`}
                  onClick={() => {
                    onSelectSession(session.id);
                    onCloseMobile();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      onSelectSession(session.id);
                      onCloseMobile();
                    }
                  }}
                >
                  <MessageSquare size={15} style={{ flexShrink: 0 }} />
                  <span className="history-item-title">{session.title}</span>
                  <button
                    className="history-delete-btn"
                    title="Delete chat"
                    aria-label="Delete chat"
                    onClick={(e) => onDeleteSession(session.id, e)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="sidebar-footer">
          {(!collapsed || mobileOpen) && (
            <div
              className="copium-pill-meter"
              onClick={onOpenSettings}
              role="button"
              tabIndex={0}
              title="Click to tune Copium Lab"
            >
              <div className="copium-pill-row">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Flame size={14} color={isOverdose ? '#34d399' : '#a8c7fa'} />
                  Copium Level
                </span>
                <span style={{ color: isOverdose ? '#34d399' : 'var(--accent-blue)' }}>
                  {copiumLevel}% {isOverdose ? '🔥' : ''}
                </span>
              </div>
              <div className="copium-bar-track">
                <div
                  className={`copium-bar-fill ${isOverdose ? 'overdose' : ''}`}
                  style={{ width: `${copiumLevel}%` }}
                />
              </div>
            </div>
          )}

          <button
            className="sidebar-footer-btn"
            onClick={() => {
              onOpenSavedInfo();
              onCloseMobile();
            }}
            title="Saved info"
          >
            <Bookmark size={18} />
            {(!collapsed || mobileOpen) && <span>Saved info</span>}
          </button>

          <button className="sidebar-footer-btn" onClick={onShowHelp} title="Help">
            <HelpCircle size={18} />
            {(!collapsed || mobileOpen) && <span>Help</span>}
          </button>

          <button className="sidebar-footer-btn" onClick={onOpenSettings} title="Copium Lab & Settings">
            <Settings size={18} />
            {(!collapsed || mobileOpen) && <span>Settings & Copium Lab</span>}
          </button>
        </div>
      </aside>
    </>
  );
};
