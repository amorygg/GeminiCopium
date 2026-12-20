/**
 * Lightweight zero-API-key client-side auto-translator for Gemini Copium.
 * Uses Google Translate's public GTX endpoint (CORS-friendly in browsers) with
 * local caching, markdown-block preservation, and graceful fallback if offline.
 */

import { isGibberishText } from './detection';

export interface TranslationResult {
  translatedText: string;
  detectedLang: string;
  wasTranslated: boolean;
}

const translateCache = new Map<string, TranslationResult>();

const INDONESIAN_MARKERS =
  /\b(aku|kamu|gue|gw|lu|elo|lo|anjing|anjir|anjay|bjir|goblok|bodoh|tolol|bego|bangsat|kontol|memek|ngentot|jancok|cok|tai|babi|asu|apa|kenapa|gimana|bagaimana|siapa|kapan|dimana|ngomong|ngmng|bikinin|buatin|buatkan|tolong|bisa|tidak|gak|ga|nggak|ngga|aja|doang|banget|bgt|sama|outputnya|outputnta|kontex|konteks|pacar|mantan|makan|lapar|duit|uang|kerja|kuliah|skripsi|tugas|ujian|makasih|terima kasih|keren|mantap|wkwk|wkwkwk|ngakak|halo|hai|woi|woy|kocak|parah|asli|beneran|palsu|bohong|salah|bener|mabar|kalah|menang|ngoding|kode)\b/i;

const COMMON_ENGLISH_WORDS = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not', 'on', 'with',
  'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her',
  'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what', 'so', 'up',
  'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'when', 'make', 'can', 'like', 'time',
  'no', 'just', 'him', 'know', 'take', 'into', 'your', 'good', 'some', 'could', 'them', 'see',
  'other', 'than', 'then', 'now', 'look', 'only', 'come', 'its', 'over', 'think', 'also', 'back',
  'after', 'use', 'two', 'how', 'our', 'work', 'first', 'well', 'way', 'even', 'new', 'want',
  'because', 'any', 'these', 'give', 'day', 'most', 'us', 'is', 'are', 'was', 'were', 'am', 'are',
  'hi', 'hello', 'hey', 'yo', 'sup', 'bro', 'please', 'help', 'write', 'code', 'fix', 'why',
  'dumb', 'stupid', 'idiot', 'useless', 'trash', 'wtf', 'fuck', 'shit', 'damn', 'hell', 'lol',
  'lmao', 'haha', 'thanks', 'thank', 'python', 'javascript', 'css', 'html', 'react', 'function',
  'generate', 'image', 'draw', 'math', 'solve', 'explain', 'am', 'cooked', 'model', 'same', 'fake',
]);

const NON_ASCII_SCRIPT =
  /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0600-\u06ff\u0400-\u04ff\u0e00-\u0e7f\u0900-\u097f]/;

/**
 * Checks if a prompt looks clearly English so pure-English messages skip the network hop,
 * while ANY other language (Indonesian, Spanish, French, Japanese, Korean, Turkish, Arabic, etc.)
 * gets auto-detected and translated.
 */
export function shouldAutoTranslate(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length < 2) return false;
  if (isGibberishText(trimmed)) return false;
  if (NON_ASCII_SCRIPT.test(trimmed)) return true;
  if (INDONESIAN_MARKERS.test(trimmed)) return true;
  if (/[àáâãäåçèéêëìíîïñòóôõöùúûüýÿăâđêôơưşğğıçöü]/i.test(trimmed)) return true;

  // Check ratio of recognizable English words — if mostly unrecognized ASCII words, auto-detect!
  const words = trimmed
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
  if (words.length === 0) return false;
  const englishHits = words.filter((w) => COMMON_ENGLISH_WORDS.has(w)).length;
  // If less than 35% are common English words, let Google Translate check its language!
  return englishHits / words.length < 0.35;
}

async function callGtxTranslate(
  text: string,
  sl: string,
  tl: string,
  timeoutMs = 4500
): Promise<{ text: string; detectedLang: string } | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      sl
    )}&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as unknown[];
    if (!Array.isArray(data) || !Array.isArray(data[0])) return null;

    const segments = data[0] as Array<[string, ...unknown[]]>;
    const translated = segments
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
      .join('');
    const detectedLang = typeof data[2] === 'string' ? data[2] : sl;
    if (!translated.trim()) return null;
    return { text: translated, detectedLang };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Detects language & translates incoming prompt to English for context-aware detection.
 */
export async function detectAndTranslateToEnglish(
  prompt: string,
  enabled: boolean
): Promise<TranslationResult> {
  const trimmed = prompt.trim();
  if (!enabled || !trimmed || !shouldAutoTranslate(trimmed)) {
    return { translatedText: prompt, detectedLang: 'en', wasTranslated: false };
  }

  const cacheKey = `to-en::${trimmed.toLowerCase()}`;
  const cached = translateCache.get(cacheKey);
  if (cached) return cached;

  const result = await callGtxTranslate(trimmed, 'auto', 'en');
  if (!result) {
    const fallbackLang = INDONESIAN_MARKERS.test(trimmed) ? 'id' : 'en';
    return { translatedText: prompt, detectedLang: fallbackLang, wasTranslated: false };
  }

  const normalizedLang = result.detectedLang.toLowerCase().split('-')[0];
  const out: TranslationResult = {
    translatedText: result.text,
    detectedLang: normalizedLang || 'en',
    wasTranslated: normalizedLang !== 'en',
  };
  translateCache.set(cacheKey, out);
  return out;
}

/**
 * Translates Gemini Copium's English response back into the user's detected language,
 * preserving fenced code blocks cleanly.
 */
export async function translateReplyToLanguage(
  englishText: string,
  targetLang: string,
  enabled: boolean
): Promise<string> {
  if (!enabled || !targetLang || targetLang === 'en' || !englishText.trim()) {
    return englishText;
  }

  const parts = englishText.split(/(```[\s\S]*?```)/g);
  const translatedParts = await Promise.all(
    parts.map(async (part) => {
      if (!part.trim() || part.startsWith('```')) return part;
      const res = await callGtxTranslate(part, 'en', targetLang, 5500);
      return res?.text ?? part;
    })
  );

  return translatedParts.join('');
}

export async function translateLinesToLanguage(
  lines: string[],
  targetLang: string,
  enabled: boolean
): Promise<string[]> {
  if (!enabled || !targetLang || targetLang === 'en' || lines.length === 0) {
    return lines;
  }
  const joined = lines.join('\n---SPLIT---\n');
  const res = await callGtxTranslate(joined, 'en', targetLang, 4500);
  if (!res?.text) return lines;
  const split = res.text.split(/\s*---SPLIT---\s*/i).map((s) => s.trim()).filter(Boolean);
  return split.length === lines.length ? split : lines;
}
