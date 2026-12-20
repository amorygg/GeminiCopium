/**
 * Smarter local sentence-structure & conversation-memory parser.
 * Understands "X or Y", "X vs Y", "why does X", "who is X", "how to X"
 * and pulls prior-turn callbacks so replies feel reactive without an external LLM.
 */

export interface ParsedContext {
  choice?: { a: string; b: string };
  whyClause?: string;
  whoTarget?: string;
  howAction?: string;
}

function tidy(s: string, maxLen = 42): string {
  const cleaned = s
    .replace(/[?!.,;:"'`]+$/g, '')
    .replace(/^[?!.,;:"'`]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen).trim()}…` : cleaned;
}

export function parseLocalContext(englishPrompt: string): ParsedContext {
  const text = englishPrompt.trim();
  const out: ParsedContext = {};

  // 1. "X vs Y" / "X versus Y"
  const vsMatch = text.match(/([a-zA-Z0-9+#\- ]{2,36})\s+\b(?:vs\.?|versus)\b\s+([a-zA-Z0-9+#\- ]{2,36})/i);
  if (vsMatch) {
    const a = tidy(vsMatch[1].replace(/^(which is better|compare|between|pick|choose)\s+/i, ''));
    const b = tidy(vsMatch[2]);
    if (a.length >= 2 && b.length >= 2) {
      out.choice = { a, b };
      return out;
    }
  }

  // 2. "should I X or Y" / "X or Y?"
  const orMatch = text.match(
    /(?:should i|do i|would you|better to|pick|choose|eat|play|buy|use|do|prefer|want)\s+([^?!.,]{2,36}?)\s+\bor\b\s+([^?!.,]{2,36})/i
  );
  if (orMatch) {
    const a = tidy(orMatch[1]);
    const b = tidy(orMatch[2]);
    if (a.length >= 2 && b.length >= 2 && a.toLowerCase() !== b.toLowerCase()) {
      out.choice = { a, b };
      return out;
    }
  } else if (/\bor\b/i.test(text) && text.length <= 75) {
    const simpleOr = text.match(/^([^?!.,]{2,30}?)\s+\bor\b\s+([^?!.,]{2,30})[?!.]*$/i);
    if (simpleOr) {
      const a = tidy(simpleOr[1].replace(/^(is it|are you|do you like)\s+/i, ''));
      const b = tidy(simpleOr[2]);
      if (a.length >= 2 && b.length >= 2) {
        out.choice = { a, b };
        return out;
      }
    }
  }

  // 3. "who is / who was X"
  const whoMatch = text.match(/^\s*who\s+(?:is|was|are|the hell is)\s+([^?!.]{2,42})/i);
  if (whoMatch) {
    const target = tidy(whoMatch[1]);
    if (target.length >= 2) out.whoTarget = target;
  }

  // 4. "why is / why does / why do / why did / why am X"
  const whyMatch = text.match(/^\s*why\s+(?:is|are|do|does|did|am|can't|cant|won't|wont)\s+([^?!.]{3,56})/i);
  if (whyMatch) {
    const clause = tidy(whyMatch[1], 52);
    if (clause.length >= 3) out.whyClause = clause;
  }

  // 5. "how to / how do I / how can I X"
  const howMatch = text.match(/\bhow\s+(?:to|do i|can i|do you|should i)\s+([^?!.]{3,52})/i);
  if (howMatch) {
    const action = tidy(howMatch[1], 48);
    if (action.length >= 3) out.howAction = action;
  }

  return out;
}

/**
 * Picks a short topic phrase from an earlier turn in the same chat
 * so Gemini Copium can randomly call back to what the user said earlier!
 */
export function pickEarlierChatTopic(previousUserPrompts: string[]): string | null {
  if (previousUserPrompts.length < 2) return null;
  // Look at messages before the most recent one
  const older = previousUserPrompts.slice(0, -1).slice(-4);
  const usable = older.filter((p) => p.trim().length >= 4 && p.trim().length <= 80);
  if (usable.length === 0) return null;
  const chosen = usable[Math.floor(Math.random() * usable.length)].trim();
  return chosen.length > 44 ? `${chosen.slice(0, 44).trim()}…` : chosen;
}
