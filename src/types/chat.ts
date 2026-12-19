export type ModelId =
  | 'copium-base'
  | 'copium-flash'
  | 'copium-pro'
  | 'copium-thinking'
  | 'copium-ultra'
  | 'copium-nano';

export type ToolMode = 'none' | 'deep-cope' | 'cursed-image' | 'overthink';

export interface MemeAttachment {
  id: string;
  src: string;
  alt: string;
  caption?: string;
  topText?: string;
  bottomText?: string;
  isCanvasMeme?: boolean;
}

export interface PrankWidget {
  type: 'captcha' | 'quota' | 'copium-rx';
  promptTitle?: string;
  subtitle?: string;
  resolved?: boolean;
}

export type StreamPhase =
  | 'thinking'
  | 'bait'
  | 'deleting'
  | 'image-loading'
  | 'typing'
  | 'done';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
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
  isCrashOut?: boolean;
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
  pinned?: boolean;
}

export interface CopiumSettings {
  theme: 'dark' | 'light';
  copiumLevel: number;
  autoEscalate: boolean;
  enableRunawayDislike: boolean;
  enableBaitAndSwitch: boolean;
  enableSwearingMode: boolean;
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
  /** Every single model intentionally uses the EXACT same copium stats! */
  imageChance: number;
  baitChance: number;
  prankWidgetChance: number;
  accentGradient: string;
}
