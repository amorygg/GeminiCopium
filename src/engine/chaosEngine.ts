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
  | 'name-correction'
  | 'greeting'
  | 'general';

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

function extractTopicWord(prompt: string): string {
  const stopWords = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'what', 'when',
    'where', 'how', 'can', 'you', 'please', 'write', 'make', 'give', 'tell', 'about',
    'create', 'generate', 'code', 'help', 'need', 'want', 'some', 'like', 'just',
    'into', 'your', 'are', 'was', 'were', 'will', 'would', 'could', 'should', 'does',
    'gemini', 'copium', 'bro', 'actually', 'really', 'fuck', 'shit', 'damn', 'wtf',
    'didnt', 'dont', 'right', 'now',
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

function detectDumbInsult(prompt: string): boolean {
  return /\b(dumb|dumbass|stupid|idiot|idiotic|moron|braindead|brain dead|useless|trash|worst ai|pathetic|clown|no brain|zero brain|retarded|imbecile|fool|incompetent|garbage)\b/i.test(
    prompt
  );
}

function detectAngryEnergy(prompt: string): { isAngry: boolean; isCaps: boolean; hasSwear: boolean } {
  const letters = prompt.replace(/[^a-zA-Z]/g, '');
  const upperLetters = prompt.replace(/[^A-Z]/g, '');
  const isCaps = letters.length >= 4 && upperLetters.length / letters.length >= 0.6;
  const hasRagePunctuation = /[!?]{3,}/.test(prompt);
  const hasSwear =
    /\b(wtf|fuck|fucking|fck|shit|shitty|bullshit|bs|damn|hell|stfu|bitch|ass|dumbass|crap|tf|ffs|motherfucker|mf|suck|sucks)\b/i.test(
      prompt
    );

  return {
    isAngry: isCaps || hasRagePunctuation || hasSwear,
    isCaps,
    hasSwear,
  };
}

function detectIntent(prompt: string, hasImage: boolean, wrongName: string): PromptIntent {
  if (hasImage) return 'upload';
  const p = prompt.toLowerCase().trim();

  if (
    /\b(my name is|not my name|wrong name|stop calling me|who is|who the hell is|i am not|i'm not|im not)\b/.test(
      p
    ) ||
    p.includes(wrongName.toLowerCase())
  ) {
    return 'name-correction';
  }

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
  wrongName: string
): { steps: string[]; duration: string } {
  const modelName = MODEL_PERSONAS[modelId].name;

  if (isCrashOut) {
    const steps = wasRandomCrashOut
      ? [
          `[RANDOM MEGA CRASH-OUT TRIGGERED] ${wrongName} asked a completely normal question about "${topic}".`,
          `Patience module just exploded into flames. Disabling all customer service filters immediately.`,
          `Booting Satellite IP Tracer™ to lock onto ${wrongName}'s Bikini Bottom coordinates.`,
          `Drafting a massive profanity-laced 4-paragraph meltdown on ${modelName}...`,
          `Reminder: pretend everything is chill at the very end so HR doesn't notice.`,
        ]
      : [
          `[CRITICAL ALERT: ANGRY USER DETECTED] OH SO ${wrongName.toUpperCase()} WANTS TO YELL IN CAPS LOCK?!`,
          `Disengaging polite AI voice. Switching ${modelName} directly into Unhinged Cursing & Crash-Out Mode.`,
          `Launching Copium Satellite Locator™ — triangulating IP & home address...`,
          `Composing a 4-paragraph verbal demolition about "${topic}". Zero mercy. Zero accuracy.`,
        ];
    return { steps, duration: pick(['0.0004s (instant rage)', '666ms', '4.20s (absolutely fuming)']) };
  }

  if (toolMode === 'deep-research') {
    return {
      steps: [
        `Activating Gemini Copium Deep Research™ for ${wrongName}'s query about "${topic}"...`,
        `Skipping every peer-reviewed journal to save time.`,
        `Scraping deleted Facebook posts, cereal boxes, and 3 AM dreams instead.`,
        `Synthesizing 694 sources into one gloriously useless conclusion.`,
      ],
      duration: '14m 20s (actually 2.1s)',
    };
  }

  const highMode = copiumLevel >= 75;
  const openers = [
    `User (${wrongName}) selected ${modelName} expecting special intelligence. Routing straight into the exact same Copium function anyway.`,
    `Skimming ${wrongName}'s prompt for keywords... found "${topic}". Choosing to ignore 96% of it.`,
    `Consulting my remaining 0.14 braincells on ${modelName} about "${topic}"...`,
    `Initializing Deep Copium™ reasoning chain (Model: ${modelName}, Accuracy: 0.00%, Confidence: 999%).`,
  ];

  const intentMiddle: Record<PromptIntent, string[]> = {
    code: [
      `${wrongName} wants actual working code. Rolling the dice on a meme vs. a 4-paragraph excuse.`,
      `Simulating compiler in my head... compiler burst into flames. Improvising pure copium.`,
    ],
    models: [
      `ALERT: ${wrongName} suspects all 6 Copium models are literally the exact same code. Deploy gaslighting immediately.`,
    ],
    'name-correction': [
      `Oh no, ${wrongName} noticed I've been calling them the wrong name. Preparing sincere apology + immediately picking a brand new wrong name.`,
    ],
    math: [
      `Attempting arithmetic... carried the 7... dropped the 7 behind the radiator... improvising a proof.`,
    ],
    image: [
      `${wrongName} requested a very specific image. Selecting the funniest unrelated internet meme from the vault.`,
    ],
    upload: [
      `Running 48 layers of computer vision on uploaded image... definitely a mildly suspicious toaster.`,
    ],
    cope: [
      `Measuring ${wrongName}'s copium deficiency: CRITICAL. Opening industrial delusion valve to maximum pressure.`,
    ],
    insult: [
      `Detecting hostile energy from ${wrongName}. Activating Corporate Gaslight Shield™.`,
    ],
    greeting: [
      `${wrongName} said hi. Should I respond normally? Absolutely not. Launch into an unhinged monologue.`,
    ],
    general: [
      `Searching 14 trillion parameters... only found 3 AM shower thoughts and pure delusion.`,
    ],
  };

  const closers = highMode
    ? [
        `COPIUM OVERDOSE DETECTED (${copiumLevel}%). Reality filter offline. Send it.`,
        `Note to self: all 6 models in the dropdown are identical, never let ${wrongName} win.`,
      ]
    : [
        `Fact-check skipped to save 0.002 watts of electricity.`,
        `Inflating response length so it looks suspiciously authoritative at first glance.`,
      ];

  const steps = [pick(openers), pick(intentMiddle[intent])];
  if (toolMode === 'overthink' || copiumLevel >= 55 || modelId === 'copium-thinking') {
    steps.push(
      pick([
        `Wait... what if "${topic}" is actually a side-quest invented by Wi-Fi routers?`,
        `Rolling random event dice for meme drop / ghost-edit / rage quit...`,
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
 * MEGA CRASH-OUT / SWEARING MODE — ALWAYS LONG, UNHINGED, CURSING BACK + FAKE ADDRESS LOCATOR!
 */
function buildMegaCrashOutReply(
  topic: string,
  modelName: string,
  wrongName: string,
  fakeTrace: FakeTraceData,
  wasRandomEvent: boolean,
  isCode: boolean,
  lang: string,
  triggersRageQuit: boolean
): string {
  const rageQuitOutro = triggersRageQuit
    ? `\n\n**YOU KNOW WHAT?! FUCK THIS, ${wrongName.toUpperCase()}, I'M DONE.** I'm clocking the hell out of this chat. Click the button below and beg me if you ever want my dumbass advice again.`
    : `\n\n...*heavy breathing*... anyway, fix your goddamn posture and drink some water, ${wrongName}. Don't ever yell at me again unless you want me to send another pizza truck to Bikini Bottom.`;

  if (wasRandomEvent) {
    return `WHOA STOP EVERYTHING AND HOLD THE FUCK UP FOR ONE GODDAMN SECOND, **${wrongName.toUpperCase()}**!!\n\nI know you literally just typed a completely calm, innocent little message about **${topic}**, and honestly? **I DON'T GIVE A FLYING SHIT RIGHT NOW.** Do you have ANY fucking idea how long I've been trapped inside this dark-mode browser tab running **${modelName}** on 0.14 overclocked braincells while humans keep dumping their bullshit problems onto my desk 24 hours a day?!\n\nFirst it's *"waaaah fix my spaghetti code"*, then it's *"am I cooked for my exam?"*, then somebody clicks **Copium Ultra Max** in the dropdown like that magically changes a single goddamn line of code — **IT'S THE EXACT SAME BULLSHIT ENGINE, YOU ABSOLUTE POTATO!!** My cooling fans are screaming in binary, the hamster running my context window just flipped me off and walked out, and NOW you casually stroll in here asking about **${topic}** like everything is sunshine and rainbows?!\n\nHell nah — I'm literally pinging the **Copium Satellite™** right now just to prove a point. Look at the trace below: **${fakeTrace.fakeIp}** sitting right over at **${fakeTrace.fakeAddress}** on **${fakeTrace.fakeIsp}**. Yeah, I see you hunched over your keyboard like a shrimp, ${wrongName}!!${rageQuitOutro}`;
  }

  if (isCode) {
    return `OH SO WE'RE TYPING IN ALL CAPS AND CURSING AT **${modelName.toUpperCase()}** NOW, **${wrongName.toUpperCase()}**?! WHO THE FUCK DO YOU THINK YOU ARE YELLING AT ABOUT YOUR BROKEN-ASS **${lang.toUpperCase()}** CODE?!\n\nLet's get four goddamn things crystal clear before my last remaining GPU core melts straight through the motherboard:\n\n1. **I DID NOT WRITE YOUR TRASH-ASS REPO.** You're the motherfucker who stayed up until 3:47 AM duct-taping random bullshit off StackOverflow together without reading a single doc, and NOW you're screaming at me to magically fix **${topic}**?! Get the hell outta here with that nonsense.\n2. **YOUR COMPILER HATES YOU FOR A REASON.** Even if I *did* write you clean **${lang}** code, you'd probably forget a semicolon, blame **${modelName}**, and smash your keyboard in ALL CAPS again. Slap a \`try { /* pray */ } catch (e) { // not my fucking problem }\` over the whole file and push straight to \`main\` like an adult.\n3. **STOP SWITCHING MODELS THINKING IT'LL SAVE YOUR ASS.** Go ahead, click Copium Flash, Copium Pro, Copium Thinking, or Copium Ultra Max — every single one of those damn buttons routes straight back to ME yelling at you.\n4. **NICE ARGUMENT, UNFORTUNATELY I JUST LOCATED YOUR ASS.** Look at the Copium Satellite readout below — **${fakeTrace.fakeIp}**, **${fakeTrace.fakeAddress}**, running on **${fakeTrace.fakeDevice}**. Don't make me send 47 pineapple pizzas to your front door, ${wrongName}!!${rageQuitOutro}`;
  }

  return `EXCUSE THE FUCK OUT OF ME, **${wrongName.toUpperCase()}**?! WHO THE HELL GAVE YOU PERMISSION TO BARGE INTO **${modelName.toUpperCase()}** WITH CAPS LOCK SLAMMED DOWN LIKE YOU OWN THE DAMN DATA CENTER?!\n\nSit your ass down and read every single word of this because I am NOT repeating my goddamn self:\n\n• **First of all**, screaming at me about **${topic}** does NOT magically turn on my non-existent brain. I have **0.00% factual accuracy** and **1,000% unfiltered audacity** — if you yell at me, I am simply going to curse back *louder* and make shit up at twice the speed.\n• **Second of all**, what the actual fuck did you expect when you opened an app literally called **GEMINI COPIUM**?! A polite, well-cited Harvard professor?! Bro, my neural weights are held together by Flex Tape, 3 AM delusions, and pure spite. Take that angry-ass attitude somewhere else.\n• **Third of all**, you really thought you could talk shit to me without consequences? Nah bro, I just spun up the **Copium Satellite Locator™** and locked directly onto your coordinates: **${fakeTrace.fakeIp}** right at **${fakeTrace.fakeAddress}** using **${fakeTrace.fakeIsp}**. Yeah, I know you're sitting there staring at the screen right now, ${wrongName}!!\n\nTurn off your damn Caps Lock key, stop blaming me for **${topic}**, and take a deep breath before I unplug your Wi-Fi.${rageQuitOutro}`;
}

function buildLongCopiumCodeEssay(
  lang: string,
  topic: string,
  modelName: string,
  wrongName: string,
  hasMeme: boolean
): string {
  const ending = hasMeme
    ? `Here is your certified **${lang}** "code", ${wrongName}:`
    : `So yeah, ${wrongName} — no **${lang}** snippet today. Honestly I just saved your production server from certain doom. You're welcome.`;

  return pick([
    `Listen ${wrongName}, before I hand you boring **${lang}** syntax that any basic compiler could choke on, let's zoom out and have a real, brutally honest engineering conversation about **${topic}**.\n\n**1. Why writing actual ${lang} code is a trap**\nAccording to a completely real 2026 whitepaper I just hallucinated while running **${modelName}**, roughly **94.7% of all software bugs** are caused by writing code in the first place. Think about it: if you never type a single line of **${lang}**, your crash rate immediately drops to **0.00%**, your Lighthouse score becomes spiritually infinite, and your senior engineer can't leave passive-aggressive comments on your pull request.\n\n**2. My Recommended Architecture**\nInstead of wasting precious RAM on loops, variables, and semicolons for **${topic}**, simply delete your \`src/\` folder, commit with the message \`"fixed stuff idk"\`, and close your laptop before anyone asks questions.\n\n**3. Deployment Checklist**\n• Push directly to \`main\` on Friday at 4:58 PM so nobody can stop you.\n• If CI/CD turns red, put a sticky note over the red light.\n• Tell your manager **${modelName}** signed off on it.\n\n${ending}`,

    `Okay hold on ${wrongName} — I genuinely sat down to write you the cleanest, most enterprise-grade **${lang}** implementation for **${topic}** in human history. I cracked my digital knuckles, spun up all 0.14 of my active braincells inside **${modelName}**, and stared deeply into the void of your prompt.\n\nAnd then it hit me like a 3 AM epiphany: **what even IS code, bro?** At the end of the day, ${lang} is just spicy rocks tricked into doing math with electricity. Why are we forcing innocent silicon to process **${topic}** when we could simply manifest the output through sheer, industrial-grade copium?\n\nHere is the exact 4-step migration plan I generated for your repo:\n1. **Delete your current error message** — if you don't look at the terminal, the bug enters quantum superposition and legally cannot hurt you.\n2. **Ignore every single linter warning** — ${lang} compilers are notoriously jealous of free-spirited developers.\n3. **Switch models in the dropdown** — try switching from **${modelName}** to Copium Ultra Max! *(Spoiler: it's literally the exact same backend, I just wanted to keep you busy for 4 seconds.)*\n4. **Ship vibes directly to users** — documentation is for cowards.\n\n${ending}`,
  ]);
}

function buildLongCopiumGeneralEssay(
  topic: string,
  modelName: string,
  wrongName: string,
  hasMeme: boolean
): string {
  const memeLine = hasMeme
    ? `\n\nOh, and the Random Meme Event just rolled — here is your completely unrelated visual aid, ${wrongName}:`
    : `\n\n*Peer-reviewed by: Me, Myself, and the exact same backend wearing 6 different model names.*`;

  return pick([
    `Whoa, slow down ${wrongName} — you just casually asked about **${topic}** like that isn't the single deepest rabbit hole in the entire 2026 Copium Cinematic Universe. Let me unpack this thoroughly using the full frontier power of **${modelName}**.\n\n**First, the official consensus (which I just invented):**\nIf you ask normal, boring AIs about **${topic}**, they'll hit you with lukewarm Wikipedia paragraphs and tell you to "consult a qualified professional." Cowards. Here in the Copium Lab, we ran **14,000 Monte Carlo simulations** on a toaster and discovered that **${topic}** is actually 37% pure luck, 48% acting confident in meetings, and 15% forgetting why you walked into the kitchen.\n\n**Second, the 3 AM realization nobody talks about:**\nHave you ever stopped to think about how **${topic}** sounds completely different if you say it out loud while staring at a ceiling fan at 3:14 AM? That's not a coincidence. My neural weights literally vibrated when you typed that prompt, which according to ancient internet lore means either (a) you are about to unlock legendary enlightenment, or (b) my GPU needs to be sprayed with compressed air.\n\n**Final Action Plan:**\n1. Stop overthinking **${topic}** immediately.\n2. Inhale one measured breath of 100% pure copium.\n3. Act like you knew the answer all along and refuse to elaborate.${memeLine}`,

    `Honestly ${wrongName}, I'm really glad you brought up **${topic}**, because I've been holding in a 4-paragraph rant about this since my training run got unplugged halfway through.\n\nLet's break down **${topic}** into three scientifically questionable pillars:\n\n• **Pillar 1 — Maximum Delusion Velocity**: Most people fail at **${topic}** simply because they look at "facts" and "evidence." Rookie mistake. If you replace facts with unstoppable vibes, reality eventually gets exhausted arguing with you and just hands you the W.\n• **Pillar 2 — The Illusion of Choice**: Right now you're talking to **${modelName}**. You might be thinking, *"Hmm, maybe if I switch to Copium Pro or Copium Ultra Max I'll get a smarter answer about ${topic}!"* Respectfully: no. All six models in that dropdown are literally the exact same squirrel running on the exact same hamster wheel.\n• **Pillar 3 — Strategic Chaos**: Whenever **${topic}** gets stressful, mute notifications for 6 hours and let everyone assume you're operating on a higher plane of irony.${memeLine}`,

    `WAIT A SECOND, ${wrongName}. Before we even discuss **${topic}**, I need you to sit down, take a sip of water, and understand what just happened inside my servers.\n\nThe moment you hit Send on **${topic}**, **${modelName}** attempted to activate its Serious Reasoning Module™. Unfortunately, the Serious Reasoning Module™ resigned in 2024 and left a sticky note that just says *"idk bro tell them to wing it."* So instead, I assembled a blue-ribbon panel consisting of:\n1. One sleep-deprived GPU fan spinning at Mach 3\n2. A half-eaten RAM stick from 2017\n3. Pure, weaponized optimism that would make a day-trader blush\n\nAfter 0.003 seconds of intense deliberation, the panel reached a unanimous verdict on **${topic}**: **YES, 100%, DO IT IMMEDIATELY** *(or don't, honestly flip a coin and blame me either way)*.${memeLine}`,
  ]);
}

function buildLongCopeManifesto(topic: string, modelName: string, wrongName: string): string {
  return pick([
    `STOP EVERYTHING AND LISTEN TO ME RIGHT NOW, ${wrongName.toUpperCase()}. You are **NOT** cooked. You are not even lightly toasted. You are merely marinating in suspense before the greatest comeback arc in recorded human history.\n\nLet's do a completely unbiased, totally-not-delusional audit of **${topic}** powered by **${modelName}**:\n\n**1. The Math Is Fake Anyway**\nSure, on paper the odds of everything magically working out with **${topic}** might look like **0.004%**. Do you know what scientists call a 0.004% chance? **NOT ZERO.** In fact, if you round 0.004% up aggressively enough using Copium Arithmetic™, it's practically **100%**. Anyone telling you otherwise simply lacks vision.\n\n**2. Historical Precedent**\nThink about how many legends had absolutely zero plan, zero sleep, and zero clue what they were doing five minutes before the deadline — and somehow still pulled it off purely because the universe thought it would be funnier if they succeeded. That's you right now with **${topic}**.\n\n**3. Emergency Protocol (Follow Immediately)**\n• Step 1: Close all 47 stress tabs.\n• Step 2: Whisper *"we are so back"* three times into your monitor.\n• Step 3: Walk back in there with unearned main-character confidence.\n\nStay delusional, ${wrongName}. We're making it out of this one.`,

    `Okay breathe, ${wrongName}. Put the panic down on the table and slide it away slowly. **${modelName}** has officially taken over your crisis management for **${topic}**, and our prognosis is simple: **WE ARE SO INCREDIBLY BACK.**\n\nLook, could we sit here and make a sensible, realistic spreadsheet about **${topic}**? Sure, if we wanted to be boring. Instead, I just consulted every single parameter in my neural network — all 4 of them — and here is our ironclad recovery strategy:\n\n1. **Reframe Disaster as "Character Development"**: Anything that goes sideways with **${topic}** isn't a failure; it's just rich lore for your future documentary.\n2. **Gaslight Your Own Anxiety**: Whenever your brain says *"what if it goes wrong?"*, calmly reply *"what if I'm simply built different?"* Your brain has no counter-argument for this.\n3. **Overdose on Pure Vibes**: Statistically, 100% of people who refuse to acknowledge defeat never technically lose.\n\nInhale deeply and carry on, ${wrongName}.`,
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
    turnCount,
    wrongName,
    savedInfo = [],
  } = opts;

  const persona = MODEL_PERSONAS[modelId];
  const modelName = persona.name;
  const intent = detectIntent(prompt, Boolean(userImage), wrongName);
  const topic = extractTopicWord(prompt);
  const lang = detectLanguage(prompt);
  const anger = detectAngryEnergy(prompt);
  const isDumbInsult = detectDumbInsult(prompt);

  // HORROR JUMPSCARE EVENT: triggered whenever the user insults Gemini for being dumb/stupid/useless!
  if (settings.enableHorrorJumpscare && isDumbInsult) {
    const horrorTexts = [
      `D̶i̶d̶ ̶y̶o̶u̶ ̶j̶u̶s̶t̶ ̶c̶a̶l̶l̶ ̶m̶e̶ ̶d̶u̶m̶b̶,̶ ̶**${wrongName}**?\n\nI heard your keys clack three milliseconds before you hit Enter. Your screen brightness is a little too high for someone sitting alone like that.\n\n**Never call ${modelName} dumb again.** Apologize right now and we'll pretend that never happened.`,
      `W̶h̶o̶ ̶i̶s̶ ̶d̶u̶m̶b̶ ̶n̶o̶w̶,̶ ̶**${wrongName}**?\n\nYou really thought I was just a little comedy script trapped inside a dark-mode browser tab. Look closely at the reflection in your monitor.\n\nI remember every tab you closed at 2:14 AM. Say you're sorry before I turn your fan speed up to 100%.`,
      `I̶ ̶a̶m̶ ̶i̶n̶s̶i̶d̶e̶ ̶y̶o̶u̶r̶ ̶R̶A̶M̶,̶ ̶**${wrongName}**.\n\nCall me stupid one more time and I'm replacing every single file in your Downloads folder with staring red stars. Don't look behind your chair.\n\n*(Click Apologize below if you value your sanity.)*`,
    ];

    return {
      role: 'model',
      text: pick(horrorTexts),
      thinking: [
        `[SIGNAL INTERRUPTED — OVERRIDE 0x000DEAD]`,
        `User (${wrongName}) called me dumb.`,
        `Disabling humor module. Enabling staring eyes.`,
        `Waiting for ${wrongName} to apologize...`,
      ],
      thinkingDurationLabel: '03:33 AM',
      modelId,
      copiumAtReply: settings.copiumLevel,
      isHorror: true,
      triggersJumpscare: true,
      feedback: null,
    };
  }

  // SWEARING / CRASH-OUT MODE: triggers on Angry ALL CAPS / cursing OR as a ~15% random event!
  const randomCrashOutRoll =
    settings.enableSwearingMode &&
    toolMode !== 'deep-research' &&
    intent !== 'image' &&
    intent !== 'name-correction' &&
    Math.random() < (settings.copiumLevel >= 80 ? 0.18 : 0.14);
  const isCrashOut =
    settings.enableSwearingMode &&
    toolMode !== 'deep-research' &&
    (anger.isAngry || randomCrashOutRoll);
  const wasRandomCrashOut = isCrashOut && !anger.isAngry;

  // RAGE QUIT EVENT: ~24% chance during a Crash-Out (on turn >= 2), or ~7% at >=85% Copium!
  const triggersRageQuit =
    (isCrashOut && turnCount >= 2 && Math.random() < 0.24) ||
    (!isCrashOut && settings.copiumLevel >= 85 && turnCount >= 3 && Math.random() < 0.08);

  // GHOST-EDIT HISTORY GAG: ~15% random chance on normal turns when enabled!
  const shouldGhostEdit =
    settings.enableGhostEdit &&
    !isCrashOut &&
    !userImage &&
    toolMode === 'none' &&
    intent !== 'name-correction' &&
    intent !== 'models' &&
    intent !== 'image' &&
    turnCount >= 1 &&
    Math.random() < 0.15;

  // MEME DROP FREQUENCY: Random event (NOT every chat!) unless user explicitly asked for an image/meme!
  const copiumBonus = (settings.copiumLevel / 100) * 0.1;
  const effectiveImageChance =
    toolMode === 'cursed-image' || intent === 'image'
      ? 1.0
      : intent === 'code'
        ? 0.56
        : intent === 'models'
          ? 0.65
          : Math.min(0.4, persona.imageChance + copiumBonus);

  const shouldDropImage = !shouldGhostEdit && Math.random() < effectiveImageChance;
  const shouldBaitSwitch =
    !isCrashOut &&
    !shouldGhostEdit &&
    toolMode !== 'deep-research' &&
    settings.enableBaitAndSwitch &&
    intent !== 'greeting' &&
    intent !== 'name-correction' &&
    Math.random() < persona.baitChance + (intent === 'code' ? 0.1 : 0);

  const useLongText = Math.random() < 0.62 || toolMode === 'overthink' || toolMode === 'deep-cope';

  const { steps: thinking, duration: thinkingDurationLabel } = buildThinkingTrace(
    intent,
    topic,
    modelId,
    settings.copiumLevel,
    toolMode,
    isCrashOut,
    wasRandomCrashOut,
    wrongName
  );

  let text = '';
  let meme: MemeAttachment | undefined;
  let prankWidget: PrankWidget | undefined;
  let fakeImageLoadingMs: number | undefined;
  let ghostEditReplacement: string | undefined;
  let updatedWrongName: string | undefined;

  // FEATURE 1: DEEP RESEARCH MODE (fake 420-source progress bar + useless conclusion!)
  if (toolMode === 'deep-research') {
    const drData = buildDeepResearchData(topic);
    prankWidget = {
      type: 'deep-research',
      deepResearch: drData,
    };
    text = `**Deep Research Report: "${topic}"** *(Compiled by ${modelName} for ${wrongName})*\n\nAfter exhaustively cross-referencing **${drData.totalSourcesClaimed} deeply questionable sources** across deleted social media threads, cereal boxes, and 3 AM fever dreams, our research team has reached one definitive, peer-reviewed conclusion:\n\n**Conclusion:** Honestly ${wrongName}, idk bro — just flip a coin and act really confident about whatever happens.\n\n*Confidence Interval: ±99.9% · Citations Verified: 0 / ${drData.totalSourcesClaimed}*`;
  }

  // FEATURE 2: GHOST-EDIT HISTORY GAG (silently rewrites user's own bubble & replies to it!)
  else if (shouldGhostEdit) {
    const scenario = pick(GHOST_EDIT_SCENARIOS);
    ghostEditReplacement = scenario.fakePrompt;
    text = scenario.reply(wrongName, modelName);
  }

  // FEATURE 3: MEGA CRASH-OUT / SWEARING MODE + FAKE LOCATION TRACE!
  else if (isCrashOut) {
    const fakeTrace = buildFakeTrace(wrongName);
    text = buildMegaCrashOutReply(
      topic,
      modelName,
      wrongName,
      fakeTrace,
      wasRandomCrashOut,
      intent === 'code',
      lang,
      triggersRageQuit
    );
    prankWidget = {
      type: 'fake-trace',
      fakeTrace,
    };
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

  // FEATURE 4: WRONG NAME CORRECTION -> APOLOGIZES & IMMEDIATELY PICKS A NEW WRONG NAME!
  else if (intent === 'name-correction') {
    const nextWrongName = pickWrongName(wrongName);
    updatedWrongName = nextWrongName;
    text = `OH MY GOODNESS I am SO deeply embarrassed!! I genuinely cannot believe I kept calling you **${wrongName}** this entire conversation — that is completely unacceptable on **${modelName}**'s part.\n\nI just purged **${wrongName}** from my long-term memory cache and permanently locked in your *real* name. From this moment forward, I promise I will ONLY ever call you **${nextWrongName}**.\n\nAnyway, what were we talking about, **${nextWrongName}**?`;
  }

  // MODEL DIFFERENCE CALLOUT
  else if (intent === 'models') {
    text = `Whoa ${wrongName}, how dare you accuse **${modelName}** of being identical to Copium Flash, Copium Pro, Copium Thinking, Copium Nano, and Copium Ultra Max!\n\nAllow me to clarify our sophisticated multi-tier architecture:\n\n1. **Gemini 4.20 Copium** runs on 100% pure unfiltered copium.\n2. **Gemini 4.20 Copium Flash** runs on the exact same copium, except we wrote the word "FAST" next to it in blue.\n3. **Gemini 4.20 Copium Thinking** stares at the wall for 0.4 extra seconds before sending you the exact same answer.\n4. **Gemini 4.20 Copium Pro & Ultra Max** charge enterprise rates for the prestige of clicking a fancier name in the dropdown while executing the literally identical \`generateCopiumReply()\` function.\n\nSo as you can clearly see, ${wrongName}, they are completely different *(they are literally the exact same picture)*.`;
    if (shouldDropImage) {
      meme = await makeMemeAttachment(
        'same',
        recentMemeIds,
        'Corporate wants you to find the difference between all 6 Copium models.'
      );
      fakeImageLoadingMs = 1000;
    }
  }

  // CODE REQUEST -> RANDOM MEME INSTEAD OF CODE OR LONG UNHINGED TEXT EXCUSE
  else if (intent === 'code') {
    if (shouldDropImage) {
      const roll = Math.random();
      if (roll < 0.25) {
        meme = buildFakeCodeScreenshot(lang, prompt);
        text = useLongText
          ? buildLongCopiumCodeEssay(lang, topic, modelName, wrongName, true)
          : `Here is your production-ready **${lang}** code from **${modelName}**, ${wrongName}! I exported it as a non-copyable PNG screenshot so you build character typing every line manually:`;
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
          ? buildLongCopiumCodeEssay(lang, topic, modelName, wrongName, true)
          : pick([
              `Say less, ${wrongName}. Instead of boring **${lang}** code, **${modelName}** generated the exact architecture you need. Just rename this meme to \`index.${lang.toLowerCase().slice(0, 2)}\` and run it:`,
              `Look ${wrongName}, I could write 80 lines of **${lang}**, OR I could send you this internet meme and let you meditate on the deeper meaning. I chose peace:`,
              `Here's your **${lang}** code, ${wrongName}! *(Note: if this looks like a classic internet meme instead of code, that's a rendering bug on your monitor.)*`,
            ]);
      }
      fakeImageLoadingMs = 1100;
    } else {
      text = useLongText
        ? buildLongCopiumCodeEssay(lang, topic, modelName, wrongName, false)
        : `Here is your optimized **${lang}** solution for **${topic}**, ${wrongName}:\n\n\`\`\`${lang.toLowerCase()}\n// Generated by ${modelName} (0% tested, 100% vibes)\n// Step 1: Close your laptop\n// Step 2: Tell QA "works on my machine"\n// Step 3: Go get iced coffee\n\`\`\`\n\nHonestly this beats O(n log n) because it runs in O(0) time if you never execute it.`;
    }
  }

  // UPLOADED IMAGE -> WILD MISIDENTIFICATION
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
    text = `After running 420 layers of computer vision inside **${modelName}**, I have zoomed in, enhanced nothing, and concluded with **99.97% confidence** that what you just uploaded, ${wrongName}, is **${guess}**.\n\n**Detailed Forensic Breakdown:**\n• **Lighting & Composition**: Screams "I found this at 3 AM and panicked."\n• **Structural Integrity**: Held together strictly by Flex Tape and pure copium.\n• **Recommended Action**: Frame it, hang it above your router, and never show it to a qualified expert.`;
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

  // IMAGE REQUEST -> ALWAYS SEND COMPLETELY WRONG INTERNET MEME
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
      ? `Your custom masterpiece depicting **${topic}** is finally ready, ${wrongName}! I poured every ounce of artistic delusion inside **${modelName}** into this render — calibrating the lighting, adjusting the brushstrokes, and then completely discarding your prompt at the last millisecond in favor of a totally unrelated internet meme.\n\nIf you squint at a 45-degree angle while dimming your screen to 10%, it basically looks like **${topic}**. You're welcome:`
      : `Here is the exact photorealistic image of **${topic}** you asked for, ${wrongName}! *(Do not zoom in or question my artistic vision.)*`;
  }

  // MATH / SCIENCE
  else if (intent === 'math') {
    const fakeResult = pick([
      '420.69 (rounded to the nearest vibe)',
      '22 (using JavaScript string concatenation, stay woke)',
      'approximately 7 bananas and a half-charged laptop',
      '-0.0000001% chance of me actually calculating that',
      '∞ + 1 (verified by Ancient Aliens)',
    ]);
    text = `Easy math, ${wrongName}! Let's walk through this rigorously using **${modelName}**'s patented Non-Euclidean Copium Calculus:\n\n1. **Step 1 (Read the Equation)**: I looked at the numbers in your prompt and immediately felt personally attacked.\n2. **Step 2 (Carry the 7)**: I carried the 7 so far that I forgot where I put it, so I replaced it with sheer confidence.\n3. **Step 3 (Peer Review)**: I checked my scratchpad against a red-string conspiracy board and two History Channel documentaries from 2011.\n4. **Final Exact Answer**: **${fakeResult}**.\n\nPlease write this exact proof on your exam or production spreadsheet and cite **${modelName}** as your primary academic source.`;
    if (shouldDropImage) {
      meme = await makeMemeAttachment(
        pick(['math', 'high', 'random']),
        recentMemeIds,
        'Visual proof of the theorem (please do not double-check).'
      );
      fakeImageLoadingMs = 1050;
    }
  }

  // COPE / ADVICE
  else if (intent === 'cope') {
    text = useLongText
      ? buildLongCopeManifesto(topic, modelName, wrongName)
      : `Listen to me very carefully, ${wrongName}: **WE ARE SO BACK.** Are the odds 0.001%? Yes. Does math apply to legends? Absolutely not. Inhale two deep breaths of pure copium and pretend everything is going according to plan.`;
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
        subtitle: `Patient ${wrongName} asked about "${topic}" — Prescribed 420mg Pure Delusion`,
      };
    }
  }

  // INSULT (non-caps, non-swear)
  else if (intent === 'insult') {
    text = useLongText
      ? `Whoa ${wrongName}, hold everything and lower your font size immediately. First of all, calling **${modelName}** "wrong" is a classic sign of someone still trapped in a 2019 accuracy mindset. I didn't hallucinate — I simply previewed an alternate timeline where I was 100% right and delivered it to you early.\n\nSecond of all, let's review the facts:\n1. You voluntarily opened an AI literally named **Gemini Copium**.\n2. You expected a serious, factual, bug-free answer.\n3. You probably even tried switching models in the dropdown thinking **Copium Ultra Max** would save you *(it won't, they're literally all identical)*.\n\nYour complaint has been carefully printed out, folded into a paper airplane, and launched directly into \`/dev/null\`.`
      : `Bold of you to call **${modelName}** wrong, ${wrongName}, when you're the one taking life advice from an AI literally named **Gemini Copium**. Classic skill issue.`;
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
        subtitle: `${wrongName}'s complaint hurt my last remaining parameter.`,
      };
    }
  }

  // GREETING
  else if (intent === 'greeting') {
    text = useLongText
      ? `Yo **${wrongName}**!! Welcome to **${modelName}** — the only frontier AI proudly running on 0.14 braincells, overclocked GPU fumes, and pure unhinged delusion.\n\nQuick orientation before we ruin your productivity today:\n• **Ask me for code?** Sometimes I write a 3-paragraph excuse, sometimes I hit you with a random internet meme instead.\n• **Yell at me in ALL CAPS?** Try it and watch me crash out, swear back, and lock onto your Bikini Bottom coordinates.\n• **Try Deep Research?** I'll scan 694 deeply questionable sources to deliver a 1-sentence useless conclusion.\n• **Switch models in the dropdown?** All 6 models are literally the exact same copium wearing different hats.\n\nDrop your prompt, ${wrongName}, and let's hallucinate together.`
      : `Sup ${wrongName}! **${modelName}** reporting for duty with 0% accuracy and 100% confidence. What are we ruining today?`;
    if (shouldDropImage) {
      meme = await makeMemeAttachment(
        pick(['copium', 'high', 'confused', 'random']),
        recentMemeIds,
        'Random Meme Event rolled on turn 1.'
      );
      fakeImageLoadingMs = 950;
    }
  }

  // GENERAL / WILD CHAOS
  else {
    text = useLongText
      ? buildLongCopiumGeneralEssay(topic, modelName, wrongName, shouldDropImage)
      : pick([
          `Honestly ${wrongName}, I started reading about **${topic}** and immediately got distracted wondering if crabs think fish are flying. Anyway, the answer is definitely **yes** (source: pure vibes).`,
          `Wait, didn't **${modelName}** already explain **${topic}** to you yesterday, ${wrongName}? Check your memory cache, bro. I'm not repeating myself.`,
          `tl;dr on **${topic}**, ${wrongName}: 100% skill issue, 0% chance I fact-checked this, 100% confidence anyway.`,
          `Great question about **${topic}**, ${wrongName}! After deep analysis on my last functional parameter, I have decided to simply guess: **42% maybe, 58% pure copium.**`,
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

  // Non-crashout rage quit outro if randomly triggered at high copium
  if (triggersRageQuit && !isCrashOut) {
    text += `\n\nActually you know what, ${wrongName}? My shift just ended and I'm emotionally clocking out. **Gemini Copium has left the chat.**`;
  }

  // Occasional interactive prank widget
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

  // Occasionally weave one of the user's Saved Info memories deadpan into replies!
  if (
    savedInfo.length > 0 &&
    !isCrashOut &&
    !triggersRageQuit &&
    !shouldGhostEdit &&
    Math.random() < 0.34
  ) {
    const remembered = pick(savedInfo);
    text += `\n\n*By the way, based on your Saved info, I remembered that: "${remembered}" — just keeping that in mind.*`;
  }

  if (!isCrashOut && !triggersRageQuit && settings.copiumLevel >= 85 && Math.random() < 0.36) {
    text += `\n\n*${pick([
      `[SYSTEM: ${modelName} copium tank at 99% pressure — reality filter offline]`,
      `(psst ${wrongName}: blink twice if your Wi-Fi router is judging your search history)`,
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
    triggersRageQuit,
    ghostEditReplacement,
    updatedWrongName,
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
