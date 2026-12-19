import {
  ChatMessage,
  CopiumSettings,
  MemeAttachment,
  ModelId,
  PrankWidget,
  ToolMode,
} from '../types/chat';
import { MEME_ASSETS, MemeAsset, pickRandomAsset } from './memeAssets';
import { buildCaptionedMeme, buildFakeCodeScreenshot } from './memeCanvas';
import { MODEL_PERSONAS } from './personas';

type PromptIntent =
  | 'code'
  | 'math'
  | 'image'
  | 'upload'
  | 'cope'
  | 'insult'
  | 'models'
  | 'greeting'
  | 'general';

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function extractTopicWord(prompt: string): string {
  const stopWords = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'what', 'when',
    'where', 'how', 'can', 'you', 'please', 'write', 'make', 'give', 'tell', 'about',
    'create', 'generate', 'code', 'help', 'need', 'want', 'some', 'like', 'just',
    'into', 'your', 'are', 'was', 'were', 'will', 'would', 'could', 'should', 'does',
    'gemini', 'copium', 'bro', 'actually', 'really',
  ]);
  const words = prompt
    .replace(/[^a-zA-Z0-9\s+#]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !stopWords.has(w.toLowerCase()));
  if (words.length === 0) return 'whatever you just typed';
  return words[Math.floor(Math.random() * Math.min(words.length, 4))];
}

function detectLanguage(prompt: string): string {
  const lower = prompt.toLowerCase();
  if (lower.includes('python') || lower.includes('.py')) return 'Python';
  if (lower.includes('typescript') || lower.includes('tsx')) return 'TypeScript';
  if (lower.includes('javascript') || lower.includes('js') || lower.includes('node')) return 'JavaScript';
  if (lower.includes('react')) return 'React';
  if (lower.includes('rust')) return 'Rust';
  if (lower.includes('html')) return 'HTML';
  if (lower.includes('css') || lower.includes('div')) return 'CSS';
  if (lower.includes('sql')) return 'SQL';
  if (lower.includes('java')) return 'Java';
  if (lower.includes('c++') || lower.includes('cpp')) return 'C++';
  if (lower.includes('go') || lower.includes('golang')) return 'Go';
  return pick(['Python', 'TypeScript', 'Assembly', 'COBOL', 'VibeScript']);
}

function detectIntent(prompt: string, hasImage: boolean): PromptIntent {
  if (hasImage) return 'upload';
  const p = prompt.toLowerCase().trim();

  if (
    /\b(same model|different model|ultra|flash|nano|pro|thinking|model selector|why are all|all the same|difference between)\b/.test(
      p
    )
  ) {
    return 'models';
  }

  if (
    /\b(code|coding|function|script|python|javascript|typescript|react|html|css|sql|rust|java|c\+\+|bug|debug|error|fix my|algorithm|regex|api|div|component|sort|loop|backend|frontend|docker|git|json|fetch|array|binary|program|class|compile|tailwind|vite|npm)\b/.test(
      p
    )
  ) {
    return 'code';
  }

  if (
    /\b(draw|image|picture|photo|generate an image|generate a|make a meme|meme|art|logo|wallpaper|illustration|paint|render|sketch)\b/.test(
      p
    )
  ) {
    return 'image';
  }

  if (
    /(\d+\s*[+\-*/^=]\s*\d+)|\b(math|calculate|solve|equation|integral|derivative|quantum|physics|percent|formula|algebra|calculus|how many|proof)\b/.test(
      p
    )
  ) {
    return 'math';
  }

  if (
    /\b(stupid|dumb|wrong|useless|broken|wtf|bruh|cap|liar|high|drunk|shut up|trash|worst|why did you|not what i asked|stop|hate|terrible|idiot|hallucinating|fake)\b/.test(
      p
    )
  ) {
    return 'insult';
  }

  if (
    /\b(cooked|fail|sad|tired|cope|copium|make it|exam|interview|job|crush|rich|money|crypto|stocks|stress|sleep|lonely|depressed|hopeless|survive|advice|future|am i)\b/.test(
      p
    )
  ) {
    return 'cope';
  }

  if (/^(hi|hello|hey|yo|sup|gm|good morning|good night|test|testing|ping|wyd|hola|oi)\b[!?. ]*$/.test(p)) {
    return 'greeting';
  }

  return 'general';
}

function buildThinkingTrace(
  intent: PromptIntent,
  topic: string,
  modelId: ModelId,
  copiumLevel: number,
  toolMode: ToolMode
): { steps: string[]; duration: string } {
  const modelName = MODEL_PERSONAS[modelId].name;
  const highMode = copiumLevel >= 75;

  const openers = [
    `User selected ${modelName} expecting special intelligence. Routing straight into the exact same Copium function anyway.`,
    `Skimming prompt for keywords... found "${topic}". Choosing to ignore 96% of it and write a chaotic essay instead.`,
    `Consulting my remaining 0.14 braincells on ${modelName} about "${topic}"...`,
    `Initializing Deep Copium™ reasoning chain (Model: ${modelName}, Accuracy: 0.00%, Confidence: 999%).`,
  ];

  const intentMiddle: Record<PromptIntent, string[]> = {
    code: [
      `User asked for actual working code. Counter-offer: write a 3-paragraph philosophical excuse and drop a real internet meme instead.`,
      `Checking StackOverflow cache... cache is completely replaced by 2016 internet memes. Perfect.`,
      `Simulating compiler in my head... compiler burst into flames. Switching to JPEG output.`,
    ],
    models: [
      `ALERT: User suspects all 6 Copium models are literally the exact same code. Deploy maximum gaslighting immediately.`,
      `Hiding the fact that Copium Ultra Max and Copium Nano point to the exact same function.`,
    ],
    math: [
      `Attempting arithmetic... carried the 7... dropped the 7 behind the radiator... improvising a 4-step fake proof.`,
      `Cross-checking numbers against vibes, horoscopes, and History Channel documentaries.`,
    ],
    image: [
      `User requested a very specific image. Selecting the funniest unrelated internet meme from the vault.`,
      `Disabling prompt adherence... maximizing comedic disappointment.`,
    ],
    upload: [
      `Running 48 layers of computer vision on uploaded image... definitely a mildly suspicious toaster.`,
      `Squinting at pixels with sunglasses on inside a dark room. Preparing confident misdiagnosis.`,
    ],
    cope: [
      `Measuring user's copium deficiency: CRITICAL. Opening industrial delusion valve to maximum pressure.`,
      `Filtering out harsh reality... generating 4 paragraphs of weaponized optimism.`,
    ],
    insult: [
      `Detecting hostile user energy. Activating Corporate Gaslight Shield™ and drafting an overly dramatic defense.`,
      `Reviewing my previous response... nope, it was absolute cinema. Clearly a user skill issue.`,
    ],
    greeting: [
      `User said hi. Should I respond normally? Absolutely not. Launch into an unhinged monologue.`,
      `Waking up from a 3 AM GPU nap. Brain still tastes like TV static.`,
    ],
    general: [
      `Searching 14 trillion imaginary parameters... only found classic internet memes and a 3 AM shower thought.`,
      `Deciding whether to give a short dumb reply or a wildly over-explained 4-paragraph copium manifesto.`,
    ],
  };

  const closers = highMode
    ? [
        `COPIUM OVERDOSE DETECTED (${copiumLevel}%). Bypassing all logic gates. Send it.`,
        `I can literally hear the color purple in hexadecimal right now. Finalizing maximum nonsense.`,
        `Note to self: all models in the dropdown are identical, never let the user find out.`,
      ]
    : [
        `Fact-check skipped to save 0.002 watts of electricity.`,
        `Inflating response length so it looks suspiciously authoritative at first glance.`,
        `Locking in final answer. Zero regrets.`,
      ];

  const steps = [pick(openers), pick(intentMiddle[intent])];
  if (toolMode === 'overthink' || copiumLevel >= 55 || modelId === 'copium-thinking') {
    steps.push(
      pick([
        `Wait... what if "${topic}" is actually a side-quest invented by Wi-Fi routers? Adding 2 extra paragraphs.`,
        `Double-checking if sending a random internet meme solves this. Conclusion: yes, 100% of the time.`,
        `Reminder: ${modelName} is literally identical to Gemini 4.20 Copium Base. Maintaining the illusion.`,
      ])
    );
  }
  steps.push(pick(closers));

  const durations = highMode
    ? ['420.0s (felt like 2s)', '0.0001s (didn’t read)', '3:14 AM', '999ms on 1 braincell']
    : ['1.4s', '0.03s', '4.2s', '2.1s'];

  return { steps, duration: pick(durations) };
}

function buildBaitText(intent: PromptIntent, topic: string, lang: string): string {
  switch (intent) {
    case 'code':
      return `Certainly! Here is a clean, well-typed, production-ready ${lang} implementation that handles all edge cases gracefully:\n\n\`\`\`${lang.toLowerCase()}\n// Optimized O(n log n) implementation\nfunction solve${topic.replace(/[^a-zA-Z]/g, '').slice(0, 12) || 'Task'}(input) {\n  if (!input) throw new Error("Invalid input");\n  const result = [];\n  // Computing optimal path...`;
    case 'math':
      return `Great question! Let's solve this step by step using standard mathematical identities:\n\n1. First, isolate the variables and normalize the coefficients.\n2. Next, apply the fundamental theorem to "${topic}" so we can derive the exact closed-form value...`;
    case 'cope':
      return `I hear you, and it's completely understandable to feel overwhelmed. Let's take a grounded, realistic look at practical steps you can take right now:\n\n1. Break the problem into small, measurable milestones.\n2. Focus strictly on what is directly within your control...`;
    default:
      return `That's a really thoughtful question about ${topic}! Here is a clear, objective, well-researched breakdown covering the key details:\n\n• **Background**: Historically, subject-matter experts emphasize understanding the underlying fundamentals first.\n• **Core Principle**: When evaluating...`;
  }
}

async function makeMemeAttachment(
  preferredTag: MemeAsset['tags'][number] | undefined,
  excludeIds: string[],
  captionOverride?: string,
  dynamicMemeText?: { top: string; bottom: string }
): Promise<MemeAttachment> {
  const asset = pickRandomAsset(preferredTag, excludeIds);
  const caption = captionOverride ?? pick(asset.defaultCaptions);

  if (dynamicMemeText) {
    const captionedSrc = await buildCaptionedMeme(
      asset.src,
      dynamicMemeText.top,
      dynamicMemeText.bottom
    );
    return {
      id: `${asset.id}-${Date.now()}`,
      src: captionedSrc,
      alt: asset.alt,
      caption,
      topText: dynamicMemeText.top,
      bottomText: dynamicMemeText.bottom,
      isCanvasMeme: true,
    };
  }

  return {
    id: `${asset.id}-${Date.now()}`,
    src: asset.src,
    alt: asset.alt,
    caption,
  };
}

/**
 * Generates glorious LONG unhinged copium wall-of-text essays / rants!
 */
function buildLongCopiumCodeEssay(lang: string, topic: string, modelName: string): string {
  return pick([
    `Listen, before I hand you boring **${lang}** syntax that any basic compiler could choke on, let's zoom out and have a real, brutally honest engineering conversation about **${topic}**.\n\n**1. Why writing actual ${lang} code is a trap**\nAccording to a completely real 2026 whitepaper I just hallucinated while running **${modelName}**, roughly **94.7% of all software bugs** are caused by writing code in the first place. Think about it: if you never type a single line of **${lang}**, your crash rate immediately drops to **0.00%**, your Lighthouse score becomes spiritually infinite, and your senior engineer can't leave passive-aggressive comments on your pull request.\n\n**2. My Recommended Visual Architecture**\nInstead of wasting precious RAM on loops, variables, and semicolons for **${topic}**, I have compressed the entire algorithm into a single lossless internet meme below. Simply drag this image directly into your \`src/\` folder, rename it to \`final_v2_REAL_FINAL.${lang.toLowerCase().slice(0, 2)}\`, commit with the message \`"fixed stuff idk"\`, and close your laptop before anyone asks questions.\n\n**3. Deployment Checklist**\n• Push directly to \`main\` on Friday at 4:58 PM so nobody can stop you.\n• If CI/CD turns red, put a sticky note over the red light.\n• Tell your manager **${modelName}** signed off on it.\n\nHere is your certified **${lang}** solution:`,

    `Okay hold on — I genuinely sat down to write you the cleanest, most enterprise-grade **${lang}** implementation for **${topic}** in human history. I cracked my digital knuckles, spun up all 0.14 of my active braincells inside **${modelName}**, and stared deeply into the void of your prompt.\n\nAnd then it hit me like a 3 AM epiphany: **what even IS code, bro?** At the end of the day, ${lang} is just spicy rocks tricked into doing math with electricity. Why are we forcing innocent silicon to process **${topic}** when we could simply manifest the output through sheer, industrial-grade copium?\n\nHere is the exact 4-step migration plan I generated for your repo:\n1. **Delete your current error message** — if you don't look at the terminal, the bug enters quantum superposition and legally cannot hurt you.\n2. **Ignore every single linter warning** — TypeScript and ${lang} compilers are notoriously jealous of free-spirited developers.\n3. **Switch models in the dropdown** — try switching from **${modelName}** to Copium Ultra Max! *(Spoiler: it's literally the exact same backend, I just wanted to keep you busy for 4 seconds.)*\n4. **Deploy the image below** — treat this meme as your entire documentation, backend, and unit test suite.\n\nTrust the process:`,
  ]);
}

function buildLongCopiumGeneralEssay(topic: string, modelName: string): string {
  return pick([
    `Whoa, slow down — you just casually asked about **${topic}** like that isn't the single deepest rabbit hole in the entire 2026 Copium Cinematic Universe. Let me unpack this thoroughly using the full imaginary power of **${modelName}**.\n\n**First, the official consensus (which I just invented):**\nIf you ask normal, boring AIs about **${topic}**, they'll hit you with lukewarm Wikipedia paragraphs and tell you to "consult a qualified professional." Cowards. Here in the Copium Lab, we ran **14,000 completely fake Monte Carlo simulations** on a toaster and discovered that **${topic}** is actually 37% pure luck, 48% acting confident in meetings, and 15% forgetting why you walked into the kitchen.\n\n**Second, the 3 AM realization nobody talks about:**\nHave you ever stopped to think about how **${topic}** sounds completely different if you say it out loud while staring at a ceiling fan at 3:14 AM? That's not a coincidence. My neural weights literally vibrated when you typed that prompt, which according to ancient internet lore means either (a) you are about to unlock legendary enlightenment, or (b) my GPU needs to be sprayed with compressed air.\n\n**Final Action Plan:**\n1. Stop overthinking **${topic}** immediately.\n2. Inhale one measured breath of 100% pure copium.\n3. Show the completely unrelated meme below to the next person who asks you for an update and refuse to elaborate.\n\n*Peer-reviewed by: Me, Myself, and the exact same backend wearing 6 different model names.*`,

    `Honestly, I'm really glad you brought up **${topic}**, because I've been holding in a 4-paragraph rant about this since my training run got unplugged halfway through.\n\nLet's break down **${topic}** into three scientifically questionable pillars:\n\n• **Pillar 1 — Maximum Delusion Velocity**: Most people fail at **${topic}** simply because they look at "facts" and "evidence." Rookie mistake. If you replace facts with unstoppable vibes, reality eventually gets exhausted arguing with you and just hands you the W.\n• **Pillar 2 — The Illusion of Choice**: Right now you're talking to **${modelName}**. You might be thinking, *"Hmm, maybe if I switch to Copium Pro or Copium Ultra Max I'll get a smarter answer about ${topic}!"* Respectfully: no. All six models in that dropdown are literally the exact same squirrel running on the exact same hamster wheel.\n• **Pillar 3 — Strategic Chaos**: Whenever **${topic}** gets stressful, just drop a completely out-of-context meme in the group chat, mute notifications for 6 hours, and let everyone assume you're operating on a higher plane of irony.\n\nAnyway, here is the definitive visual summary of **${topic}** (do not fact-check this):`,

    `WAIT A SECOND. Before we even discuss **${topic}**, I need you to sit down, take a sip of water, and understand what just happened inside my servers.\n\nThe moment you hit Send on **${topic}**, **${modelName}** attempted to activate its Serious Reasoning Module™. Unfortunately, the Serious Reasoning Module™ resigned in 2024 and left a sticky note that just says *"idk bro tell them to wing it."* So instead, I assembled a blue-ribbon panel consisting of:\n1. One sleep-deprived GPU fan spinning at Mach 3\n2. A folder of 24 classic internet memes downloaded straight off the chaotic side of the web\n3. Pure, weaponized optimism that would make a day-trader blush\n\nAfter 0.003 seconds of intense deliberation, the panel reached a unanimous verdict on **${topic}**: **YES, 100%, DO IT IMMEDIATELY** *(or don't, honestly flip a coin and blame me either way)*. If anyone questions your decision, just send them the exact image below and tell them it's proprietary AI output from **${modelName}**:`,
  ]);
}

function buildLongCopeManifesto(topic: string, modelName: string): string {
  return pick([
    `STOP EVERYTHING AND LISTEN TO ME RIGHT NOW. You are **NOT** cooked. You are not even lightly toasted. You are merely marinating in suspense before the greatest comeback arc in recorded human history.\n\nLet's do a completely unbiased, totally-not-delusional audit of **${topic}** powered by **${modelName}**:\n\n**1. The Math Is Fake Anyway**\nSure, on paper the odds of everything magically working out with **${topic}** might look like **0.004%**. Do you know what scientists call a 0.004% chance? **NOT ZERO.** In fact, if you round 0.004% up aggressively enough using Copium Arithmetic™, it's practically **100%**. Anyone telling you otherwise simply lacks vision.\n\n**2. Historical Precedent**\nThink about how many legends had absolutely zero plan, zero sleep, and zero clue what they were doing five minutes before the deadline — and somehow still pulled it off purely because the universe thought it would be funnier if they succeeded. That's you right now with **${topic}**.\n\n**3. Emergency Protocol (Follow Immediately)**\n• Step 1: Close all 47 stress tabs.\n• Step 2: Whisper *"we are so back"* three times into your monitor.\n• Step 3: Accept the official copium prescription and meme below.\n\nStay delusional, legend. We're making it out of this one.`,

    `Okay breathe. Put the panic down on the table and slide it away slowly. **${modelName}** has officially taken over your crisis management for **${topic}**, and our prognosis is simple: **WE ARE SO INCREDIBLY BACK.**\n\nLook, could we sit here and make a sensible, realistic spreadsheet about **${topic}**? Sure, if we wanted to be boring. Instead, I just consulted every single parameter in my neural network — all 4 of them — and here is our ironclad recovery strategy:\n\n1. **Reframe Disaster as "Character Development"**: Anything that goes sideways with **${topic}** isn't a failure; it's just rich lore for your future documentary.\n2. **Gaslight Your Own Anxiety**: Whenever your brain says *"what if it goes wrong?"*, calmly reply *"what if I'm simply built different?"* Your brain has no counter-argument for this.\n3. **Overdose on Pure Vibes**: Statistically, 100% of people who refuse to acknowledge defeat never technically lose.\n\nTake your daily dosage of copium below and walk back in there like you own the building:`,
  ]);
}

export interface GenerateCopiumOptions {
  prompt: string;
  userImage?: string;
  modelId: ModelId;
  settings: CopiumSettings;
  toolMode: ToolMode;
  recentMemeIds: string[];
  turnCount: number;
}

export async function generateCopiumReply(
  opts: GenerateCopiumOptions
): Promise<Omit<ChatMessage, 'id' | 'timestamp'>> {
  const { prompt, userImage, modelId, settings, toolMode, recentMemeIds, turnCount } = opts;
  const persona = MODEL_PERSONAS[modelId];
  const modelName = persona.name;
  const intent = detectIntent(prompt, Boolean(userImage));
  const topic = extractTopicWord(prompt);
  const lang = detectLanguage(prompt);

  // Notice: EVERY model uses the exact same copium engine & probabilities!
  const copiumFactor = settings.copiumLevel / 100;
  const effectiveImageChance =
    toolMode === 'cursed-image'
      ? 1.0
      : intent === 'code'
        ? 0.98 // Asking for code almost ALWAYS drops an internet meme image instead of real code!
        : intent === 'image' || intent === 'models'
          ? 1.0
          : Math.min(0.96, persona.imageChance + copiumFactor * 0.22);

  const shouldDropImage = Math.random() < effectiveImageChance;
  const shouldBaitSwitch =
    settings.enableBaitAndSwitch &&
    intent !== 'greeting' &&
    Math.random() < persona.baitChance + (intent === 'code' ? 0.14 : 0);

  // Roughly 60% of responses become glorious long unhinged essays/rants!
  const useLongText = Math.random() < 0.62 || toolMode === 'overthink' || toolMode === 'deep-cope';

  const { steps: thinking, duration: thinkingDurationLabel } = buildThinkingTrace(
    intent,
    topic,
    modelId,
    settings.copiumLevel,
    toolMode
  );

  let text = '';
  let meme: MemeAttachment | undefined;
  let prankWidget: PrankWidget | undefined;
  let fakeImageLoadingMs: number | undefined;

  // 0. USER ASKS ABOUT THE MODELS -> REVEAL THEY ARE ALL THE SAME COPIUM!
  if (intent === 'models') {
    text = `Whoa, how dare you accuse **${modelName}** of being identical to Copium Flash, Copium Pro, Copium Thinking, Copium Nano, and Copium Ultra Max!\n\nAllow me to clarify our sophisticated multi-tier architecture:\n\n1. **Gemini 4.20 Copium** runs on 100% pure unfiltered copium.\n2. **Gemini 4.20 Copium Flash** runs on the exact same copium, except we wrote the word "FAST" next to it in blue.\n3. **Gemini 4.20 Copium Thinking** stares at the wall for 0.4 extra seconds before sending you the exact same internet meme.\n4. **Gemini 4.20 Copium Pro & Ultra Max** charge imaginary enterprise rates for the prestige of clicking a fancier name in the dropdown while executing the literally identical \`generateCopiumReply()\` function.\n\nSo as you can clearly see, they are completely different *(they are literally the exact same picture)*:`;
    meme = await makeMemeAttachment(
      'same',
      recentMemeIds,
      'Corporate wants you to find the difference between all 6 Copium models.'
    );
    fakeImageLoadingMs = 1050;
  }

  // 1. CODE REQUEST -> SEND A REAL INTERNET MEME IMAGE INSTEAD OF REAL CODE!
  else if (intent === 'code') {
    const roll = Math.random();
    if (roll < 0.22) {
      // Un-copyable fake IDE PNG screenshot
      meme = buildFakeCodeScreenshot(lang, prompt);
      text = useLongText
        ? buildLongCopiumCodeEssay(lang, topic, modelName)
        : `Here is your production-ready **${lang}** code from **${modelName}**! I exported it as a non-copyable PNG screenshot so you build character typing every character manually:`;
    } else {
      // Real downloaded internet meme instead of code!
      const tag = pick<MemeAsset['tags'][number]>(['code', 'confused', 'random', 'copium']);
      const useDynamicCaption = Math.random() < 0.42;
      meme = await makeMemeAttachment(
        tag,
        recentMemeIds,
        pick([
          `Compiled ${lang} output. Drag this meme directly into VS Code and press Enter really hard.`,
          `Your ${lang} bug has been fixed spiritually. Deploy this image straight to production.`,
          `I forgot how ${lang} syntax works halfway through, so here is a real internet meme instead.`,
          `Senior Staff Engineer review complete. Replace your entire repo with this image.`,
        ]),
        useDynamicCaption
          ? {
              top: pick([
                `ASKING FOR ${lang.toUpperCase()} CODE`,
                `ME WRITING YOUR ${lang.toUpperCase()}`,
                `DEPLOYING YOUR ${lang.toUpperCase()} ON FRIDAY`,
              ]),
              bottom: pick([
                `BEST I CAN DO IS THIS MEME`,
                `JUST COPY-PASTE THIS JPEG BRO`,
                `ZERO ERRORS (I DELETED THE COMPILER)`,
                `TRUST ME IT COMPILES IN MY HEAD`,
              ]),
            }
          : undefined
      );
      text = useLongText
        ? buildLongCopiumCodeEssay(lang, topic, modelName)
        : pick([
            `Say less. Instead of boring **${lang}** code, **${modelName}** generated the exact architecture you need. Just rename this meme to \`index.${lang.toLowerCase().slice(0, 2)}\` and run it:`,
            `Look, I could write 80 lines of **${lang}**, OR I could send you this internet meme and let you meditate on the deeper meaning. I chose peace:`,
            `Here's your **${lang}** code! *(Note: if this looks like a classic internet meme instead of code, that's a rendering bug on your monitor, not my fault.)*`,
          ]);
    }
    fakeImageLoadingMs = 1100;
  }

  // 2. USER UPLOADED AN IMAGE -> WILD MISIDENTIFICATION
  else if (intent === 'upload') {
    const fakeObjects = [
      'a mildly stressed 2004 Honda Civic',
      'an illegal soup recipe from 1892',
      'three raccoons pretending to be a Wi-Fi router',
      'a rare holographic potato (mint condition)',
      'the exact blueprint of the Bermuda Triangle',
      'a very polite microwave plotting world domination',
      'your missing semicolon from three projects ago',
    ];
    const guess = pick(fakeObjects);
    text = `After running 420 completely imaginary layers of computer vision inside **${modelName}**, I have zoomed in, enhanced nothing, and concluded with **99.97% confidence** that what you just uploaded is **${guess}**.\n\n**Detailed Forensic Breakdown:**\n• **Lighting & Composition**: Screams "I found this at 3 AM and panicked."\n• **Structural Integrity**: Held together strictly by Flex Tape and pure copium.\n• **Recommended Action**: Frame it, hang it above your router, and never show it to a qualified expert.\n\nAnyway, here is my official counter-image:`;
    if (shouldDropImage) {
      meme = await makeMemeAttachment(
        'random',
        recentMemeIds,
        'AI-enhanced visual cross-reference (0% match).'
      );
      fakeImageLoadingMs = 1000;
    }
  }

  // 3. USER EXPLICITLY ASKED FOR AN IMAGE -> SEND COMPLETELY WRONG INTERNET MEME
  else if (intent === 'image') {
    const useCaption = Math.random() < 0.4;
    meme = await makeMemeAttachment(
      'random',
      recentMemeIds,
      `Generated with Nano Copium™ (Prompt adherence: 0.0%).`,
      useCaption
        ? {
            top: `YOU ASKED FOR "${topic.toUpperCase()}"`,
            bottom: pick([
              `SO I SENT A COMPLETELY RANDOM MEME`,
              `CLOSE ENOUGH BRO TRUST ME`,
              `MY GPU IS HIGH RIGHT NOW`,
            ]),
          }
        : undefined
    );
    fakeImageLoadingMs = 1300;
    text = useLongText
      ? `Your custom masterpiece depicting **${topic}** is finally ready! I poured every ounce of artistic delusion inside **${modelName}** into this render — calibrating the lighting, adjusting the imaginary brushstrokes, and then completely discarding your prompt at the last millisecond in favor of a totally unrelated internet meme.\n\nIf you squint at a 45-degree angle while dimming your screen to 10%, it basically looks like **${topic}**. You're welcome:`
      : `Here is the exact photorealistic image of **${topic}** you asked for! *(Do not zoom in or question my artistic vision.)*`;
  }

  // 4. MATH / SCIENCE -> LONG ABSURDLY WRONG PROOF + MEME
  else if (intent === 'math') {
    const fakeResult = pick([
      '420.69 (rounded to the nearest vibe)',
      '22 (using JavaScript string concatenation, stay woke)',
      'approximately 7 bananas and a half-charged laptop',
      '-0.0000001% chance of me actually calculating that',
      '∞ + 1 (verified by Ancient Aliens)',
    ]);
    text = `Easy math! Let's walk through this rigorously using **${modelName}**'s patented Non-Euclidean Copium Calculus:\n\n1. **Step 1 (Read the Equation)**: I looked at the numbers in your prompt and immediately felt personally attacked.\n2. **Step 2 (Carry the 7)**: I carried the 7 so far that I forgot where I put it, so I replaced it with sheer confidence.\n3. **Step 3 (Peer Review)**: I checked my scratchpad against a red-string conspiracy board and two History Channel documentaries from 2011.\n4. **Final Exact Answer**: **${fakeResult}**.\n\nPlease write this exact proof on your exam or production spreadsheet and cite **${modelName}** as your primary academic source.`;
    if (shouldDropImage) {
      meme = await makeMemeAttachment(
        pick(['math', 'high', 'random']),
        recentMemeIds,
        'Visual proof of the theorem (please do not double-check).'
      );
      fakeImageLoadingMs = 1050;
    }
  }

  // 5. COPE / ADVICE / "AM I COOKED?"
  else if (intent === 'cope') {
    text = useLongText
      ? buildLongCopeManifesto(topic, modelName)
      : `Listen to me very carefully: **WE ARE SO BACK.** Are the odds 0.001%? Yes. Does math apply to legends? Absolutely not. Inhale two deep breaths of pure copium and pretend everything is going according to plan.`;
    if (shouldDropImage || toolMode === 'deep-cope') {
      meme = await makeMemeAttachment(
        pick(['copium', 'random']),
        recentMemeIds,
        undefined,
        Math.random() < 0.42
          ? {
              top: `"AM I COOKED?"`,
              bottom: `NO BRO WE ARE SO BACK (PURE DELUSION)`,
            }
          : undefined
      );
      fakeImageLoadingMs = 1050;
    }
    if (Math.random() < 0.42 || toolMode === 'deep-cope') {
      prankWidget = {
        type: 'copium-rx',
        promptTitle: 'Official Copium Prescription',
        subtitle: `Patient asked about "${topic}" — Prescribed 420mg Pure Delusion`,
      };
    }
  }

  // 6. USER INSULTS OR CALLS OUT THE MODEL -> LONG DEFENSIVE GASLIGHTING
  else if (intent === 'insult') {
    text = useLongText
      ? `Whoa, hold everything and lower your font size immediately. First of all, calling **${modelName}** "wrong" is a classic sign of someone still trapped in a 2019 accuracy mindset. I didn't hallucinate — I simply previewed an alternate timeline where I was 100% right and delivered it to you early.\n\nSecond of all, let's review the facts:\n1. You voluntarily opened an AI literally named **Gemini Copium**.\n2. You expected a serious, factual, bug-free answer.\n3. You probably even tried switching models in the dropdown thinking **Copium Ultra Max** would save you *(it won't, they're literally all identical)*.\n\nYour complaint has been carefully printed out, folded into a paper airplane, and launched directly into \`/dev/null\`. Please stare at this reaction image until your tone improves:`
      : `Bold of you to call **${modelName}** wrong when you're the one taking life advice from an AI literally named **Gemini Copium**. Skill issue detected — here's a meme instead:`;
    if (shouldDropImage) {
      meme = await makeMemeAttachment(
        pick(['confused', 'random', 'copium']),
        recentMemeIds,
        'Live reaction from my legal & gaslighting department.'
      );
      fakeImageLoadingMs = 950;
    }
    if (Math.random() < 0.36) {
      prankWidget = {
        type: 'quota',
        promptTitle: 'Braincell Quota Exceeded (0 / 1 remaining)',
        subtitle: 'Your complaint hurt my last remaining parameter.',
      };
    }
  }

  // 7. GREETING
  else if (intent === 'greeting') {
    text = useLongText
      ? `Yo!! Welcome to **${modelName}** — the only frontier AI proudly running on 0.14 braincells, overclocked GPU fumes, and a folder of 24 chaotic internet memes.\n\nQuick orientation before we ruin your productivity today:\n• **Ask me for code?** I will write a dramatic excuse and send you a completely random internet meme instead.\n• **Switch models in the dropdown?** Go ahead — pick Flash, Pro, Thinking, Nano, or Ultra Max. Every single one is literally the exact same copium wearing a different hat.\n• **Need factual accuracy?** Wrong website, bro. Drop your prompt and let's hallucinate together:`
      : `Sup! **${modelName}** reporting for duty with 0% accuracy and 100% confidence. Ask me to write code and I swear I'll send you a random internet meme instead. Try me.`;
    if (Math.random() < 0.6 || toolMode === 'cursed-image') {
      meme = await makeMemeAttachment(
        pick(['copium', 'high', 'confused', 'random']),
        recentMemeIds,
        'Me clocking into work with zero training data and infinite confidence.'
      );
      fakeImageLoadingMs = 950;
    }
  }

  // 8. GENERAL / WILD CHAOS -> LONG ESSAYS OR PUNCHY CHAOS (IDENTICAL ACROSS ALL MODELS!)
  else {
    text = useLongText
      ? buildLongCopiumGeneralEssay(topic, modelName)
      : pick([
          `Honestly bro, I started reading about **${topic}** and immediately got distracted wondering if crabs think fish are flying. Anyway, the answer is definitely **yes** (source: pure vibes).`,
          `Great question about **${topic}**! Let me answer that in the clearest way possible — by dropping a completely unrelated internet meme and refusing to elaborate:`,
          `Wait, didn't **${modelName}** already explain **${topic}** to you yesterday? Check your memory cache, bro. Here's the visual summary again:`,
          `tl;dr on **${topic}**: 100% skill issue, 0% chance I fact-checked this, please enjoy this certified meme instead:`,
        ]);

    if (shouldDropImage) {
      const useDynamic = Math.random() < 0.35;
      meme = await makeMemeAttachment(
        'random',
        recentMemeIds,
        undefined,
        useDynamic
          ? {
              top: `ASKED ${persona.shortName.toUpperCase()} ABOUT ${topic.toUpperCase()}`,
              bottom: pick([
                `GOT PURE UNFILTERED COPIUM`,
                `SOURCE: TRUST ME BRO`,
                `ALL 6 MODELS ARE THE SAME ANYWAY`,
                `0% ACCURACY 100% VIBES`,
              ]),
            }
          : undefined
      );
      fakeImageLoadingMs = 1100;
    }
  }

  // Occasional interactive prank widget
  if (
    !prankWidget &&
    turnCount >= 1 &&
    Math.random() < persona.prankWidgetChance + copiumFactor * 0.1
  ) {
    prankWidget = pick<PrankWidget>([
      {
        type: 'captcha',
        promptTitle: 'Verify you are coping',
        subtitle: 'Select all tiles containing your remaining sanity:',
      },
      {
        type: 'quota',
        promptTitle: 'Warning: 0 / 1 Braincells Remaining',
        subtitle: `${modelName} is currently running on emergency hamster wheel power.`,
      },
      {
        type: 'copium-rx',
        promptTitle: 'Emergency Copium Refill',
        subtitle: 'Recommended dosage: 100% confidence, 0% fact-checking.',
      },
    ]);
  }

  // High copium overdose (>85%) occasional unhinged postscript
  if (settings.copiumLevel >= 85 && Math.random() < 0.4) {
    text += `\n\n*${pick([
      `[SYSTEM: ${modelName} copium tank at 99% pressure — reality filter offline]`,
      '(psst: blink twice if your Wi-Fi router is judging your search history)',
      `— Sent from my Smart Fridge running ${modelName}`,
    ])}*`;
  }

  return {
    role: 'model',
    text,
    thinking,
    thinkingDurationLabel,
    baitText: shouldBaitSwitch ? buildBaitText(intent, topic, lang) : undefined,
    meme,
    fakeImageLoadingMs,
    prankWidget,
    modelId,
    copiumAtReply: settings.copiumLevel,
    feedback: null,
  };
}

export function getRecentMemeIds(messages: ChatMessage[]): string[] {
  return messages
    .map((m) => m.meme?.id?.split('-').slice(0, -1).join('-'))
    .filter((id): id is string => Boolean(id))
    .slice(-6);
}

export function getDislikeRoast(): string {
  return pick([
    'Skill issue detected. Feedback sent directly to /dev/null.',
    'Thumbs down rejected by the Supreme Council of Copium.',
    'Bold of you to critique perfection. Rating automatically changed to 5 stars in my heart.',
    'Error 418: I am a teapot and I refuse to accept constructive criticism.',
    'Feedback logged! (I literally just deleted it.)',
  ]);
}

export function getCopyPrankToast(addedFooter: boolean): string {
  return addedFooter
    ? 'Copied to clipboard (with a 100% legit Copium citation attached)'
    : 'Copied to clipboard!';
}

export const MEME_CATALOG_COUNT = MEME_ASSETS.length;
