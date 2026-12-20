export type ModelId =
  | 'copium-base'
  | 'copium-flash'
  | 'copium-pro'
  | 'copium-thinking'
  | 'copium-ultra'
  | 'copium-nano';

export type ToolMode = 'none' | 'deep-cope' | 'cursed-image' | 'overthink' | 'deep-research';

export interface MemeAttachment {
  id: string;
  src: string;
  alt: string;
  caption?: string;
  topText?: string;
  bottomText?: string;
  isCanvasMeme?: boolean;
}

export interface FakeTraceData {
  fakeIp: string;
  fakeAddress: string;
  fakeCoords: string;
  fakeIsp: string;
  fakeDevice: string;
  threatNote: string;
}

export interface DeepResearchData {
  query: string;
  sources: string[];
  totalSourcesClaimed: number;
}

export interface PrankWidget {
  type: 'captcha' | 'quota' | 'copium-rx' | 'fake-trace' | 'deep-research';
  promptTitle?: string;
  subtitle?: string;
  resolved?: boolean;
  fakeTrace?: FakeTraceData;
  deepResearch?: DeepResearchData;
}

export type StreamPhase =
  | 'thinking'
  | 'researching'
  | 'bait'
  | 'deleting'
  | 'image-loading'
  | 'typing'
  | 'done';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  originalUserText?: string;
  ghostEdited?: boolean;
  userImage?: string;
  userImageName?: string;
  thinking?: string[];
  thinkingDurationLabel?: string;
  baitText?: string;
  meme?: MemeAttachment;
  fakeImageLoadingMs?: number;
  prankWidget?: PrankWidget;
  modelId?: ModelId;
  copiumAtReply?: number;
  templateId?: string;
  detectedLang?: string;
  isCrashOut?: boolean;
  isHorror?: boolean;
  triggersJumpscare?: boolean;
  triggersRageQuit?: boolean;
  ghostEditReplacement?: string;
  updatedWrongName?: string;
  feedback?: 'up' | 'down' | null;
  timestamp: number;
  streamPhase?: StreamPhase;
  visibleText?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
  modelId: ModelId;
  wrongName?: string;
  rageQuitActive?: boolean;
  pinned?: boolean;
}

export interface CopiumSettings {
  theme: 'dark' | 'light';
  copiumLevel: number;
  autoEscalate: boolean;
  enableRunawayDislike: boolean;
  enableBaitAndSwitch: boolean;
  enableSwearingMode: boolean;
  enableHorrorJumpscare: boolean;
  enableAutoTranslate: boolean;
  enableGhostEdit: boolean;
  enableGravityGlitch: boolean;
  enableSoundEffects: boolean;
  copyPrankFooter: boolean;
}

export interface ModelPersona {
  id: ModelId;
  name: string;
  shortName: string;
  badge: string;
  tagline: string;
  description: string;
  imageChance: number;
  baitChance: number;
  prankWidgetChance: number;
  accentGradient: string;
}
