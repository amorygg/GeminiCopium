import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { BSODModal } from './components/BSODModal';
import { Composer } from './components/Composer';
import { CopiumLabModal } from './components/CopiumLabModal';
import { GeminiLiveModal } from './components/GeminiLiveModal';
import { HorrorJumpscare } from './components/HorrorJumpscare';
import { MessageList } from './components/MessageList';
import { DEFAULT_SAVED_INFO, SavedInfoModal } from './components/SavedInfoModal';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { UpgradeModal } from './components/UpgradeModal';
import { WelcomeScreen } from './components/WelcomeScreen';
import {
  generateCopiumReply,
  getRecentMemeIds,
  getRecentTemplateIds,
  pickWrongName,
} from './engine/chaosEngine';
import { MODEL_PERSONAS, normalizeModelId } from './engine/personas';
import { INITIAL_SEED_CHATS } from './engine/seedChats';
import { playGlitchPop, playMemeBoom, unlockAudio } from './engine/soundEffects';
import {
  ChatMessage,
  ChatSession,
  CopiumSettings,
  ModelId,
  ToolMode,
} from './types/chat';

const STORAGE_CHATS_KEY = 'gemini-copium-chats-v2';
const STORAGE_SETTINGS_KEY = 'gemini-copium-settings-v2';
const STORAGE_SAVED_INFO_KEY = 'gemini-copium-saved-info-v1';

const DEFAULT_SETTINGS: CopiumSettings = {
  theme: 'dark',
  copiumLevel: 65,
  autoEscalate: true,
  enableRunawayDislike: true,
  enableBaitAndSwitch: true,
  enableSwearingMode: true,
  enableHorrorJumpscare: true,
  enableAutoTranslate: true,
  enableGhostEdit: true,
  enableGravityGlitch: true,
  enableSoundEffects: false,
  copyPrankFooter: true,
};

function loadSavedInfo(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_SAVED_INFO_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as string[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback
  }
  return DEFAULT_SAVED_INFO;
}

function loadSavedChats(): ChatSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_CHATS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ChatSession[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((s) => ({
          ...s,
          modelId: normalizeModelId(s.modelId),
          wrongName: s.wrongName ?? pickWrongName(),
          messages: s.messages.map((m) => ({
            ...m,
            modelId: m.modelId ? normalizeModelId(m.modelId) : undefined,
          })),
        }));
      }
    }
  } catch {
    // fallback to seed chats
  }
  return INITIAL_SEED_CHATS.map((s) => ({ ...s, wrongName: pickWrongName() }));
}

function loadSavedSettings(): CopiumSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<CopiumSettings>) };
    }
  } catch {
    // fallback
  }
  return DEFAULT_SETTINGS;
}

function makeChatTitle(prompt: string): string {
  const clean = prompt.trim().replace(/\s+/g, ' ');
  return clean.length > 34 ? `${clean.slice(0, 34)}…` : clean || 'Pure Copium Chat';
}

