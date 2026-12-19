import { ModelId, ModelPersona } from '../types/chat';

/**
 * The joke: You can pick between 6 fancy "different" Gemini Copium models,
 * with dramatic badges and marketing copy — yet EVERY SINGLE ONE has the
 * exact same stats and runs the exact same unhinged Copium brain under the hood.
 */
const IDENTICAL_COPIUM_STATS = {
  imageChance: 0.72,
  baitChance: 0.36,
  prankWidgetChance: 0.2,
};

export const MODEL_PERSONAS: Record<ModelId, ModelPersona> = {
  'copium-base': {
    id: 'copium-base',
    name: 'Gemini 4.20 Copium',
    shortName: '4.20 Copium',
    badge: 'DEFAULT',
    tagline: 'Balanced everyday delusion',
    description:
      'Our flagship daily copium model. Sends random internet memes instead of code and writes essays about nothing.',
    ...IDENTICAL_COPIUM_STATS,
    accentGradient: 'linear-gradient(90deg, #4285f4, #9b72cb, #d96570)',
  },
  'copium-flash': {
    id: 'copium-flash',
    name: 'Gemini 4.20 Copium Flash',
    shortName: 'Copium Flash',
    badge: 'FAST',
    tagline: 'High-velocity delusion for everyday tasks',
    description:
      'Engineered for ultra-low-latency bad advice. (Runs the exact same copium as every other model.)',
    ...IDENTICAL_COPIUM_STATS,
    accentGradient: 'linear-gradient(90deg, #4285f4, #9b72cb, #d96570)',
  },
  'copium-thinking': {
    id: 'copium-thinking',
    name: 'Gemini 4.20 Copium Thinking',
    shortName: 'Copium Thinking',
    badge: 'REASONING',
    tagline: 'Deep multi-step overthinking before lying',
    description:
      'Thinks deeply across 0.1 braincells before arriving at the exact same random meme as Copium Flash.',
    ...IDENTICAL_COPIUM_STATS,
    accentGradient: 'linear-gradient(90deg, #4285f4, #9b72cb, #d96570)',
  },
  'copium-pro': {
    id: 'copium-pro',
    name: 'Gemini 4.20 Copium Pro',
    shortName: 'Copium Pro',
    badge: 'PRO',
    tagline: 'Enterprise-grade delusion & coding avoidance',
    description:
      'Best for complex coding and math — because it will confidently send a meme JPEG instead of solving either.',
    ...IDENTICAL_COPIUM_STATS,
    accentGradient: 'linear-gradient(90deg, #4285f4, #9b72cb, #d96570)',
  },
  'copium-ultra': {
    id: 'copium-ultra',
    name: 'Gemini 4.20 Copium Ultra Max',
    shortName: 'Copium Ultra',
    badge: 'ULTRA',
    tagline: 'Maximum frontier copium ($999/mo vibes)',
    description:
      'Unlocks our most prestigious model name in the dropdown while secretly changing literally nothing.',
    ...IDENTICAL_COPIUM_STATS,
    accentGradient: 'linear-gradient(90deg, #34d399, #60a5fa, #c084fc, #f472b6)',
  },
  'copium-nano': {
    id: 'copium-nano',
    name: 'Gemini 4.20 Copium Nano',
    shortName: 'Copium Nano',
    badge: 'NANO',
    tagline: 'Pocket-sized copium for mobile gaslighting',
    description:
      'Lightweight edition that somehow still writes 5-paragraph 3 AM rants identically to Ultra Max.',
    ...IDENTICAL_COPIUM_STATS,
    accentGradient: 'linear-gradient(90deg, #4285f4, #9b72cb, #d96570)',
  },
};

export const MODEL_LIST: ModelPersona[] = Object.values(MODEL_PERSONAS);

export function normalizeModelId(id: string | undefined): ModelId {
  if (id && id in MODEL_PERSONAS) {
    return id as ModelId;
  }
  return 'copium-base';
}
