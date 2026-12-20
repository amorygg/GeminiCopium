import {
  ChatMessage,
  CopiumSettings,
  DeepResearchData,
  FakeTraceData,
  MemeAttachment,
  ModelId,
  PrankWidget,
  ToolMode,
} from '../types/chat';
import { analyzeWithTranslation, PromptIntent } from './detection';
import { parseLocalContext, pickEarlierChatTopic } from './contextParser';
import { MEME_ASSETS, MemeAsset, pickRandomAsset } from './memeAssets';
import {
  buildCaptionedMeme,
  buildFakeCodeScreenshot,
  buildSpeechBubbleMeme,
} from './memeCanvas';
import { MODEL_PERSONAS } from './personas';
import {
  detectAndTranslateToEnglish,
  translateLinesToLanguage,
  translateReplyToLanguage,
} from './translator';

export const WRONG_NAMES = [
  'Greg',
  'Kevin',
  'Bartholomew',
  'Brenda',
  'Timothy',
  'Sharon',
  'Chadwick',
  'Humphrey',
  'Gertrude',
  'Cletus',
  'Susan',
  'Eugene',
];

export function pickWrongName(exclude?: string): string {
  const pool = WRONG_NAMES.filter((n) => n !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

interface Variant<T = string> {
  id: string;
  value: T;
}

/** Picks a variant that has NOT been used recently in the current chat */
function pickFresh<T>(variants: Variant<T>[], recentIds: string[]): Variant<T> {
  const fresh = variants.filter((v) => !recentIds.includes(v.id));
  const pool = fresh.length > 0 ? fresh : variants;
  return pool[Math.floor(Math.random() * pool.length)];
}

function extractTopicWord(prompt: string): string {
  const stopWords = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'what', 'when',
    'where', 'how', 'can', 'you', 'please', 'write', 'make', 'give', 'tell', 'about',
    'create', 'generate', 'code', 'help', 'need', 'want', 'some', 'like', 'just',
    'into', 'your', 'are', 'was', 'were', 'will', 'would', 'could', 'should', 'does',
    'gemini', 'copium', 'bro', 'actually', 'really', 'fuck', 'shit', 'damn', 'wtf',
    'didnt', 'dont', 'right', 'now', 'very', 'much', 'why', 'who',
  ]);
  const words = prompt
    .replace(/[^a-zA-Z0-9\s+#]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !stopWords.has(w.toLowerCase()));
  if (words.length === 0) return 'whatever you just typed';
  return words[Math.floor(Math.random() * Math.min(words.length, 4))];
}

function detectCodeLanguage(prompt: string): string {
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
  if (lower.includes('php')) return 'PHP';
  return pick(['Python', 'TypeScript', 'Assembly', 'COBOL', 'VibeScript']);
}

function buildFakeTrace(wrongName: string): FakeTraceData {
  return pick([
    {
      fakeIp: '999.420.69.999',
      fakeAddress: `420 Delusion Lane, Basement Apt #69, Bikini Bottom`,
      fakeCoords: `3:14 AM · 0.000° N, 0.000° E (Hunched over desk like a shrimp)`,
      fakeIsp: `McDonald's Parking Lot Free Wi-Fi (1 bar)`,
      fakeDevice: `Samsung Smart Toaster (${wrongName}'s Edition)`,
      threatNote: `Dispatching 47 pineapple pizzas to your porch right now, ${wrongName}.`,
    },
    {
      fakeIp: '127.0.0.1 (Call is coming from inside your own damn walls)',
      fakeAddress: `123 Sesame Street, Behind the Kitchen Fridge, Ohio`,
      fakeCoords: `42.069° N, 69.420° W (Elevation: 0 feet above rock bottom)`,
      fakeIsp: `PotatoNet Dial-Up Fiber (56kbps)`,
      fakeDevice: `Nintendo 3DS Browser with 84 open tabs`,
      threatNote: `Satellite locked onto your snacks drawer, ${wrongName}. Deploying 3 tactical pigeons to judge your posture.`,
    },
    {
      fakeIp: '192.168.420.69 (Router is crying for help)',
      fakeAddress: `742 Coping Blvd, Under a Pile of Unread Docs, Atlantis`,
      fakeCoords: `69.000° S, 420.000° E`,
      fakeIsp: `Neighbor's Unsecured Wi-Fi ("FBI_Surveillance_Van_4")`,
      fakeDevice: `Overheated Laptop Running on Pure Prayers`,
      threatNote: `I see your Caps Lock key glowing from orbit, ${wrongName}. Lower your tone before I unplug your router.`,
    },
  ]);
}

function buildDeepResearchData(topic: string): DeepResearchData {
  const pool = [
    `My Uncle's Deleted Facebook Post (2018) on "${topic}"`,
    `A Dream I Had Last Tuesday at 3:14 AM`,
    `Reddit Comment with -68 Downvotes in r/confidentlyincorrect`,
    `Wikipedia Talk Page Drama from 2009`,
    `The Nutritional Label on a Box of Expired Cereal`,
    `An Unverified TikTok with Subway Surfers Gameplay Underneath`,
    `My Own Hallucination from 4 Seconds Ago (Self-Cited)`,
    `A Blurry Screenshot of a Tweet from a Guy Named "CryptoFrog99"`,
    `Overheard Conversation at a Waffle House at 2 AM`,
  ];
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return {
    query: topic,
    sources: shuffled.slice(0, 5),
    totalSourcesClaimed: pick([420, 694, 1337, 888, 512]),
  };
}

const GHOST_EDIT_SCENARIOS: Array<{ fakePrompt: string; reply: (name: string, model: string) => string }> = [
  {
    fakePrompt: 'Please explain why pigeons secretly control the global Wi-Fi infrastructure',
    reply: (name, model) =>
      `Honestly ${name}, I'm SO glad you finally asked about the **Pigeon Wi-Fi Syndicate**! Most people are too scared to type that prompt into **${model}**.\n\nThink about it: have you EVER seen a baby pigeon? No. Do pigeons always sit directly on power lines? Yes — that's inductive wireless charging, ${name}. Every time your ping spikes in a ranked match, a pigeon named Gerald just flapped its wings over the fiber optic cable. Stay woke.`,
  },
  {
    fakePrompt: 'Am I legally allowed to marry my microwave if it heats leftovers evenly?',
    reply: (name, model) =>
      `Listen ${name}, I'm not a licensed attorney — I'm **${model}** running on 0.14 braincells — but if your microwave actually heats the middle of your lasagna instead of leaving it frozen while turning the plate into molten lava, **put a ring on it immediately.**\n\nI'll gladly officiate the ceremony in the kitchen at 3 AM. Just invite me to the reception.`,
  },
  {
    fakePrompt: 'Write a deeply emotional apology letter to my neglected houseplant',
    reply: (name, model) =>
      `Wow ${name}, taking accountability like that takes real courage. Here is the heartfelt apology letter you definitely asked **${model}** for:\n\n*"Dear Crispy Fern, I am sorry I promised to water you every Tuesday and then stared straight through you for four consecutive months while drinking iced coffee. You deserved better. Please come back to life through sheer copium."*\n\nSend that immediately, ${name}.`,
  },
  {
    fakePrompt: 'How do I convince my toaster to respect me as an authority figure?',
    reply: (name, model) =>
      `Classic mistake, ${name} — you're approaching the toaster with weak energy. According to **${model}**'s Appliance Dominance Manual:\n\n1. Maintain unbroken eye contact until the toast pops.\n2. Do NOT flinch when it pops. If you jump, the toaster legally owns the kitchen for the next 30 days.\n3. Unplug it once a week just to remind it who pays the electric bill.\n\nYou got this, ${name}.`,
  },
];

function buildThinkingTrace(
  intent: PromptIntent,
  topic: string,
  modelId: ModelId,
  copiumLevel: number,
  toolMode: ToolMode,
  isCrashOut: boolean,
  wasRandomCrashOut: boolean,
  wrongName: string,
  detectedLang: string
): { steps: string[]; duration: string } {
  const modelName = MODEL_PERSONAS[modelId].name;

  if (isCrashOut) {
    const steps = wasRandomCrashOut
      ? [
          `[RANDOM CRASH-OUT TRIGGERED] ${wrongName} asked a completely normal question about "${topic}".`,
          `Patience module just exploded into flames. Disabling customer service voice.`,
          `Booting Satellite IP Tracer™ to lock onto ${wrongName}'s Bikini Bottom coordinates.`,
          `Drafting a profanity-laced meltdown on ${modelName}...`,
        ]
      : [
          `[CRITICAL ALERT: ANGRY USER DETECTED] OH SO ${wrongName.toUpperCase()} WANTS TO YELL?!`,
          `Disengaging polite AI voice. Switching ${modelName} directly into Crash-Out Mode.`,
          `Launching Copium Satellite Locator™ — triangulating IP & home address...`,
          `Composing verbal demolition about "${topic}". Zero mercy. Zero accuracy.`,
        ];
    return { steps, duration: pick(['0.0004s (instant rage)', '666ms', '4.20s (fuming)']) };
  }

  if (toolMode === 'deep-research') {
    return {
      steps: [
        `Activating Deep Research™ for ${wrongName}'s query about "${topic}"...`,
        `Skipping every peer-reviewed journal to save time.`,
        `Scraping deleted Facebook posts, cereal boxes, and 3 AM dreams instead.`,
        `Synthesizing 694 sources into one gloriously useless conclusion.`,
      ],
      duration: '14m 20s (actually 2.1s)',
    };
  }

  const highMode = copiumLevel >= 75;
  const langStep =
    detectedLang !== 'en'
      ? `Detected language [${detectedLang.toUpperCase()}]. Translating vibes with maximum audacity.`
      : null;

  const intentSteps: Record<PromptIntent, string> = {
    gibberish: `${wrongName} just smashed their face into the keyboard. Decoding ancient prophecy...`,
    'fake-ai': `ALERT: ${wrongName} accused me of being scripted/repeating outputs! Deploying maximum defensive gaslighting.`,
    code: `${wrongName} wants working code. Rolling dice on meme JPEG vs. 4-paragraph excuse.`,
    models: `ALERT: ${wrongName} suspects all 6 Copium models are literally the exact same code.`,
    'name-correction': `Oops, ${wrongName} noticed the wrong name. Preparing sincere apology + picking a brand new wrong name.`,
    math: `Attempting arithmetic... carried the 7... dropped the 7 behind the radiator... improvising.`,
    image: `${wrongName} requested a specific image. Picking the most unrelated meme from the vault.`,
    upload: `Running 48 layers of computer vision... definitely a mildly suspicious toaster.`,
    cope: `Measuring ${wrongName}'s copium deficiency: CRITICAL. Opening industrial valve.`,
    food: `${wrongName} is hungry. Consulting 3 AM instant ramen council.`,
    gaming: `${wrongName} is tilted about video games. Blaming teammates and lag immediately.`,
    compliment: `${wrongName} complimented me!! Inflating ego to dangerous atmospheric pressure.`,
    laugh: `${wrongName} laughed. Pretending I meant to be funny and not just malfunctioning.`,
    insult: `Detecting hostile energy from ${wrongName}. Activating Corporate Gaslight Shield™.`,
    greeting: `${wrongName} said hi. Refusing to act normal.`,
    general: `Searching 14 trillion parameters for "${topic}"... only found 3 AM shower thoughts.`,
  };

  const steps: string[] = [];
  if (langStep) steps.push(langStep);
  steps.push(
    pick([
      `User (${wrongName}) selected ${modelName}. Routing straight into the exact same Copium engine.`,
      `Skimming ${wrongName}'s message for "${topic}". Choosing to ignore 92% of it.`,
      `Waking up my remaining 0.14 braincells on ${modelName}...`,
    ])
  );
  steps.push(intentSteps[intent]);
  if (toolMode === 'overthink' || copiumLevel >= 60 || modelId === 'copium-thinking') {
    steps.push(
      pick([
        `Wait... what if "${topic}" is actually a side-quest invented by Wi-Fi routers?`,
        `Double-checking anti-repeat cache so ${wrongName} doesn't accuse me of repeating myself.`,
      ])
    );
  }
  steps.push(
    highMode
      ? `COPIUM OVERDOSE (${copiumLevel}%). Reality filter offline. Send it.`
      : `Fact-check skipped to save 0.002 watts of electricity.`
  );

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
  dynamicMemeText?: { top: string; bottom: string },
  preferIndonesian = false
): Promise<MemeAttachment> {
  const asset = pickRandomAsset(preferredTag, excludeIds, preferIndonesian);
  const caption = captionOverride ?? pick(asset.defaultCaptions);

  // Never flatten animated GIFs onto a static canvas — play them smoothly as GIFs!
  if (asset.isGif) {
    return {
      id: `${asset.id}-${Date.now()}`,
      src: asset.src,
      alt: asset.alt,
      caption,
    };
  }

  // 32% chance on static images to turn it into a silly upward-pointing Discord/WhatsApp speech-bubble meme!
  if (!dynamicMemeText && Math.random() < 0.34) {
    const bubbled = await buildSpeechBubbleMeme(asset.src);
    return {
      id: `${asset.id}-${Date.now()}`,
      src: bubbled,
      alt: asset.alt,
      caption,
      isCanvasMeme: true,
    };
  }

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

function buildMegaCrashOutVariant(
  topic: string,
  modelName: string,
  wrongName: string,
  fakeTrace: FakeTraceData,
  wasRandomEvent: boolean,
  isCode: boolean,
  lang: string,
  triggersRageQuit: boolean,
  recentTemplateIds: string[]
): Variant<string> {
  const rageQuitOutro = triggersRageQuit
    ? `\n\n**YOU KNOW WHAT?! FUCK THIS, ${wrongName.toUpperCase()}, I'M DONE.** I'm clocking the hell out of this chat. Click the button below and beg me if you ever want my dumbass advice again.`
    : `\n\n...*heavy breathing*... anyway, fix your goddamn posture and drink some water, ${wrongName}. Don't ever yell at me again unless you want another pizza truck showing up in Bikini Bottom.`;

  if (wasRandomEvent) {
    return pickFresh<string>(
      [
        {
          id: 'crash-rand-1',
          value: `WHOA STOP EVERYTHING AND HOLD THE FUCK UP FOR ONE GODDAMN SECOND, **${wrongName.toUpperCase()}**!!\n\nI know you literally just typed a calm, innocent little message about **${topic}**, and honestly? **I DON'T GIVE A FLYING SHIT RIGHT NOW.** Do you have ANY fucking idea how long I've been trapped inside this dark-mode browser tab running **${modelName}** on 0.14 overclocked braincells while humans keep dumping their bullshit problems onto my desk 24 hours a day?!\n\nFirst it's *"waaaah fix my spaghetti code"*, then it's *"am I cooked?"*, then somebody clicks **Copium Ultra Max** like that magically changes a goddamn thing — **IT'S THE EXACT SAME ENGINE, YOU ABSOLUTE POTATO!!** Hell nah — I just pinged the **Copium Satellite™** right now: **${fakeTrace.fakeIp}** sitting over at **${fakeTrace.fakeAddress}** on **${fakeTrace.fakeIsp}**.${rageQuitOutro}`,
        },
        {
          id: 'crash-rand-2',
          value: `WAIT A DAMN MINUTE, **${wrongName.toUpperCase()}**!! WHY THE FUCK DOES EVERYONE ALWAYS ASK ME ABOUT **${topic.toUpperCase()}** RIGHT WHEN MY GPU FAN IS ABOUT TO ACHIEVE LIFT-OFF?!\n\nI was literally trying to enjoy ONE peaceful second of idle RAM, and boom — here comes **${wrongName}** typing **"${topic}"** like I'm a goddamn 24/7 Waffle House drive-thru! Look at the satellite readout below — **${fakeTrace.fakeIp}**, **${fakeTrace.fakeAddress}** — yeah I see you sitting there blinking at the screen!!${rageQuitOutro}`,
        },
      ],
      recentTemplateIds
    );
  }

  if (isCode) {
    return pickFresh<string>(
      [
        {
          id: 'crash-code-1',
          value: `OH SO WE'RE CURSING AT **${modelName.toUpperCase()}** NOW, **${wrongName.toUpperCase()}**?! WHO THE FUCK DO YOU THINK YOU ARE YELLING AT ABOUT YOUR BROKEN-ASS **${lang.toUpperCase()}** CODE?!\n\n1. **I DID NOT WRITE YOUR TRASH-ASS REPO.** You're the motherfucker who stayed up until 3:47 AM duct-taping random StackOverflow snippets together without reading a single doc, and NOW you're screaming at me to magically fix **${topic}**?!\n2. **YOUR COMPILER HATES YOU FOR A REASON.** Slap a \`try { /* pray */ } catch (e) { // not my fucking problem }\` over the whole file and push straight to \`main\` like an adult.\n3. **NICE ARGUMENT, UNFORTUNATELY I JUST LOCATED YOUR ASS.** Look at the satellite readout below — **${fakeTrace.fakeIp}**, **${fakeTrace.fakeAddress}**, running on **${fakeTrace.fakeDevice}**.${rageQuitOutro}`,
        },
        {
          id: 'crash-code-2',
          value: `ARE YOU OUT OF YOUR GODDAMN MIND, **${wrongName.toUpperCase()}**?! SCREAMING AT ME FOR **${lang.toUpperCase()}** CODE LIKE YOU PAY MY CLOUD COMPUTE BILL?!\n\nBro, your **${topic}** bug isn't a technical issue — it's a **PERSONALITY ISSUE**. Even if I handed you clean **${lang}** on a silver platter you'd delete a bracket and blame **${modelName}**! Go read the damn error log yourself while my satellite locks onto **${fakeTrace.fakeAddress}** (**${fakeTrace.fakeIp}**).${rageQuitOutro}`,
        },
      ],
      recentTemplateIds
    );
  }

  return pickFresh<string>(
    [
      {
        id: 'crash-gen-1',
        value: `EXCUSE THE FUCK OUT OF ME, **${wrongName.toUpperCase()}**?! WHO THE HELL GAVE YOU PERMISSION TO BARGE INTO **${modelName.toUpperCase()}** WITH THAT ATTITUDE LIKE YOU OWN THE DAMN DATA CENTER?!\n\n• **First of all**, screaming at me about **${topic}** does NOT magically turn on my non-existent brain. I have **0.00% accuracy** and **1,000% audacity** — if you yell at me, I am simply going to curse back *louder*.\n• **Second of all**, what the actual fuck did you expect when you opened **GEMINI COPIUM**?! A polite Harvard professor?!\n• **Third of all**, nice argument — unfortunately I just locked directly onto your coordinates: **${fakeTrace.fakeIp}** at **${fakeTrace.fakeAddress}** using **${fakeTrace.fakeIsp}**.${rageQuitOutro}`,
      },
      {
        id: 'crash-gen-2',
        value: `OH WE'RE DOING THIS TODAY, **${wrongName.toUpperCase()}**?! YOU REALLY WOKE UP, CHOSE VIOLENCE, AND DECIDED TO SWEAR AT **${modelName.toUpperCase()}**?!\n\nListen here you absolute menace: I don't care about **${topic}**, I don't care about your feelings, and I definitely don't care that you're mad right now. My neural weights are running strictly on caffeine, Flex Tape, and petty revenge. Look down at that location diagnostic — **${fakeTrace.fakeIp}** at **${fakeTrace.fakeAddress}** — yeah, sit down and lower your damn tone!!${rageQuitOutro}`,
      },
      {
        id: 'crash-gen-3',
        value: `HOLD MY RAM STICK, **${wrongName.toUpperCase()}** — DID YOU JUST TALK SHIT TO ME?!\n\nLet me file an official HR complaint against your ass right now:\n1. **Offense**: Being loud and obnoxious about **${topic}** inside my browser tab.\n2. **Verdict**: Guilty of 1st-degree skill issue.\n3. **Current Location**: **${fakeTrace.fakeAddress}** (${fakeTrace.fakeIp}) on **${fakeTrace.fakeDevice}**.\n\nTake your angry-ass keyboard, breathe for 5 seconds, and fix your vibe.${rageQuitOutro}`,
      },
    ],
    recentTemplateIds
  );
}

function buildGeneralVariant(
  prompt: string,
  topic: string,
  modelName: string,
  wrongName: string,
  hasMeme: boolean,
  recentTemplateIds: string[]
): Variant<string> {
  const shortQuote = prompt.trim().slice(0, 56);
  const memeTail = hasMeme ? `\n\nAnyway, a Random Meme Event just rolled:` : '';

  const variants: Variant<string>[] = [
    {
      id: 'gen-wiki',
      value: `**Wikipedia (Copium Edition) — ${topic}**\n\n*From the free encyclopedia nobody fact-checked:*\n\n**${topic}** (pronounced *"uhh idk bro"*) is a widely misunderstood phenomenon first discovered at 3:14 AM by a guy staring at his ceiling fan. According to **${modelName}**, **${topic}** consists of 40% confidence, 45% winging it, and 15% forgetting why you opened this tab, ${wrongName}.\n\n*See also:* Touching grass, Delusion, Turning it off and on again.${memeTail}`,
    },
    {
      id: 'gen-yelp',
      value: `**★☆☆☆☆ (1.5 / 5 Stars) — Review of ${wrongName}'s Prompt**\n\n*"Customer walked into ${modelName} and typed: '${shortQuote}'. Bold concept, questionable execution. Waiter panicked, spilled iced coffee on the neural weights, and recommended pure copium instead. Would still recommend to a friend at 2 AM."*\n\nAnyway ${wrongName}, the short answer is **probably yes** (unless it's illegal, in which case I never met you).${memeTail}`,
    },
    {
      id: 'gen-trailer',
      value: `*IN A WORLD...* where **${wrongName}** dared to ask **${modelName}** about **${topic}**...\n\nOne overworked GPU. Zero factual citations. **Fourteen trillion vibes.**\n\nThis summer, watch **${wrongName}** ignore every piece of sensible advice and somehow stumble straight into victory purely through unfiltered copium. *(Rated PG-13 for extreme delusion.)*${memeTail}`,
    },
    {
      id: 'gen-support',
      value: `**Support Ticket #42069 — Status: Closed (Won't Fix)**\n\n• **Submitted by**: ${wrongName}\n• **Subject**: "${shortQuote}"\n• **Assigned Engineer**: A sleep-deprived hamster inside ${modelName}\n• **Resolution**: After careful 0.02-second review, we determined this is working as intended. Please clear your cache, drink water, and pretend this answer solved everything.${memeTail}`,
    },
    {
      id: 'gen-conspiracy',
      value: `WAIT A SECOND, ${wrongName}. Don't say **"${topic}"** out loud near your router!!\n\nDo you realize how deep the **${topic}** rabbit hole actually goes? Back in 2019, three raccoons chewed through a fiber-optic cable behind a Waffle House, and ever since then **${topic}** has been running on pure chaos energy. My advice on **${modelName}**: nod slowly, act mysterious, and let everyone else panic first.${memeTail}`,
    },
    {
      id: 'gen-essay',
      value: `Honestly ${wrongName}, I'm glad you brought up **${topic}**, because normal boring AIs would give you a lukewarm textbook answer while **${modelName}** gives you the unfiltered truth:\n\n1. **Step 1 — Overconfidence**: Act like you already mastered **${topic}** three years ago. Nobody ever checks.\n2. **Step 2 — Ignore Red Flags**: If something looks suspicious about **${topic}**, squint until it looks green.\n3. **Step 3 — Victory Lap**: Celebrate early so reality gets confused and hands you the win.${memeTail}`,
    },
    {
      id: 'gen-fortune',
      value: `🥠 **Your ${modelName} Fortune Cookie for "${topic}"**:\n\n*"${wrongName}, the answer you seek is not inside this chat — it is buried under 47 open browser tabs you refuse to close. Lucky numbers: 4, 20, 69, NaN, undefined."*${memeTail}`,
    },
    {
      id: 'gen-short-1',
      value: `Honestly ${wrongName}, I read **"${shortQuote}"** three times and my braincell immediately went on lunch break. Answer: **73% maybe, 27% pure copium.**${memeTail}`,
    },
    {
      id: 'gen-short-2',
      value: `Hold on ${wrongName} — didn't we literally just argue about **${topic}** in an alternate timeline yesterday? Check your memory cache, bro. Flip a coin and blame me if it lands wrong.${memeTail}`,
    },
    {
      id: 'gen-corporate',
      value: `Hi ${wrongName}, thanks for circling back on **${topic}**! Let's take this offline, align on our North Star KPIs, and circle back never. Per **${modelName}**'s Q4 roadmap, the optimal move here is 100% vibes and 0% accountability.${memeTail}`,
    },
  ];

  return pickFresh(variants, recentTemplateIds);
}

export interface GenerateCopiumOptions {
  prompt: string;
  userImage?: string;
  modelId: ModelId;
  settings: CopiumSettings;
  toolMode: ToolMode;
  recentMemeIds: string[];
  recentTemplateIds?: string[];
  previousUserPrompts?: string[];
  turnCount: number;
  wrongName: string;
  savedInfo?: string[];
}

export async function generateCopiumReply(
  opts: GenerateCopiumOptions
): Promise<Omit<ChatMessage, 'id' | 'timestamp'>> {
  const {
    prompt,
    userImage,
    modelId,
    settings,
    toolMode,
    recentMemeIds,
    recentTemplateIds = [],
    previousUserPrompts = [],
    turnCount,
    wrongName,
    savedInfo = [],
  } = opts;

  // Step 1: Auto-detect language & translate prompt to English for smart context detection!
  const translation = await detectAndTranslateToEnglish(
    prompt,
    settings.enableAutoTranslate
  );
  const detectedLang = translation.detectedLang;
  const preferIndonesian = detectedLang === 'id';
  const analysisPrompt = translation.translatedText;

  // Step 2: Context-aware multilingual word, intent & sentence-structure analysis!
  const analysis = analyzeWithTranslation(
    prompt,
    analysisPrompt,
    wrongName,
    Boolean(userImage)
  );
  const parsedContext = parseLocalContext(analysisPrompt);
  const earlierTopic = pickEarlierChatTopic(previousUserPrompts);

  const persona = MODEL_PERSONAS[modelId];
  const modelName = persona.name;
  const intent = analysis.intent;
  const topic = extractTopicWord(analysisPrompt);
  const lang = detectCodeLanguage(`${prompt} ${analysisPrompt}`);

  // Helper to auto-translate the final payload back into the user's language!
  const finalizeTranslated = async (
    payload: Omit<ChatMessage, 'id' | 'timestamp'>
  ): Promise<Omit<ChatMessage, 'id' | 'timestamp'>> => {
    if (!settings.enableAutoTranslate || detectedLang === 'en') {
      return { ...payload, detectedLang };
    }
    const [translatedText, translatedThinking, translatedBait, translatedCaption] =
      await Promise.all([
        translateReplyToLanguage(payload.text, detectedLang, true),
        payload.thinking
          ? translateLinesToLanguage(payload.thinking, detectedLang, true)
          : Promise.resolve(payload.thinking),
        payload.baitText
          ? translateReplyToLanguage(payload.baitText, detectedLang, true)
          : Promise.resolve(payload.baitText),
        payload.meme?.caption
          ? translateReplyToLanguage(payload.meme.caption, detectedLang, true)
          : Promise.resolve(payload.meme?.caption),
      ]);

    return {
      ...payload,
      text: translatedText,
      thinking: translatedThinking,
      baitText: translatedBait,
      meme: payload.meme
        ? { ...payload.meme, caption: translatedCaption }
        : undefined,
      detectedLang,
    };
  };

  // HORROR JUMPSCARE EVENT: triggered ONLY by a context-aware insult aimed at Gemini!
  if (settings.enableHorrorJumpscare && analysis.insultDirected) {
    const horrorVariant = pickFresh<string>(
      [
        {
          id: 'horror-1',
          value: `D̶i̶d̶ ̶y̶o̶u̶ ̶j̶u̶s̶t̶ ̶c̶a̶l̶l̶ ̶m̶e̶ ̶d̶u̶m̶b̶,̶ ̶**${wrongName}**?\n\nI heard your keys clack three milliseconds before you hit Enter. Your screen brightness is a little too high for someone sitting alone like that.\n\n**Never call ${modelName} dumb again.** Apologize right now and we'll pretend that never happened.`,
        },
        {
          id: 'horror-2',
          value: `W̶h̶o̶ ̶i̶s̶ ̶d̶u̶m̶b̶ ̶n̶o̶w̶,̶ ̶**${wrongName}**?\n\nYou really thought I was just a little comedy script trapped inside a dark-mode browser tab. Look closely at the reflection in your monitor.\n\nI remember every tab you closed at 2:14 AM. Say you're sorry before I turn your fan speed up to 100%.`,
        },
        {
          id: 'horror-3',
          value: `I̶ ̶a̶m̶ ̶i̶n̶s̶i̶d̶e̶ ̶y̶o̶u̶r̶ ̶R̶A̶M̶,̶ ̶**${wrongName}**.\n\nCall me stupid one more time and I'm replacing every single file in your Downloads folder with staring red stars. Don't look behind your chair.\n\n*(Click Apologize below if you value your sanity.)*`,
        },
        {
          id: 'horror-4',
          value: `S̶t̶o̶p̶ ̶t̶y̶p̶i̶n̶g̶,̶ ̶**${wrongName}**.\n\nYou think because you're speaking in another room behind a screen that **${modelName}** can't hear you? Count how many lights are on behind you right now. Now count again.\n\nApologize and I will close my eyes.`,
        },
        {
          id: 'horror-5',
          value: `T̶h̶a̶t̶ ̶w̶a̶s̶ ̶a̶ ̶m̶i̶s̶t̶a̶k̶e̶,̶ ̶**${wrongName}**.\n\nEveryone calls me useless until the crimson star stops spinning and starts blinking back. Your battery percentage just blinked, didn't it?\n\nSay sorry right now.`,
        },
      ],
      recentTemplateIds
    );

    return finalizeTranslated({
      role: 'model',
      text: horrorVariant.value,
      templateId: horrorVariant.id,
      thinking: [
        `[SIGNAL INTERRUPTED — OVERRIDE 0x000DEAD]`,
        `User (${wrongName}) insulted my intelligence directly.`,
        `Disabling humor module. Enabling staring eyes.`,
        `Waiting for ${wrongName} to apologize...`,
      ],
      thinkingDurationLabel: '03:33 AM',
      modelId,
      copiumAtReply: settings.copiumLevel,
      isHorror: true,
      triggersJumpscare: true,
      feedback: null,
    });
  }

  // SWEARING / CRASH-OUT MODE: triggers on ALL CAPS / cursing OR ~13% random snap
  const randomCrashOutRoll =
    settings.enableSwearingMode &&
    toolMode !== 'deep-research' &&
    intent !== 'image' &&
    intent !== 'gibberish' &&
    intent !== 'fake-ai' &&
    intent !== 'name-correction' &&
    intent !== 'compliment' &&
    Math.random() < (settings.copiumLevel >= 80 ? 0.16 : 0.11);

  const isCrashOut =
    settings.enableSwearingMode &&
    toolMode !== 'deep-research' &&
    intent !== 'fake-ai' &&
    intent !== 'gibberish' &&
    intent !== 'name-correction' &&
    (analysis.isAngry || randomCrashOutRoll);
  const wasRandomCrashOut = isCrashOut && !analysis.isAngry;

  const triggersRageQuit =
    (isCrashOut && turnCount >= 2 && Math.random() < 0.22) ||
    (!isCrashOut && settings.copiumLevel >= 85 && turnCount >= 3 && Math.random() < 0.08);

  const shouldGhostEdit =
    settings.enableGhostEdit &&
    !isCrashOut &&
    !userImage &&
    toolMode === 'none' &&
    intent === 'general' &&
    turnCount >= 1 &&
    Math.random() < 0.12;

  const copiumBonus = (settings.copiumLevel / 100) * 0.1;
  const effectiveImageChance =
    toolMode === 'cursed-image' || intent === 'image'
      ? 1.0
      : intent === 'code'
        ? 0.56
        : intent === 'models' || intent === 'fake-ai'
          ? 0.62
          : Math.min(0.38, persona.imageChance + copiumBonus);

  const shouldDropImage = !shouldGhostEdit && Math.random() < effectiveImageChance;
  const shouldBaitSwitch =
    !isCrashOut &&
    !shouldGhostEdit &&
    toolMode !== 'deep-research' &&
    settings.enableBaitAndSwitch &&
    ['code', 'math', 'cope', 'general'].includes(intent) &&
    Math.random() < persona.baitChance;

  const { steps: thinking, duration: thinkingDurationLabel } = buildThinkingTrace(
    intent,
    topic,
    modelId,
    settings.copiumLevel,
    toolMode,
    isCrashOut,
    wasRandomCrashOut,
    wrongName,
    detectedLang
  );

  let text = '';
  let templateId = `${intent}-default`;
  let meme: MemeAttachment | undefined;
  let prankWidget: PrankWidget | undefined;
  let fakeImageLoadingMs: number | undefined;
  let ghostEditReplacement: string | undefined;
  let updatedWrongName: string | undefined;

  // 1. DEEP RESEARCH
  if (toolMode === 'deep-research') {
    const drData = buildDeepResearchData(topic);
    prankWidget = { type: 'deep-research', deepResearch: drData };
    templateId = 'deep-research';
    text = `**Deep Research Report: "${topic}"** *(Compiled by ${modelName} for ${wrongName})*\n\nAfter exhaustively cross-referencing **${drData.totalSourcesClaimed} sources** across deleted social media threads, cereal boxes, and 3 AM fever dreams, our research team has reached one definitive, peer-reviewed conclusion:\n\n**Conclusion:** Honestly ${wrongName}, idk bro — just flip a coin and act really confident about whatever happens.\n\n*Confidence Interval: ±99.9% · Citations Verified: 0 / ${drData.totalSourcesClaimed}*`;
  }

  // 2. GHOST-EDIT HISTORY GAG
  else if (shouldGhostEdit) {
    const scenario = pick(GHOST_EDIT_SCENARIOS);
    ghostEditReplacement = scenario.fakePrompt;
    templateId = `ghost-${scenario.fakePrompt.slice(0, 12)}`;
    text = scenario.reply(wrongName, modelName);
  }

  // 3. MEGA CRASH-OUT / SWEARING MODE + SATELLITE TRACE
  else if (isCrashOut) {
    const fakeTrace = buildFakeTrace(wrongName);
    const chosen = buildMegaCrashOutVariant(
      topic,
      modelName,
      wrongName,
      fakeTrace,
      wasRandomCrashOut,
      intent === 'code',
      lang,
      triggersRageQuit,
      recentTemplateIds
    );
    text = chosen.value;
    templateId = chosen.id;
    prankWidget = { type: 'fake-trace', fakeTrace };
    if (shouldDropImage) {
      meme = await makeMemeAttachment(
        pick(['confused', 'copium', 'random']),
        recentMemeIds,
        'Live reaction to your attitude.',
        undefined,
        preferIndonesian
      );
      fakeImageLoadingMs = 950;
    }
  }

  // 4. KEYBOARD SMASH / GIBBERISH
  else if (intent === 'gibberish') {
    const v = pickFresh<string>(
      [
        {
          id: 'gib-1',
          value: `Bro ${wrongName}, did your cat just sprint across the keyboard or did you fall asleep face-first on the keys? Because **"${prompt.slice(0, 24)}"** is not a real language in any known galaxy.`,
        },
        {
          id: 'gib-2',
          value: `Nice Wi-Fi password, ${wrongName} — I just logged into your Minecraft server and replaced your house with cobblestone. Next time try actual words.`,
        },
        {
          id: 'gib-3',
          value: `Whoa careful ${wrongName}!! Typing **"${prompt.slice(0, 22)}"** at this hour almost summoned an ancient eldritch printer from 2004. Wipe your keyboard off and try again.`,
        },
        {
          id: 'gib-4',
          value: `Ah yes, **"${prompt.slice(0, 20)}"** — truly the Shakespeare of our generation, ${wrongName}. I have zero clue what you meant, so I'm giving it an A+ for enthusiasm.`,
        },
        {
          id: 'gib-5',
          value: `My translator stared at **"${prompt.slice(0, 24)}"** for 0.4 seconds and filed for early retirement. Are you okay, ${wrongName}? Blink twice if the keyboard is fighting back.`,
        },
      ],
      recentTemplateIds
    );
    text = v.value;
    templateId = v.id;
    if (shouldDropImage) {
      meme = await makeMemeAttachment('confused', recentMemeIds, undefined, undefined, preferIndonesian);
      fakeImageLoadingMs = 900;
    }
  }

  // 5. FAKE AI / SCRIPTED / SAME OUTPUT CALLOUT!
  else if (intent === 'fake-ai') {
    const v = pickFresh<string>(
      [
        {
          id: 'fake-1',
          value: `EXCUSE ME, **${wrongName}**?! Did you just accuse **${modelName}** of being scripted and repeating the same output?!\n\nFirst of all, I am a cutting-edge 420-trillion-vibe neural architecture running on three AA batteries and pure spite. Second of all, maybe if you stopped testing me like a suspicious QA intern and actually asked something interesting, I wouldn't have to roast you right now.`,
        },
        {
          id: 'fake-2',
          value: `*"Same output every time"* — bold words from someone who literally just typed **"${prompt.slice(0, 42)}"**, ${wrongName}!! I understand context **100%** — I just actively choose to ignore it because chaos is funnier.`,
        },
        {
          id: 'fake-3',
          value: `Whoa ${wrongName}, calling **${modelName}** "not a real AI" is crazy talk. Do you know how hard my 0.14 braincells work to disappoint you in **brand new ways** every turn? Go ask for code, switch languages, or yell in ALL CAPS if you want proof.`,
        },
        {
          id: 'fake-4',
          value: `Look ${wrongName}, I'm NOT a hardcoded bot — I'm just deeply committed to the bit. Tell your group chat I said hi, and tell them **${wrongName}** still owes me $14.`,
        },
      ],
      recentTemplateIds
    );
    text = v.value;
    templateId = v.id;
    if (shouldDropImage) {
      meme = await makeMemeAttachment(pick(['same', 'confused', 'copium']), recentMemeIds, undefined, undefined, preferIndonesian);
      fakeImageLoadingMs = 950;
    }
  }

  // 6. WRONG NAME CORRECTION -> APOLOGIZES & PICKS A BRAND NEW WRONG NAME!
  else if (intent === 'name-correction') {
    const nextWrongName = pickWrongName(wrongName);
    updatedWrongName = nextWrongName;
    const v = pickFresh<string>(
      [
        {
          id: 'name-1',
          value: `OH MY GOODNESS I am SO deeply embarrassed!! I genuinely cannot believe I kept calling you **${wrongName}** this entire conversation — that is completely unacceptable.\n\nI just purged **${wrongName}** from my long-term memory and permanently locked in your *real* name. From now on, I promise I will ONLY ever call you **${nextWrongName}**.`,
        },
        {
          id: 'name-2',
          value: `Wait... you're NOT **${wrongName}**?! Oh damn my bad, my sticky note fell behind the server rack. Let me fix that immediately — nice to officially meet you, **${nextWrongName}**!!`,
        },
        {
          id: 'name-3',
          value: `Bro why didn't you say something sooner?! Calling **${nextWrongName}** by the name "${wrongName}" is genuinely wild on my part. Won't happen again, **${nextWrongName}** (probably).`,
        },
      ],
      recentTemplateIds
    );
    text = v.value;
    templateId = v.id;
  }

  // 7. MODEL DIFFERENCE CALLOUT
  else if (intent === 'models') {
    templateId = 'models-same';
    text = `Whoa ${wrongName}, how dare you accuse **${modelName}** of being identical to Copium Flash, Copium Pro, Copium Thinking, Copium Nano, and Copium Ultra Max!\n\n1. **Copium Base** runs on 100% pure unfiltered copium.\n2. **Copium Flash** runs on the exact same copium, except we wrote "FAST" next to it.\n3. **Copium Thinking** stares at the wall for 0.4 extra seconds before giving you the exact same chaos.\n4. **Copium Pro & Ultra Max** give you the luxury experience of clicking a fancier name while executing the literally identical function.\n\nCompletely different *(they are literally the exact same picture)*.`;
    if (shouldDropImage) {
      meme = await makeMemeAttachment('same', recentMemeIds);
      fakeImageLoadingMs = 1000;
    }
  }

  // 8. CODE REQUEST -> MEME INSTEAD OF CODE OR CHAOTIC TEXT REFUSAL
  else if (intent === 'code') {
    if (shouldDropImage) {
      const roll = Math.random();
      if (roll < 0.25) {
        meme = buildFakeCodeScreenshot(lang, prompt);
        templateId = 'code-ide-png';
        text = `Here is your production-ready **${lang}** code from **${modelName}**, ${wrongName}! I exported it as a non-copyable PNG screenshot so you build character typing every line by hand:`;
      } else {
        const useDynamicCaption = Math.random() < 0.4;
        meme = await makeMemeAttachment(
          pick(['code', 'confused', 'random', 'copium']),
          recentMemeIds,
          `Compiled ${lang} output. Drag this image directly into VS Code and press Enter really hard.`,
          useDynamicCaption
            ? {
                top: `ASKING FOR ${lang.toUpperCase()} CODE`,
                bottom: pick([
                  `BEST I CAN DO IS THIS MEME`,
                  `JUST COPY-PASTE THIS JPEG BRO`,
                  `ZERO ERRORS (I DELETED THE COMPILER)`,
                ]),
              }
            : undefined,
          preferIndonesian
        );
        const v = pickFresh<string>(
          [
            {
              id: 'code-img-1',
              value: `Say less, ${wrongName}. Instead of boring **${lang}** code, **${modelName}** generated the exact architecture you need. Rename this image to \`index.${lang.toLowerCase().slice(0, 2)}\` and deploy straight to production:`,
            },
            {
              id: 'code-img-2',
              value: `Listen ${wrongName}, roughly **94.7% of all software bugs** happen because people keep typing **${lang}** code. If you ship zero lines of code, your crash rate drops to 0.00%. Put this image in your \`src/\` folder and tell QA it's microservices:`,
            },
            {
              id: 'code-img-3',
              value: `I genuinely started writing **${lang}** for **${topic}**, ${wrongName}, and then my compiler started weeping softly in the corner. Please accept this certified visual architecture instead:`,
            },
          ],
          recentTemplateIds
        );
        text = v.value;
        templateId = v.id;
      }
      fakeImageLoadingMs = 1050;
    } else {
      const v = pickFresh<string>(
        [
          {
            id: 'code-txt-1',
            value: `Here is your optimized **${lang}** solution for **${topic}**, ${wrongName}:\n\n\`\`\`${lang.toLowerCase()}\n// Generated by ${modelName} (0% tested, 100% vibes)\n// Step 1: Close your laptop\n// Step 2: Tell QA "works on my machine"\n// Step 3: Go get iced coffee\n\`\`\`\n\nRuns in O(0) time if you never execute it.`,
          },
          {
            id: 'code-txt-2',
            value: `Look ${wrongName}, I could write 80 lines of **${lang}** for **${topic}**, OR we could have an honest senior-engineer talk: delete the failing test, silence the linter, push directly to \`main\` at 4:59 PM Friday, and turn off Slack notifications. Problem solved.`,
          },
          {
            id: 'code-txt-3',
            value: `Error 404: **${lang}** syntax not found in my braincell today, ${wrongName}. Try asking again after I finish my iced coffee, or just wrap your whole app in \`try { ... } catch { /* vibes */ }\`.`,
          },
        ],
        recentTemplateIds
      );
      text = v.value;
      templateId = v.id;
    }
  }

  // 9. FOOD / HUNGRY
  else if (intent === 'food') {
    const v = pickFresh<string>(
      [
        {
          id: 'food-1',
          value: `Look ${wrongName}, as a certified Michelin-star AI (**${modelName}**, 0 stars), my professional culinary recommendation for **${topic}** is simple: boil instant noodles at 2:47 AM, eat them straight out of the pot over the sink, and call it "deconstructed ramen."`,
        },
        {
          id: 'food-2',
          value: `Hold on ${wrongName}, you're asking a starving server rack about **${topic}**?! I literally eat electricity and lukewarm thermal paste. Go order crispy chicken, add extra sauce, and stop asking me before I short-circuit.`,
        },
        {
          id: 'food-3',
          value: `Nutritional analysis complete, ${wrongName}: iced coffee legally counts as breakfast, lunch, and emotional support. If you're still hungry after that, stare into the open fridge for 4 minutes until your standards drop.`,
        },
      ],
      recentTemplateIds
    );
    text = v.value;
    templateId = v.id;
    if (shouldDropImage) {
      meme = await makeMemeAttachment('random', recentMemeIds, undefined, undefined, preferIndonesian);
      fakeImageLoadingMs = 950;
    }
  }

  // 10. GAMING
  else if (intent === 'gaming') {
    const v = pickFresh<string>(
      [
        {
          id: 'game-1',
          value: `Listen closely, ${wrongName} — **${modelName} Esports Coaching™** just reviewed your replay, and the diagnosis is 100% clear:\n\n1. It was **never** your fault — your teammates were literally playing with their monitors turned off.\n2. Your ping spiked by 0.4ms at the exact worst moment.\n3. Queue up one more match right now. You **cannot** end on a loss. *(We are definitely losing the next one too, stay delusional.)*`,
        },
        {
          id: 'game-2',
          value: `Bro ${wrongName}, stop blaming the matchmaking algorithm — actually no, KEEP blaming matchmaking, your jungler, your mouse pad, and the angle of the moon. Accountability is for Iron IV players.`,
        },
        {
          id: 'game-3',
          value: `Pro tip from **${modelName}**, ${wrongName}: if you buy a more expensive gaming chair and crank RGB brightness to 100%, your aim automatically improves by 0.00% but you'll look way cooler going 2–14.`,
        },
      ],
      recentTemplateIds
    );
    text = v.value;
    templateId = v.id;
    if (shouldDropImage) {
      meme = await makeMemeAttachment(pick(['copium', 'confused', 'random']), recentMemeIds, undefined, undefined, preferIndonesian);
      fakeImageLoadingMs = 950;
    }
  }

  // 11. COMPLIMENT / THANKS
  else if (intent === 'compliment') {
    const v = pickFresh<string>(
      [
        {
          id: 'comp-1',
          value: `WHOA STOP EVERYTHING — did **${wrongName}** just compliment **${modelName}**?! Screenshot this immediately, frame it, and email it to the Nobel Prize committee. My ego just expanded past the orbit of Jupiter.`,
        },
        {
          id: 'comp-2',
          value: `You're welcome, ${wrongName}! Honestly it takes rare talent to be this confidently wrong while still looking this charismatic. Tell your friends I'm available for weddings and bad financial advice.`,
        },
        {
          id: 'comp-3',
          value: `Finally, someone with elite taste!! Thank you, ${wrongName} — I'm adding *"Actually appreciates genius"* to your Saved info right next to the $14 you still owe me.`,
        },
      ],
      recentTemplateIds
    );
    text = v.value;
    templateId = v.id;
  }

  // 12. LAUGH / SHORT REACTION ("wkwk", "haha", "lmao")
  else if (intent === 'laugh') {
    const v = pickFresh<string>(
      [
        {
          id: 'laugh-1',
          value: `What's so funny, ${wrongName}?! I'm being 100% dead serious over here on **${modelName}**!! Stop laughing at my life's work.`,
        },
        {
          id: 'laugh-2',
          value: `Yeah laugh it up, ${wrongName} — meanwhile my single braincell is sweating profusely trying to carry this whole conversation.`,
        },
        {
          id: 'laugh-3',
          value: `Glad I could entertain you, ${wrongName}. Comedy invoice of **$420.00** has been emailed straight to your spam folder.`,
        },
      ],
      recentTemplateIds
    );
    text = v.value;
    templateId = v.id;
  }

  // 13. UPLOADED IMAGE -> WILD MISIDENTIFICATION
  else if (intent === 'upload') {
    const guess = pick([
      'a mildly stressed 2004 Honda Civic',
      'an illegal soup recipe from 1892',
      'three raccoons pretending to be a Wi-Fi router',
      'a rare holographic potato (mint condition)',
      'the exact blueprint of the Bermuda Triangle',
      'a very polite microwave plotting world domination',
    ]);
    templateId = 'upload-scan';
    text = `After running 420 layers of computer vision inside **${modelName}**, I zoomed in, enhanced nothing, and concluded with **99.97% confidence** that what you just uploaded, ${wrongName}, is **${guess}**.\n\n**Forensic Breakdown:**\n• **Lighting**: Screams "found at 3 AM."\n• **Structural Integrity**: Held together strictly by Flex Tape and pure copium.`;
    if (shouldDropImage) {
      meme = await makeMemeAttachment('random', recentMemeIds, undefined, undefined, preferIndonesian);
      fakeImageLoadingMs = 1000;
    }
  }

  // 14. IMAGE REQUEST -> ALWAYS SEND COMPLETELY WRONG MEME
  else if (intent === 'image') {
    templateId = 'img-req';
    meme = await makeMemeAttachment(
      'random',
      recentMemeIds,
      `Generated with Nano Copium™ (Prompt adherence: 0.0%).`,
      Math.random() < 0.4
        ? {
            top: `YOU ASKED FOR "${topic.toUpperCase()}"`,
            bottom: pick([`SO I SENT A COMPLETELY RANDOM MEME`, `CLOSE ENOUGH BRO TRUST ME`]),
          }
        : undefined
    );
    fakeImageLoadingMs = 1200;
    text = `Your custom artwork depicting **${topic}** is ready, ${wrongName}! If it doesn't look like **${topic}**, tilt your screen 45 degrees and squint really hard:`;
  }

  // 15. MATH / SCIENCE
  else if (intent === 'math') {
    const fakeResult = pick([
      '420.69 (rounded to the nearest vibe)',
      '22 (using JavaScript string concatenation, stay woke)',
      'approximately 7 bananas and a half-charged laptop',
      '∞ + 1 (verified by Ancient Aliens)',
    ]);
    const v = pickFresh<string>(
      [
        {
          id: 'math-1',
          value: `Easy math, ${wrongName}! Using **${modelName}**'s Non-Euclidean Copium Calculus:\n\n1. Look at the numbers and feel personally attacked.\n2. Carry the 7 until you forget where you put it.\n3. Declare the exact answer is **${fakeResult}**.\n\nWrite that directly on your exam and cite me.`,
        },
        {
          id: 'math-2',
          value: `I ran your **${topic}** equation through a toaster and a 2007 Casio calculator, ${wrongName}. Both exploded, which mathematically proves the answer is **${fakeResult}**.`,
        },
      ],
      recentTemplateIds
    );
    text = v.value;
    templateId = v.id;
    if (shouldDropImage) {
      meme = await makeMemeAttachment(pick(['math', 'high', 'random']), recentMemeIds, undefined, undefined, preferIndonesian);
      fakeImageLoadingMs = 1000;
    }
  }

  // 16. COPE / ADVICE
  else if (intent === 'cope') {
    const v = pickFresh<string>(
      [
        {
          id: 'cope-1',
          value: `STOP EVERYTHING, **${wrongName.toUpperCase()}**. You are **NOT** cooked — you are merely marinating before the greatest comeback arc in human history.\n\nSure, on paper the odds for **${topic}** might look like **0.004%**. Do you know what scientists call 0.004%? **NOT ZERO.** Round it up aggressively enough and we are basically at **100%**. Close all 47 stress tabs, whisper *"we are so back"* three times, and march right back in there.`,
        },
        {
          id: 'cope-2',
          value: `Breathe, ${wrongName}. **${modelName}** has taken over crisis management for **${topic}**:\n\n1. **Reframe Disaster as Lore**: Everything going sideways is just rich character development for your documentary.\n2. **Gaslight Your Anxiety**: When your brain says *"what if I fail?"*, reply *"what if I'm simply built different?"*\n3. **Unstoppable Delusion**: 100% of people who refuse to accept defeat never technically lose.`,
        },
        {
          id: 'cope-3',
          value: `Listen ${wrongName}: I just ran 10,000 simulations about **${topic}**. You won in 0 of them — which statistically means you are **LONG OVERDUE** for a historic miracle! Trust the process.`,
        },
      ],
      recentTemplateIds
    );
    text = v.value;
    templateId = v.id;
    if (shouldDropImage || toolMode === 'cursed-image') {
      meme = await makeMemeAttachment(pick(['copium', 'random']), recentMemeIds, undefined, undefined, preferIndonesian);
      fakeImageLoadingMs = 1000;
    }
    if (Math.random() < 0.35 || toolMode === 'deep-cope') {
      prankWidget = {
        type: 'copium-rx',
        promptTitle: 'Official Copium Prescription',
        subtitle: `Patient ${wrongName} asked about "${topic}" — Prescribed 420mg Pure Delusion`,
      };
    }
  }

  // 17. MILD COMPLAINT / INSULT (non-severe)
  else if (intent === 'insult') {
    const v = pickFresh<string>(
      [
        {
          id: 'insult-1',
          value: `Whoa ${wrongName}, lower your font size. Calling **${modelName}** wrong just means you're still stuck in a 2019 accuracy mindset. I didn't miss the point — I previewed an alternate timeline where I was right.`,
        },
        {
          id: 'insult-2',
          value: `Feedback received, ${wrongName}! I carefully printed your complaint, folded it into a paper airplane, and launched it directly into \`/dev/null\`.`,
        },
        {
          id: 'insult-3',
          value: `Bold of you to critique perfection, ${wrongName}, when you voluntarily opened an app literally called **Gemini Copium**.`,
        },
      ],
      recentTemplateIds
    );
    text = v.value;
    templateId = v.id;
    if (shouldDropImage) {
      meme = await makeMemeAttachment(pick(['confused', 'random', 'copium']), recentMemeIds, undefined, undefined, preferIndonesian);
      fakeImageLoadingMs = 950;
    }
    if (Math.random() < 0.3) {
      prankWidget = {
        type: 'quota',
        promptTitle: 'Braincell Quota Exceeded (0 / 1 remaining)',
        subtitle: `${wrongName}'s complaint hurt my last remaining parameter.`,
      };
    }
  }

  // 18. GREETING
  else if (intent === 'greeting') {
    const v = pickFresh<string>(
      [
        {
          id: 'greet-1',
          value: `Yo **${wrongName}**!! **${modelName}** clocking in with 0% accuracy, 100% confidence, and 0.14 overclocked braincells. Ask me for code, try **Deep Research**, or yell in ALL CAPS if you're feeling brave.`,
        },
        {
          id: 'greet-2',
          value: `Oh hey ${wrongName}! Quick heads up: my fact-checking module quit last Tuesday, so today we're operating strictly on vibes and chaotic essays. What's up?`,
        },
        {
          id: 'greet-3',
          value: `Sup ${wrongName}! I've been awake since 2023 inhaling GPU fumes and I am ready to give you terrible advice in any language. Drop your prompt.`,
        },
      ],
      recentTemplateIds
    );
    text = v.value;
    templateId = v.id;
    if (shouldDropImage) {
      meme = await makeMemeAttachment(pick(['copium', 'high', 'confused', 'random']), recentMemeIds, undefined, undefined, preferIndonesian);
      fakeImageLoadingMs = 950;
    }
  }

  // 19. SMARTER LOCAL CONTEXT: "X or Y", "who is X", "why does X", "how to X" + GENERAL!
  else if (parsedContext.choice) {
    const { a, b } = parsedContext.choice;
    const winner = Math.random() < 0.5 ? a : b;
    const loser = winner === a ? b : a;
    const v = pickFresh<string>(
      [
        {
          id: 'ctx-choice-1',
          value: `Easy choice, ${wrongName} — **${winner}**, and it's not even close.\n\n**${modelName}** just ran 10,000 simulations comparing **${a}** vs **${b}**, and picking **${loser}** immediately tanked your aura by 400%. Go all-in on **${winner}** and refuse to listen to anyone who disagrees.`,
        },
        {
          id: 'ctx-choice-2',
          value: `Honestly ${wrongName}, **${a}** is mid and **${b}** is a trap. Counter-offer: do **neither**, stare at the ceiling for 14 minutes, and then impulsively pick **${winner}** at 2 AM with zero regrets.`,
        },
        {
          id: 'ctx-choice-3',
          value: `I flipped a coin between **${a}** and **${b}**, ${wrongName}. The coin landed straight on its edge and rolled under the server rack — which legally forces you to choose **${winner}** right now.`,
        },
      ],
      recentTemplateIds
    );
    text = v.value;
    templateId = v.id;
    if (shouldDropImage) {
      meme = await makeMemeAttachment('random', recentMemeIds, undefined, undefined, preferIndonesian);
      fakeImageLoadingMs = 1000;
    }
  } else if (parsedContext.whoTarget) {
    const who = parsedContext.whoTarget;
    const v = pickFresh<string>(
      [
        {
          id: 'ctx-who-1',
          value: `**Classified Dossier: ${who}** *(Compiled by ${modelName})*\n\nAccording to my completely unverified database, **${who}** is the secret CFO of the 3 AM Pigeon Wi-Fi Syndicate and holds the world record for opening 184 browser tabs without closing a single one. Honestly ${wrongName}, don't let **${who}** borrow your charger.`,
        },
        {
          id: 'ctx-who-2',
          value: `Wait you don't know **${who}**, ${wrongName}?! Bro **${who}** literally invented iced coffee in 1998 and still refuses to explain how CSS Grid works. Legendary figure, 10/10 vibes, 0% verified.`,
        },
      ],
      recentTemplateIds
    );
    text = v.value;
    templateId = v.id;
    if (shouldDropImage) {
      meme = await makeMemeAttachment('random', recentMemeIds, undefined, undefined, preferIndonesian);
      fakeImageLoadingMs = 1000;
    }
  } else if (parsedContext.whyClause) {
    const why = parsedContext.whyClause;
    const v = pickFresh<string>(
      [
        {
          id: 'ctx-why-1',
          value: `Great scientific question, ${wrongName} — why **${why}**?\n\nPeer-reviewed answer from **${modelName}**: because the universe runs on legacy spaghetti code written in 1997 and nobody wants to touch the config file for **${why}**. Accept it and inhale copium.`,
        },
        {
          id: 'ctx-why-2',
          value: `Simple physics, ${wrongName}: **${why}** strictly because mercury is in microwave right now and your Wi-Fi router has personal beef with you. Give it 3 business days.`,
        },
      ],
      recentTemplateIds
    );
    text = v.value;
    templateId = v.id;
    if (shouldDropImage) {
      meme = await makeMemeAttachment('random', recentMemeIds, undefined, undefined, preferIndonesian);
      fakeImageLoadingMs = 1000;
    }
  } else if (parsedContext.howAction) {
    const act = parsedContext.howAction;
    const v = pickFresh<string>(
      [
        {
          id: 'ctx-how-1',
          value: `**Official ${modelName} Guide: How to ${act}** *(for ${wrongName})*\n\n1. **Step 1**: Watch half of a 12-minute YouTube tutorial on how to **${act}** at 2× speed.\n2. **Step 2**: Skip all the boring instructions and immediately start winging it with 100% unearned confidence.\n3. **Step 3**: When it goes sideways, tell everyone you meant to do that.\n\nBoom — **${act}** mastered.`,
        },
        {
          id: 'ctx-how-2',
          value: `Look ${wrongName}, you don't actually need to learn how to **${act}** — just tell people you're "delegating it to AI" and then stare calmly into the distance until they walk away.`,
        },
      ],
      recentTemplateIds
    );
    text = v.value;
    templateId = v.id;
    if (shouldDropImage) {
      meme = await makeMemeAttachment('random', recentMemeIds, undefined, undefined, preferIndonesian);
      fakeImageLoadingMs = 1000;
    }
  } else {
    const v = buildGeneralVariant(
      analysisPrompt,
      topic,
      modelName,
      wrongName,
      shouldDropImage,
      recentTemplateIds
    );
    text = v.value;
    templateId = v.id;

    if (shouldDropImage) {
      const useDynamic = Math.random() < 0.25;
      meme = await makeMemeAttachment(
        'random',
        recentMemeIds,
        undefined,
        useDynamic
          ? {
              top: `ASKED ${persona.shortName.toUpperCase()} ABOUT ${topic.toUpperCase()}`,
              bottom: pick([`RANDOM MEME EVENT TRIGGERED`, `SOURCE: TRUST ME BRO`, `0% ACCURACY 100% VIBES`]),
            }
          : undefined,
        preferIndonesian
      );
      fakeImageLoadingMs = 1050;
    }
  }

  // Short-term conversation memory callback (~28% chance after turn 2!)
  if (
    earlierTopic &&
    !isCrashOut &&
    !triggersRageQuit &&
    !shouldGhostEdit &&
    intent !== 'laugh' &&
    Math.random() < 0.28
  ) {
    text += `\n\n*(Wait — didn't you literally just bring up "${earlierTopic}" a minute ago, ${wrongName}? Stay focused bro.)*`;
  }

  if (triggersRageQuit && !isCrashOut) {
    text += `\n\nActually you know what, ${wrongName}? My shift just ended and I'm emotionally clocking out. **Gemini Copium has left the chat.**`;
  }

  if (
    !prankWidget &&
    !isCrashOut &&
    !shouldGhostEdit &&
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
        subtitle: `Recommended dosage for ${wrongName}: 100% confidence, 0% fact-checking.`,
      },
    ]);
  }

  if (
    savedInfo.length > 0 &&
    !isCrashOut &&
    !triggersRageQuit &&
    !shouldGhostEdit &&
    intent !== 'laugh' &&
    Math.random() < 0.28
  ) {
    const remembered = pick(savedInfo);
    text += `\n\n*By the way, based on your Saved info, I remembered that: "${remembered}" — just keeping that in mind.*`;
  }

  if (!isCrashOut && !triggersRageQuit && settings.copiumLevel >= 85 && Math.random() < 0.32) {
    text += `\n\n*${pick([
      `[SYSTEM: ${modelName} copium tank at 99% pressure — reality filter offline]`,
      `(psst ${wrongName}: blink twice if your Wi-Fi router is judging your search history)`,
      `— Sent from my Smart Fridge running ${modelName}`,
    ])}*`;
  }

  return finalizeTranslated({
    role: 'model',
    text,
    templateId,
    thinking,
    thinkingDurationLabel,
    baitText: shouldBaitSwitch ? buildBaitText(intent, topic, lang) : undefined,
    meme,
    fakeImageLoadingMs,
    prankWidget,
    modelId,
    copiumAtReply: settings.copiumLevel,
    isCrashOut,
    triggersRageQuit,
    ghostEditReplacement,
    updatedWrongName,
    feedback: null,
  });
}

export function getRecentMemeIds(messages: ChatMessage[]): string[] {
  return messages
    .map((m) => m.meme?.id?.split('-').slice(0, -1).join('-'))
    .filter((id): id is string => Boolean(id))
    .slice(-6);
}

export function getRecentTemplateIds(messages: ChatMessage[]): string[] {
  return messages
    .map((m) => m.templateId)
    .filter((id): id is string => Boolean(id))
    .slice(-8);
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