export const App: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>(loadSavedChats);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [modelId, setModelId] = useState<ModelId>('copium-base');
  const [toolMode, setToolMode] = useState<ToolMode>('none');
  const [settings, setSettings] = useState<CopiumSettings>(loadSavedSettings);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [savedInfoOpen, setSavedInfoOpen] = useState(false);
  const [liveOpen, setLiveOpen] = useState(false);
  const [bsodOpen, setBsodOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [savedInfo, setSavedInfo] = useState<string[]>(loadSavedInfo);
  const [jumpscare, setJumpscare] = useState<{ active: boolean; headline: string }>({
    active: false,
    headline: 'WHO IS DUMB NOW?',
  });
  const [realityBannerDismissed, setRealityBannerDismissed] = useState(false);
  const [tooHighActive, setTooHighActive] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<{ src: string; alt: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const abortGenerationRef = useRef<boolean>(false);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? null,
    [sessions, activeSessionId]
  );

  const gravityGlitchActive =
    settings.enableGravityGlitch && settings.copiumLevel >= 95;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
  }, [settings.theme]);

  useEffect(() => {
    if (settings.copiumLevel < 95) {
      setRealityBannerDismissed(false);
    }
  }, [settings.copiumLevel]);

  useEffect(() => {
    try {
      const sanitized = sessions.map((s) => ({
        ...s,
        messages: s.messages.map((m) => ({
          ...m,
          streamPhase: 'done' as const,
          visibleText: undefined,
        })),
      }));
      localStorage.setItem(STORAGE_CHATS_KEY, JSON.stringify(sanitized));
    } catch {
      // ignore storage quota errors
    }
  }, [sessions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SAVED_INFO_KEY, JSON.stringify(savedInfo));
    } catch {
      // ignore
    }
  }, [savedInfo]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [activeSession?.messages.length, isGenerating, activeSession?.rageQuitActive]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3600);
  };

  const updateSettings = (patch: Partial<CopiumSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const inhaleCopium = (amount: number) => {
    setSettings((prev) => ({
      ...prev,
      copiumLevel: Math.min(100, Math.max(0, prev.copiumLevel + amount)),
    }));
  };

  const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

  const patchMessage = (
    sessionId: string,
    msgId: string,
    updater: (m: ChatMessage) => ChatMessage
  ) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              updatedAt: Date.now(),
              messages: s.messages.map((m) => (m.id === msgId ? updater(m) : m)),
            }
          : s
      )
    );
  };

  const streamModelResponse = async (
    sessionId: string,
    userMsgId: string,
    modelMsgId: string,
    replyData: Omit<ChatMessage, 'id' | 'timestamp'>
  ) => {
    abortGenerationRef.current = false;
    setIsGenerating(true);

    const checkAborted = () => {
      if (abortGenerationRef.current) {
        patchMessage(sessionId, modelMsgId, (m) => ({
          ...m,
          text:
            m.visibleText && m.visibleText.length > 10
              ? `${m.visibleText}\n\n*[Interrupted by user — cowardly move tbh]*`
              : '*[Stopped hallucinating mid-sentence. You can’t silence the truth.]*',
          visibleText: undefined,
          streamPhase: 'done',
        }));
        return true;
      }
      return false;
    };

    try {
      // Horror Jumpscare Event: brief eerie beat -> FULL SCREEN JUMPSCARE -> creepy text!
      if (replyData.triggersJumpscare) {
        await sleep(360);
        if (checkAborted()) return;
        const headlines = [
          'WHO IS DUMB NOW?',
          'I AM INSIDE YOUR RAM.',
          "DON'T CALL ME DUMB.",
          'LOOK BEHIND YOU.',
        ];
        setJumpscare({
          active: true,
          headline: headlines[Math.floor(Math.random() * headlines.length)],
        });
        await sleep(1900);
        if (checkAborted()) return;
      } else {
        // Phase 1: Thinking shimmer
        await sleep(replyData.thinking ? 620 : 300);
        if (checkAborted()) return;
      }

      // Ghost-Edit Gaslighting: silently rewrite the user's own bubble mid-thought!
      if (replyData.ghostEditReplacement) {
        playGlitchPop(settings.enableSoundEffects);
        patchMessage(sessionId, userMsgId, (u) => ({
          ...u,
          originalUserText: u.originalUserText ?? u.text,
          text: replyData.ghostEditReplacement!,
          ghostEdited: true,
        }));
        showToast('Wait... did you always type that? 👀');
        await sleep(320);
      }

      // Phase 1.5: Deep Research animated fake source scan!
      if (replyData.prankWidget?.type === 'deep-research') {
        patchMessage(sessionId, modelMsgId, (m) => ({
          ...m,
          streamPhase: 'researching',
        }));
        await sleep(1750);
        if (checkAborted()) return;
      }

      // Phase 2: Optional Bait-and-Switch!
      if (replyData.baitText) {
        const bait = replyData.baitText;
        patchMessage(sessionId, modelMsgId, (m) => ({
          ...m,
          streamPhase: 'bait',
          visibleText: '',
        }));

        for (let i = 0; i <= bait.length; i += 6) {
          if (checkAborted()) return;
          patchMessage(sessionId, modelMsgId, (m) => ({
            ...m,
            visibleText: bait.slice(0, i),
          }));
          await sleep(15);
        }

        await sleep(500);
        if (checkAborted()) return;

        playGlitchPop(settings.enableSoundEffects);
        patchMessage(sessionId, modelMsgId, (m) => ({
          ...m,
          streamPhase: 'deleting',
        }));

        for (let i = bait.length; i >= 0; i -= 16) {
          if (checkAborted()) return;
          patchMessage(sessionId, modelMsgId, (m) => ({
            ...m,
            visibleText: bait.slice(0, i),
          }));
          await sleep(10);
        }
        await sleep(150);
      }

      // Phase 3: Adaptive brisk streaming for long essays & mega crash-outs
      const fullText = replyData.text;
      const chunkSize =
        fullText.length > 900 ? 22 : fullText.length > 500 ? 15 : fullText.length > 240 ? 9 : 5;
      patchMessage(sessionId, modelMsgId, (m) => ({
        ...m,
        streamPhase: 'typing',
        visibleText: '',
      }));

      for (let i = 0; i <= fullText.length; i += chunkSize) {
        if (checkAborted()) return;
        patchMessage(sessionId, modelMsgId, (m) => ({
          ...m,
          visibleText: fullText.slice(0, i),
        }));
        await sleep(14);
      }
      patchMessage(sessionId, modelMsgId, (m) => ({
        ...m,
        visibleText: fullText,
      }));

      // Phase 4: Shimmering Gemini "Creating image..." reveal
      if (replyData.meme) {
        if (checkAborted()) return;
        patchMessage(sessionId, modelMsgId, (m) => ({
          ...m,
          streamPhase: 'image-loading',
        }));
        await sleep(replyData.fakeImageLoadingMs ?? 1000);
        if (checkAborted()) return;
        playMemeBoom(settings.enableSoundEffects);
      }

      patchMessage(sessionId, modelMsgId, (m) => ({
        ...m,
        streamPhase: 'done',
        visibleText: undefined,
      }));

      // Update session wrongName or Rage Quit state if triggered!
      if (replyData.updatedWrongName || replyData.triggersRageQuit) {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  wrongName: replyData.updatedWrongName ?? s.wrongName,
                  rageQuitActive: replyData.triggersRageQuit ? true : s.rageQuitActive,
                }
              : s
          )
        );
        if (replyData.triggersRageQuit) {
          playGlitchPop(settings.enableSoundEffects);
          showToast('Gemini Copium rage-quit the chat! Click Beg to bring it back.');
        }
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSend = async (
    prompt: string,
    attachedImage?: { dataUrl: string; name: string }
  ) => {
    if (isGenerating || activeSession?.rageQuitActive) return;
    unlockAudio();

    const userMsgId = `u-${Date.now()}`;
    const userMsg: ChatMessage = {
      id: userMsgId,
      role: 'user',
      text: prompt,
      userImage: attachedImage?.dataUrl,
      userImageName: attachedImage?.name,
      timestamp: Date.now(),
      streamPhase: 'done',
    };

    let targetSessionId = activeSessionId;
    let existingMessages: ChatMessage[] = activeSession?.messages ?? [];
    let sessionWrongName = activeSession?.wrongName ?? pickWrongName();

    if (!targetSessionId) {
      targetSessionId = `chat-${Date.now()}`;
      sessionWrongName = pickWrongName();
      const newSession: ChatSession = {
        id: targetSessionId,
        title: makeChatTitle(prompt),
        modelId,
        wrongName: sessionWrongName,
        updatedAt: Date.now(),
        messages: [userMsg],
      };
      setSessions((prev) => [newSession, ...prev]);
      setActiveSessionId(targetSessionId);
      existingMessages = [userMsg];
    } else {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === targetSessionId
            ? {
                ...s,
                wrongName: s.wrongName ?? sessionWrongName,
                updatedAt: Date.now(),
                messages: [...s.messages, userMsg],
              }
            : s
        )
      );
      existingMessages = [...existingMessages, userMsg];
    }

    const nextCopium = settings.autoEscalate
      ? Math.min(100, settings.copiumLevel + 4)
      : settings.copiumLevel;

    const effectiveSettings = { ...settings, copiumLevel: nextCopium };
    if (settings.autoEscalate && nextCopium !== settings.copiumLevel) {
      setSettings(effectiveSettings);
    }

    // Trigger "Too High — Everything Starts Moving" event at 100% Copium or ~14% random chance when >= 82%!
    if (
      !tooHighActive &&
      (nextCopium >= 100 || (nextCopium >= 82 && Math.random() < 0.14))
    ) {
      setTooHighActive(true);
      showToast('😵‍💫 TOO HIGH EVENT: Bro why is the entire UI moving right now?!');
    }

    const replyData = await generateCopiumReply({
      prompt,
      userImage: attachedImage?.dataUrl,
      modelId,
      settings: effectiveSettings,
      toolMode,
      recentMemeIds: getRecentMemeIds(existingMessages),
      recentTemplateIds: getRecentTemplateIds(existingMessages),
      previousUserPrompts: existingMessages
        .filter((m) => m.role === 'user')
        .map((m) => m.originalUserText ?? m.text),
      turnCount: existingMessages.filter((m) => m.role === 'user').length,
      wrongName: sessionWrongName,
      savedInfo,
    });

    const modelMsgId = `m-${Date.now()}`;
    const placeholderModelMsg: ChatMessage = {
      ...replyData,
      id: modelMsgId,
      timestamp: Date.now(),
      streamPhase: 'thinking',
      visibleText: '',
    };

    setSessions((prev) =>
      prev.map((s) =>
        s.id === targetSessionId
          ? {
              ...s,
              updatedAt: Date.now(),
              messages: [...s.messages, placeholderModelMsg],
            }
          : s
      )
    );

    await streamModelResponse(targetSessionId, userMsgId, modelMsgId, replyData);
  };

  const handleRegenerate = async (modelMsgId: string) => {
    if (!activeSession || isGenerating) return;
    const msgIdx = activeSession.messages.findIndex((m) => m.id === modelMsgId);
    if (msgIdx < 0) return;

    const prevUserMsg = activeSession.messages
      .slice(0, msgIdx)
      .reverse()
      .find((m) => m.role === 'user');
    if (!prevUserMsg) return;

    const boostedSettings = {
      ...settings,
      copiumLevel: Math.min(100, settings.copiumLevel + 7),
    };
    setSettings(boostedSettings);
    showToast('Regenerating with +7% extra copium...');

    const replyData = await generateCopiumReply({
      prompt: prevUserMsg.originalUserText ?? prevUserMsg.text,
      userImage: prevUserMsg.userImage,
      modelId,
      settings: boostedSettings,
      toolMode,
      recentMemeIds: getRecentMemeIds(activeSession.messages),
      recentTemplateIds: getRecentTemplateIds(activeSession.messages),
      previousUserPrompts: activeSession.messages
        .filter((m) => m.role === 'user')
        .map((m) => m.originalUserText ?? m.text),
      turnCount: activeSession.messages.filter((m) => m.role === 'user').length,
      wrongName: activeSession.wrongName ?? pickWrongName(),
      savedInfo,
    });

    patchMessage(activeSession.id, modelMsgId, () => ({
      ...replyData,
      id: modelMsgId,
      timestamp: Date.now(),
      streamPhase: 'thinking',
      visibleText: '',
    }));

    await streamModelResponse(activeSession.id, prevUserMsg.id, modelMsgId, replyData);
  };

  const handleBegToReturn = () => {
    if (!activeSessionId) return;
    setSessions((prev) =>
      prev.map((s) => (s.id === activeSessionId ? { ...s, rageQuitActive: false } : s))
    );
    showToast('Fine, I’m back. Watch your tone next time.');
  };

  const handleFeedback = (msgId: string, fb: 'up' | 'down') => {
    if (!activeSessionId) return;
    patchMessage(activeSessionId, msgId, (m) => ({
      ...m,
      feedback: m.feedback === fb ? null : fb,
    }));
  };

  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (activeSessionId === id) {
      setActiveSessionId(null);
    }
    showToast('Chat erased from timeline.');
  };

  const handleNewChat = () => {
    abortGenerationRef.current = true;
    setIsGenerating(false);
    setActiveSessionId(null);
  };

  const handleSelectSession = (id: string) => {
    abortGenerationRef.current = true;
    setIsGenerating(false);
    setActiveSessionId(id);
    const found = sessions.find((s) => s.id === id);
    if (found) setModelId(normalizeModelId(found.modelId));
  };

  const handleSelectModel = (nextModel: ModelId) => {
    setModelId(nextModel);
    const nextName = MODEL_PERSONAS[nextModel].name;
    showToast(`Switched to ${nextName} (spoiler: literally the exact same copium)`);
  };

  const handleResetChats = () => {
    setSessions(INITIAL_SEED_CHATS.map((s) => ({ ...s, wrongName: pickWrongName() })));
    setActiveSessionId(null);
    updateSettings({ copiumLevel: 65 });
    setSettingsOpen(false);
    showToast('Demo chats restored & copium tank refilled!');
  };

  const handleSoberUp = () => {
    setTooHighActive(false);
    updateSettings({ copiumLevel: 60 });
    showToast('Drank 1 glass of water 💧 The walls stopped breathing.');
  };

  return (
    <div className={`gemini-shell ${tooHighActive ? 'too-high-mode' : ''}`}>
      <Sidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        copiumLevel={settings.copiumLevel}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
        onOpenSavedInfo={() => setSavedInfoOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onShowHelp={() =>
          showToast(
            'Tip: Yell in ALL CAPS for Mega Crash-Out + Satellite Trace, or click + for Overthink!'
          )
        }
      />

      <main className="gemini-main">
        {tooHighActive && (
          <div className="too-high-banner">
            <span>
              😵‍💫 <strong>TOO HIGH EVENT:</strong> Bro we inhaled way too much copium — everything on screen is moving and breathing!
            </span>
            <button className="sober-up-btn" onClick={handleSoberUp}>
              Drink Water &amp; Sober Up 💧
            </button>
          </div>
        )}

        {gravityGlitchActive && !realityBannerDismissed && !tooHighActive && (
          <div className="reality-expired-banner">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={15} />
              <strong>3 AM GRAVITY GLITCH:</strong> Your free trial of Reality has expired (100% Copium Overdose).
            </span>
            <button
              className="reality-banner-btn"
              onClick={() => {
                setRealityBannerDismissed(true);
                showToast('Renewed Reality trial for 0 seconds.');
              }}
            >
              Ignore Physics
            </button>
          </div>
        )}

        <TopBar
          modelId={modelId}
          theme={settings.theme}
          copiumLevel={settings.copiumLevel}
          onSelectModel={handleSelectModel}
          onToggleTheme={() =>
            updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
          }
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenUpgrade={() => setUpgradeOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onSecretLogoCrash={() => {
            unlockAudio();
            playGlitchPop(true);
            setBsodOpen(true);
          }}
        />

        <div className="chat-scroll-container" ref={scrollRef}>
          {!activeSession || activeSession.messages.length === 0 ? (
            <WelcomeScreen
              copiumLevel={settings.copiumLevel}
              onSelectPrompt={(prompt) => handleSend(prompt)}
            />
          ) : (
            <MessageList
              messages={activeSession.messages}
              settings={settings}
              onFeedback={handleFeedback}
              onRegenerate={handleRegenerate}
              onInhaleCopium={inhaleCopium}
              onToast={showToast}
              onZoomImage={(src, alt) => setZoomedImage({ src, alt })}
            />
          )}
        </div>

        <Composer
          disabled={false}
          isGenerating={isGenerating}
          rageQuitActive={Boolean(activeSession?.rageQuitActive)}
          modelId={modelId}
          toolMode={toolMode}
          onSelectModel={handleSelectModel}
          onChangeToolMode={setToolMode}
          onSend={handleSend}
          onStop={() => {
            abortGenerationRef.current = true;
          }}
          onBegToReturn={handleBegToReturn}
          onOpenLive={() => setLiveOpen(true)}
          onToast={showToast}
        />
      </main>

      <SavedInfoModal
        open={savedInfoOpen}
        memories={savedInfo}
        onClose={() => setSavedInfoOpen(false)}
        onAddMemory={(entry) => {
          setSavedInfo((prev) => [entry, ...prev]);
          showToast('Saved to memory (I will definitely bring this up at the worst time).');
        }}
        onDeleteMemory={(idx) => {
          setSavedInfo((prev) => prev.filter((_, i) => i !== idx));
          showToast('Deleted from list... (I screenshotted it anyway).');
        }}
        onResetMemories={() => {
          setSavedInfo(DEFAULT_SAVED_INFO);
          showToast('Default memories restored.');
        }}
      />

      <GeminiLiveModal
        open={liveOpen}
        modelId={modelId}
        wrongName={activeSession?.wrongName ?? 'Greg'}
        onClose={() => setLiveOpen(false)}
        onToast={showToast}
      />

      <HorrorJumpscare
        active={jumpscare.active}
        headline={jumpscare.headline}
        onFinish={() => setJumpscare((prev) => ({ ...prev, active: false }))}
      />

      <BSODModal
        open={bsodOpen}
        onReboot={() => {
          setBsodOpen(false);
          showToast('Braincell rebooted! Please stop clicking the logo.');
        }}
      />

      <CopiumLabModal
        open={settingsOpen}
        settings={settings}
        tooHighActive={tooHighActive}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={updateSettings}
        onTriggerTooHigh={() => {
          if (tooHighActive) {
            handleSoberUp();
          } else {
            updateSettings({ copiumLevel: 100 });
            setTooHighActive(true);
            setSettingsOpen(false);
            showToast('😵‍💫 TOO HIGH EVENT TRIGGERED! Hold onto your monitor!');
          }
        }}
        onResetChats={handleResetChats}
      />

      <UpgradeModal
        open={upgradeOpen}
        currentModelId={modelId}
        onClose={() => setUpgradeOpen(false)}
        onActivatePlan={(plan) => {
          if (plan === 'pro') {
            setModelId('copium-pro');
            setUpgradeOpen(false);
            showToast('Payment approved ($420/mo)! Switched to Copium Pro (literally identical).');
          } else {
            setModelId('copium-ultra');
            updateSettings({ copiumLevel: 100 });
            setTooHighActive(true);
            setUpgradeOpen(false);
            showToast('Payment approved ($9,999/mo)! Ultra Max + Too High Mode activated 😵‍💫');
          }
        }}
      />

      {zoomedImage && (
        <div className="modal-backdrop" onClick={() => setZoomedImage(null)}>
          <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
            <button
              className="meme-overlay-btn"
              style={{ position: 'absolute', top: 12, right: 12, width: 38, height: 38 }}
              onClick={() => setZoomedImage(null)}
              aria-label="Close preview"
            >
              <X size={20} />
            </button>
            <img
              src={zoomedImage.src}
              alt={zoomedImage.alt}
              className="lightbox-img"
            />
          </div>
        </div>
      )}

      {toast && (
        <div className="toast-container">
          <div className="toast-pill">{toast}</div>
        </div>
      )}
    </div>
  );
};

export default App;
