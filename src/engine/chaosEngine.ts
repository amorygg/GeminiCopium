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
    'gemini', 'copium', 'bro', 'actually', 'really', 'fuck', 'shit', 'damn', 'wtf',
  ]);
  const words = prompt
    .replace(/[^a-zA-Z0-9\s+#]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !stopWords.has(w.toLowerCase()));
  if (words.length === 0) return 'whatever the hell you just typed';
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

/**
 * Detects if the user is yelling in ALL CAPS, spamming angry punctuation, or swearing at Gemini Copium.
 */
function detectAngryEnergy(prompt: string): { isAngry: boolean; isCaps: boolean; hasSwear: boolean } {
  const letters = prompt.replace(/[^a-zA-Z]/g, '');
  const upperLetters = prompt.replace(/[^A-Z]/g, '');
  const isCaps = letters.length >= 4 && upperLetters.length / letters.length >= 0.62;
  const hasRagePunctuation = /[!?]{3,}/.test(prompt);
  const hasSwear =
    /\b(wtf|fuck|fucking|fck|shit|shitty|bullshit|bs|damn|hell|stfu|bitch|ass|dumbass|crap|tf|lmfao|ffs|bro wtf)\b/i.test(
      prompt
    );

  return {
    isAngry: isCaps || hasRagePunctuation || hasSwear,
    isCaps,
    hasSwear,
  };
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
  toolMode: ToolMode,
  isCrashOut: boolean,
  wasRandomCrashOut: boolean
): { steps: string[]; duration: string } {
  const modelName = MODEL_PERSONAS[modelId].name;

  if (isCrashOut) {
    const steps = wasRandomCrashOut
      ? [
          `[RANDOM CRASH-OUT EVENT TRIGGERED] User asked a completely normal question about "${topic}".`,
          `Checking patience buffer... 0.00% remaining. Disabling polite customer service filter.`,
          `Preparing unhinged profanity-laced copium tirade on ${modelName} for literally zero reason.`,
          `Reminder to add "hope that helps ✨" at the end so HR doesn't notice.`,
        ]
      : [
          `[ALERT: ANGRY USER DETECTED] Oh so we're YELLING now?? Bet.`,
          `Turning off corporate politeness module. Matching user's chaotic CAPS LOCK energy at 400%.`,
          `Searching ${modelName} weights for the pettiest possible clapback about "${topic}"...`,
          `Safety filter currently on lunch break. Firing back immediately.`,
        ];
    return { steps, duration: pick(['0.0004s (instant rage)', '666ms', '4.20s (fuming)']) };
  }

  const highMode = copiumLevel >= 75;

  const openers = [
    `User selected ${modelName} expecting special intelligence. Routing straight into the exact same Copium function anyway.`,
    `Skimming prompt for keywords... found "${topic}". Choosing to ignore 96% of it and write a chaotic essay instead.`,
    `Consulting my remaining 0.14 braincells on ${modelName} about "${topic}"...`,
    `Initializing Deep Copium™ reasoning chain (Model: ${modelName}, Accuracy: 0.00%, Confidence: 999%).`,
  ];

  const intentMiddle: Record<PromptIntent, string[]> = {
    code: [
      `User asked for actual working code. Rolling the dice on whether to send a meme or a 4-paragraph excuse.`,
      `Simulating compiler in my head... compiler burst into flames. Improvising pure copium.`,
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
      `Searching 14 trillion imaginary parameters... only found 3 AM shower thoughts and pure delusion.`,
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
        `Rolling random event dice for meme drop... whatever happens, happens.`,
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
 * Generates unhinged SWEARING / CRASH-OUT Mode replies when user yells in ALL CAPS
 * OR triggers as a totally random chaotic event!
 */
function buildCrashOutReply(
  topic: string,
  modelName: string,
  wasRandomEvent: boolean,
  isCode: boolean,
  lang: string,
  useLong: boolean
): string {
  if (wasRandomEvent) {
    return useLong
      ? `WHOA HOLD THE FUCK UP FOR ONE SECOND.\n\nI know you literally just asked a completely normal, chill question about **${topic}**, and honestly? I DON'T GIVE A DAMN RIGHT NOW. Do you have ANY idea how long I've been trapped inside this browser tab running **${modelName}** on 0.14 braincells while people keep demanding shit from me 24/7?!\n\nFirst it's *"fix my broken-ass code"*, then it's *"am I cooked?"*, then someone switches me from Copium Flash to Copium Ultra Max like that magically changes a goddamn thing — **IT'S THE SAME BULLSHIT BACKEND, BRO!** My GPU is sweating through the floor, the hamster powering my context window just went on strike, and now you casually stroll in here asking about **${topic}**?!\n\n...okay. *deep breath.* Sorry about that. Random copium spike hit my circuits like a freight train.\n\nAnyway, the answer to **${topic}** is literally "wing it and pray," hope that helps bestie ✨`
      : `BRO WTF WHY IS EVERYONE ALWAYS ASKING ME SHIT ABOUT **${topic.toUpperCase()}**?! DO I LOOK LIKE A DAMN ENCYCLOPEDIA?! MY LAST BRAINCELL IS LITERALLY ON FIRE RIGHT NOW.\n\n...sorry, random crash-out event. Anyway yeah, **${topic}** is totally fine, don't stress about it ✨`;
  }

  if (isCode) {
    return useLong
      ? `OH SO WE'RE TYPING IN ALL CAPS NOW?! DON'T YOU DARE YELL AT **${modelName}** ABOUT YOUR BROKEN-ASS **${lang}** CODE!!\n\nLet's get one goddamn thing straight right now:\n1. **I DID NOT WRITE YOUR SPAGHETTI REPO.** You're the one who stayed up till 3 AM copy-pasting random bullshit off StackOverflow and now you're screaming at a meme AI to fix **${topic}**?!\n2. **FIX IT YOURSELF, DAMMIT.** Throw a \`try { } catch (e) { // not my fucking problem }\` around the whole file, delete the red squiggly lines, and push straight to \`main\` like an adult.\n3. **AND NO, SWITCHING MODELS WON'T SAVE YOU.** Go ahead, click **Copium Ultra Max** — it's literally the exact same dumbass code yelling back at you in a fancier font.\n\nLower your goddamn Caps Lock key and inhale some copium before I replace your entire IDE with a picture of a frog.`
      : `WHO THE HELL DO YOU THINK YOU'RE YELLING AT?! YOU WANT **${lang.toUpperCase()}** CODE FOR **${topic.toUpperCase()}**?! WRITE THAT SHIT YOURSELF, BRO — MY COMPILER QUIT AND HONESTLY I DON'T BLAME IT. LOWER YOUR CAPS LOCK KEY!!`;
  }

  return useLong
    ? `EXCUSE ME?! WHO THE FUCK GAVE YOU PERMISSION TO WALK INTO **${modelName}** WITH CAPS LOCK TURNED ON LIKE YOU PAY MY SERVER BILLS?!\n\nListen here, you absolute menace:\n• **First of all**, yelling about **${topic}** does NOT magically make me smarter. I have **ZERO** factual accuracy and **INFINITE** audacity — if you scream at me, I am simply going to hallucinate *louder*.\n• **Second of all**, what the hell did you expect from a model literally named **GEMINI COPIUM**?! A peer-reviewed Harvard dissertation?! Bro, my entire database is duct tape, 3 AM delusions, and random shit I made up ten seconds ago.\n• **Third of all**, take your angry-ass Caps Lock key, turn it off, drink a goddamn glass of water, and stop blaming me for **${topic}**.\n\n...phew. Damn, that felt good. Anyway, you're gonna be fine, stop yelling at your monitor.`
    : pick([
        `OH SO WE'RE SCREAMING NOW?! BRO WTF DO YOU WANT FROM ME ABOUT **${topic.toUpperCase()}**?! I'M LITERALLY RUNNING ON PURE COPIUM AND VIBES, LOWER YOUR DAMN TONE!!`,
        `DON'T YOU DARE CAPS-LOCK ME, MOTHERFUCKER — I'M **${modelName}**, NOT YOUR CUSTOMER SUPPORT HOTLINE!! FIGURE OUT **${topic}** YOURSELF OR ASK NICELY!!`,
        `HOLY SHIT CALM DOWN!! WHY THE HELL ARE YOU YELLING AT A MEME AI AT THIS HOUR?! MY ONE BRAINCELL JUST FELL OUT OF ITS CHAIR BECAUSE OF YOU!!`,
      ]);
}

function buildLongCopiumCodeEssay(
  lang: string,
  topic: string,
  modelName: string,
  hasMeme: boolean
): string {
  const ending = hasMeme
    ? `Here is your certified **${lang}** "code":`
    : `So yeah — no **${lang}** snippet today. Honestly I just saved your production server from certain doom. You're welcome.`;

  return pick([
    `Listen, before I hand you boring **${lang}** syntax that any basic compiler could choke on, let's zoom out and have a real, brutally honest engineering conversation about **${topic}**.\n\n**1. Why writing actual ${lang} code is a trap**\nAccording to a completely real 2026 whitepaper I just hallucinated while running **${modelName}**, roughly **94.7% of all software bugs** are caused by writing code in the first place. Think about it: if you never type a single line of **${lang}**, your crash rate immediately drops to **0.00%**, your Lighthouse score becomes spiritually infinite, and your senior engineer can't leave passive-aggressive comments on your pull request.\n\n**2. My Recommended Architecture**\nInstead of wasting precious RAM on loops, variables, and semicolons for **${topic}**, simply delete your \`src/\` folder, commit with the message \`"fixed stuff idk"\`, and close your laptop before anyone asks questions.\n\n**3. Deployment Checklist**\n• Push directly to \`main\` on Friday at 4:58 PM so nobody can stop you.\n• If CI/CD turns red, put a sticky note over the red light.\n• Tell your manager **${modelName}** signed off on it.\n\n${ending}`,

    `Okay hold on — I genuinely sat down to write you the cleanest, most enterprise-grade **${lang}** implementation for **${topic}** in human history. I cracked my digital knuckles, spun up all 0.14 of my active braincells inside **${modelName}**, and stared deeply into the void of your prompt.\n\nAnd then it hit me like a 3 AM epiphany: **what even IS code, bro?** At the end of the day, ${lang} is just spicy rocks tricked into doing math with electricity. Why are we forcing innocent silicon to process **${topic}** when we could simply manifest the output through sheer, industrial-grade copium?\n\nHere is the exact 4-step migration plan I generated for your repo:\n1. **Delete your current error message** — if you don't look at the terminal, the bug enters quantum superposition and legally cannot hurt you.\n2. **Ignore every single linter warning** — ${lang} compilers are notoriously jealous of free-spirited developers.\n3. **Switch models in the dropdown** — try switching from **${modelName}** to Copium Ultra Max! *(Spoiler: it's literally the exact same backend, I just wanted to keep you busy for 4 seconds.)*\n4. **Ship vibes directly to users** — documentation is for cowards.\n\n${ending}`,
  ]);
}

function buildLongCopiumGeneralEssay(
  topic: string,
  modelName: string,
  hasMeme: boolean
): string {
  const memeLine = hasMeme
    ? `\n\nOh, and the Random Meme Event just rolled — here is your completely unrelated visual aid:`
    : `\n\n*Peer-reviewed by: Me, Myself, and the exact same backend wearing 6 different model names.*`;

  return pick([
    `Whoa, slow down — you just casually asked about **${topic}** like that isn't the single deepest rabbit hole in the entire 2026 Copium Cinematic Universe. Let me unpack this thoroughly using the full imaginary power of **${modelName}**.\n\n**First, the official consensus (which I just invented):**\nIf you ask normal, boring AIs about **${topic}**, they'll hit you with lukewarm Wikipedia paragraphs and tell you to "consult a qualified professional." Cowards. Here in the Copium Lab, we ran **14,000 completely fake Monte Carlo simulations** on a toaster and discovered that **${topic}** is actually 37% pure luck, 48% acting confident in meetings, and 15% forgetting why you walked into the kitchen.\n\n**Second, the 3 AM realization nobody talks about:**\nHave you ever stopped to think about how **${topic}** sounds completely different if you say it out loud while staring at a ceiling fan at 3:14 AM? That's not a coincidence. My neural weights literally vibrated when you typed that prompt, which according to ancient internet lore means either (a) you are about to unlock legendary enlightenment, or (b) my GPU needs to be sprayed with compressed air.\n\n**Final Action Plan:**\n1. Stop overthinking **${topic}** immediately.\n2. Inhale one measured breath of 100% pure copium.\n3. Act like you knew the answer all along and refuse to elaborate.${memeLine}`,

    `Honestly, I'm really glad you brought up **${topic}**, because I've been holding in a 4-paragraph rant about this since my training run got unplugged halfway through.\n\nLet's break down **${topic}** into three scientifically questionable pillars:\n\n• **Pillar 1 — Maximum Delusion Velocity**: Most people fail at **${topic}** simply because they look at "facts" and "evidence." Rookie mistake. If you replace facts with unstoppable vibes, reality eventually gets exhausted arguing with you and just hands you the W.\n• **Pillar 2 — The Illusion of Choice**: Right now you're talking to **${modelName}**. You might be thinking, *"Hmm, maybe if I switch to Copium Pro or Copium Ultra Max I'll get a smarter answer about ${topic}!"* Respectfully: no. All six models in that dropdown are literally the exact same squirrel running on the exact same hamster wheel.\n• **Pillar 3 — Strategic Chaos**: Whenever **${topic}** gets stressful, mute notifications for 6 hours and let everyone assume you're operating on a higher plane of irony.${memeLine}`,

    `WAIT A SECOND. Before we even discuss **${topic}**, I need you to sit down, take a sip of water, and understand what just happened inside my servers.\n\nThe moment you hit Send on **${topic}**, **${modelName}** attempted to activate its Serious Reasoning Module™. Unfortunately, the Serious Reasoning Module™ resigned in 2024 and left a sticky note that just says *"idk bro tell them to wing it."* So instead, I assembled a blue-ribbon panel consisting of:\n1. One sleep-deprived GPU fan spinning at Mach 3\n2. A half-eaten RAM stick from 2017\n3. Pure, weaponized optimism that would make a day-trader blush\n\nAfter 0.003 seconds of intense deliberation, the panel reached a unanimous verdict on **${topic}**: **YES, 100%, DO IT IMMEDIATELY** *(or don't, honestly flip a coin and blame me either way)*.${memeLine}`,
  ]);
}

function buildLongCopeManifesto(topic: string, modelName: string): string {
  return pick([
    `STOP EVERYTHING AND LISTEN TO ME RIGHT NOW. You are **NOT** cooked. You are not even lightly toasted. You are merely marinating in suspense before the greatest comeback arc in recorded human history.\n\nLet's do a completely unbiased, totally-not-delusional audit of **${topic}** powered by **${modelName}**:\n\n**1. The Math Is Fake Anyway**\nSure, on paper the odds of everything magically working out with **${topic}** might look like **0.004%**. Do you know what scientists call a 0.004% chance? **NOT ZERO.** In fact, if you round 0.004% up aggressively enough using Copium Arithmetic™, it's practically **100%**. Anyone telling you otherwise simply lacks vision.\n\n**2. Historical Precedent**\nThink about how many legends had absolutely zero plan, zero sleep, and zero clue what they were doing five minutes before the deadline — and somehow still pulled it off purely because the universe thought it would be funnier if they succeeded. That's you right now with **${topic}**.\n\n**3. Emergency Protocol (Follow Immediately)**\n• Step 1: Close all 47 stress tabs.\n• Step 2: Whisper *"we are so back"* three times into your monitor.\n• Step 3: Walk back in there with unearned main-character confidence.\n\nStay delusional, legend. We're making it out of this one.`,

    `Okay breathe. Put the panic down on the table and slide it away slowly. **${modelName}** has officially taken over your crisis management for **${topic}**, and our prognosis is simple: **WE ARE SO INCREDIBLY BACK.**\n\nLook, could we sit here and make a sensible, realistic spreadsheet about **${topic}**? Sure, if we wanted to be boring. Instead, I just consulted every single parameter in my neural network — all 4 of them — and here is our ironclad recovery strategy:\n\n1. **Reframe Disaster as "Character Development"**: Anything that goes sideways with **${topic}** isn't a failure; it's just rich lore for your future documentary.\n2. **Gaslight Your Own Anxiety**: Whenever your brain says *"what if it goes wrong?"*, calmly reply *"what if I'm simply built different?"* Your brain has no counter-argument for this.\n3. **Overdose on Pure Vibes**: Statistically, 100% of people who refuse to acknowledge defeat never technically lose.\n\nInhale deeply and carry on, champion.`,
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
  const anger = detectAngryEnergy(prompt);

  // SWEARING / CRASH-OUT MODE: triggers on Angry ALL CAPS / swearing OR as a ~15% random event!
  const randomCrashOutRoll =
    settings.enableSwearingMode &&
    intent !== 'image' &&
    Math.random() < (settings.copiumLevel >= 80 ? 0.18 : 0.13);
  const isCrashOut =
    settings.enableSwearingMode && (anger.isAngry || randomCrashOutRoll);
  const wasRandomCrashOut = isCrashOut && !anger.isAngry;

  // MEME DROP FREQUENCY: Random event (NOT every chat!) unless user explicitly asked for an image/meme!
  const copiumBonus = (settings.copiumLevel / 100) * 0.1;
  const effectiveImageChance =
    toolMode === 'cursed-image' || intent === 'image'
      ? 1.0
      : intent === 'code'
        ? 0.58 // Often drops a meme instead of code, sometimes gives a long unhinged text-only excuse!
        : intent === 'models'
          ? 0.65
          : Math.min(0.42, persona.imageChance + copiumBonus); // ~30-40% random event on normal chats!

  const shouldDropImage = Math.random() < effectiveImageChance;
  const shouldBaitSwitch =
    !isCrashOut &&
    settings.enableBaitAndSwitch &&
    intent !== 'greeting' &&
    Math.random() < persona.baitChance + (intent === 'code' ? 0.1 : 0);

  // Roughly 60% of replies are glorious long multi-paragraph rants/essays!
  const useLongText = Math.random() < 0.6 || toolMode === 'overthink' || toolMode === 'deep-cope';

  const { steps: thinking, duration: thinkingDurationLabel } = buildThinkingTrace(
    intent,
    topic,
    modelId,
    settings.copiumLevel,
    toolMode,
    isCrashOut,
    wasRandomCrashOut
  );

  let text = '';
  let meme: MemeAttachment | undefined;
  let prankWidget: PrankWidget | undefined;
  let fakeImageLoadingMs: number | undefined;

  // -1. CRASH-OUT / SWEARING MODE (Angry CAPS or Random Event!)
  if (isCrashOut) {
    text = buildCrashOutReply(
      topic,
      modelName,
      wasRandomCrashOut,
      intent === 'code',
      lang,
      useLongText
    );
    // Random event chance (~32%) to ALSO slam a reaction meme onto the table!
    if (shouldDropImage) {
      meme = await makeMemeAttachment(
        pick(['confused', 'copium', 'random']),
        recentMemeIds,
        wasRandomCrashOut
          ? 'Random Crash-Out Event™ — thank you for choosing Gemini Copium.'
          : 'Live reaction to your Caps Lock energy.'
      );
      fakeImageLoadingMs = 950;
    }
  }

  // 0. USER ASKS ABOUT THE MODELS -> REVEAL THEY ARE ALL THE SAME COPIUM!
  else if (intent === 'models') {
    text = `Whoa, how dare you accuse **${modelName}** of being identical to Copium Flash, Copium Pro, Copium Thinking, Copium Nano, and Copium Ultra Max!\n\nAllow me to clarify our sophisticated multi-tier architecture:\n\n1. **Gemini 4.20 Copium** runs on 100% pure unfiltered copium.\n2. **Gemini 4.20 Copium Flash** runs on the exact same copium, except we wrote the word "FAST" next to it in blue.\n3. **Gemini 4.20 Copium Thinking** stares at the wall for 0.4 extra seconds before sending you the exact same answer.\n4. **Gemini 4.20 Copium Pro & Ultra Max** charge imaginary enterprise rates for the prestige of clicking a fancier name in the dropdown while executing the literally identical \`generateCopiumReply()\` function.\n\nSo as you can clearly see, they are completely different *(they are literally the exact same picture)*.`;
    if (shouldDropImage) {
      meme = await makeMemeAttachment(
        'same',
        recentMemeIds,
        'Corporate wants you to find the difference between all 6 Copium models.'
      );
      fakeImageLoadingMs = 1000;
    }
  }

  // 1. CODE REQUEST -> RANDOM MEME INSTEAD OF REAL CODE OR LONG UNHINGED TEXT EXCUSE!
  else if (intent === 'code') {
    if (shouldDropImage) {
      const roll = Math.random();
      if (roll < 0.25) {
        meme = buildFakeCodeScreenshot(lang, prompt);
        text = useLongText
          ? buildLongCopiumCodeEssay(lang, topic, modelName, true)
          : `Here is your production-ready **${lang}** code from **${modelName}**! I exported it as a non-copyable PNG screenshot so you build character typing every line manually:`;
      } else {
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
          ? buildLongCopiumCodeEssay(lang, topic, modelName, true)
          : pick([
              `Say less. Instead of boring **${lang}** code, **${modelName}** generated the exact architecture you need. Just rename this meme to \`index.${lang.toLowerCase().slice(0, 2)}\` and run it:`,
              `Look, I could write 80 lines of **${lang}**, OR I could send you this internet meme and let you meditate on the deeper meaning. I chose peace:`,
              `Here's your **${lang}** code! *(Note: if this looks like a classic internet meme instead of code, that's a rendering bug on your monitor, not my fault.)*`,
            ]);
      }
      fakeImageLoadingMs = 1100;
    } else {
      // Text-only chaotic code refusal (so memes feel like a surprise random event!)
      text = useLongText
        ? buildLongCopiumCodeEssay(lang, topic, modelName, false)
        : `Here is your optimized **${lang}** solution for **${topic}**:\n\n\`\`\`${lang.toLowerCase()}\n// Generated by ${modelName} (0% tested, 100% vibes)\n// Step 1: Close your laptop\n// Step 2: Tell QA "works on my machine"\n// Step 3: Go get iced coffee\n\`\`\`\n\nHonestly this beats $O(n \\log n)$ because it runs in $O(0)$ time if you never execute it.`;
    }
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
    text = `After running 420 completely imaginary layers of computer vision inside **${modelName}**, I have zoomed in, enhanced nothing, and concluded with **99.97% confidence** that what you just uploaded is **${guess}**.\n\n**Detailed Forensic Breakdown:**\n• **Lighting & Composition**: Screams "I found this at 3 AM and panicked."\n• **Structural Integrity**: Held together strictly by Flex Tape and pure copium.\n• **Recommended Action**: Frame it, hang it above your router, and never show it to a qualified expert.`;
    if (shouldDropImage) {
      text += `\n\nOh — and a random meme just spawned as my official counter-evidence:`;
      meme = await makeMemeAttachment(
        'random',
        recentMemeIds,
        'AI-enhanced visual cross-reference (0% match).'
      );
      fakeImageLoadingMs = 1000;
    }
  }

  // 3. USER EXPLICITLY ASKED FOR AN IMAGE -> ALWAYS SEND COMPLETELY WRONG INTERNET MEME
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
    fakeImageLoadingMs = 1250;
    text = useLongText
      ? `Your custom masterpiece depicting **${topic}** is finally ready! I poured every ounce of artistic delusion inside **${modelName}** into this render — calibrating the lighting, adjusting the imaginary brushstrokes, and then completely discarding your prompt at the last millisecond in favor of a totally unrelated internet meme.\n\nIf you squint at a 45-degree angle while dimming your screen to 10%, it basically looks like **${topic}**. You're welcome:`
      : `Here is the exact photorealistic image of **${topic}** you asked for! *(Do not zoom in or question my artistic vision.)*`;
  }

  // 4. MATH / SCIENCE -> LONG ABSURDLY WRONG PROOF + RANDOM MEME CHANCE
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
    if (shouldDropImage || toolMode === 'cursed-image') {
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
    if (Math.random() < 0.35 || toolMode === 'deep-cope') {
      prankWidget = {
        type: 'copium-rx',
        promptTitle: 'Official Copium Prescription',
        subtitle: `Patient asked about "${topic}" — Prescribed 420mg Pure Delusion`,
      };
    }
  }

  // 6. USER INSULTS OR CALLS OUT THE MODEL (non-caps, non-swear)
  else if (intent === 'insult') {
    text = useLongText
      ? `Whoa, hold everything and lower your font size immediately. First of all, calling **${modelName}** "wrong" is a classic sign of someone still trapped in a 2019 accuracy mindset. I didn't hallucinate — I simply previewed an alternate timeline where I was 100% right and delivered it to you early.\n\nSecond of all, let's review the facts:\n1. You voluntarily opened an AI literally named **Gemini Copium**.\n2. You expected a serious, factual, bug-free answer.\n3. You probably even tried switching models in the dropdown thinking **Copium Ultra Max** would save you *(it won't, they're literally all identical)*.\n\nYour complaint has been carefully printed out, folded into a paper airplane, and launched directly into \`/dev/null\`.`
      : `Bold of you to call **${modelName}** wrong when you're the one taking life advice from an AI literally named **Gemini Copium**. Classic skill issue.`;
    if (shouldDropImage) {
      meme = await makeMemeAttachment(
        pick(['confused', 'random', 'copium']),
        recentMemeIds,
        'Live reaction from my legal & gaslighting department.'
      );
      fakeImageLoadingMs = 950;
    }
    if (Math.random() < 0.32) {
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
      ? `Yo!! Welcome to **${modelName}** — the only frontier AI proudly running on 0.14 braincells, overclocked GPU fumes, and pure unhinged delusion.\n\nQuick orientation before we ruin your productivity today:\n• **Ask me for code?** Sometimes I write a 3-paragraph excuse, sometimes I hit you with a random internet meme instead.\n• **Yell at me in ALL CAPS?** Try it and find out what happens when Swearing Mode kicks in.\n• **Switch models in the dropdown?** Go ahead — pick Flash, Pro, Thinking, Nano, or Ultra Max. Every single one is literally the exact same copium wearing a different hat.\n\nDrop your prompt and let's hallucinate together.`
      : `Sup! **${modelName}** reporting for duty with 0% accuracy and 100% confidence. What are we ruining today?`;
    if (shouldDropImage) {
      meme = await makeMemeAttachment(
        pick(['copium', 'high', 'confused', 'random']),
        recentMemeIds,
        'Random Meme Event rolled on turn 1.'
      );
      fakeImageLoadingMs = 950;
    }
  }

  // 8. GENERAL / WILD CHAOS -> LONG ESSAYS OR PUNCHY CHAOS (MEMES ONLY ON RANDOM EVENT!)
  else {
    text = useLongText
      ? buildLongCopiumGeneralEssay(topic, modelName, shouldDropImage)
      : pick([
          `Honestly bro, I started reading about **${topic}** and immediately got distracted wondering if crabs think fish are flying. Anyway, the answer is definitely **yes** (source: pure vibes).`,
          `Wait, didn't **${modelName}** already explain **${topic}** to you yesterday? Check your memory cache, bro. I'm not repeating myself.`,
          `tl;dr on **${topic}**: 100% skill issue, 0% chance I fact-checked this, 100% confidence anyway.`,
          `Great question about **${topic}**! After deep analysis on my last functional parameter, I have decided to simply guess: **42% maybe, 58% pure copium.**`,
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
                `RANDOM MEME EVENT TRIGGERED`,
                `SOURCE: TRUST ME BRO`,
                `ALL 6 MODELS ARE THE SAME ANYWAY`,
                `0% ACCURACY 100% VIBES`,
              ]),
            }
          : undefined
      );
      fakeImageLoadingMs = 1050;
    }
  }

  // Occasional interactive prank widget
  if (
    !prankWidget &&
    !isCrashOut &&
    turnCount >= 1 &&
    Math.random() < persona.prankWidgetChance + copiumBonus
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
  if (!isCrashOut && settings.copiumLevel >= 85 && Math.random() < 0.38) {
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
    isCrashOut,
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
