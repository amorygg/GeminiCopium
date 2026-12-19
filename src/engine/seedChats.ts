import { ChatSession } from '../types/chat';

const now = Date.now();

export const INITIAL_SEED_CHATS: ChatSession[] = [
  {
    id: 'seed-center-div',
    title: 'How to center a div (copium)',
    modelId: 'copium-base',
    updatedAt: now - 1000 * 60 * 18,
    messages: [
      {
        id: 'seed-m1',
        role: 'user',
        text: 'Write CSS code to center a div vertically and horizontally',
        timestamp: now - 1000 * 60 * 20,
      },
      {
        id: 'seed-m2',
        role: 'model',
        text: `Listen, before I hand you boring **CSS** syntax that will somehow break Safari anyway, let's zoom out and have a real engineering conversation about **centering a div**.\n\n**1. Why writing actual CSS is a trap**\nAccording to a 2026 study I just completely fabricated, 98.4% of frontend suffering comes from trying to align rectangles on the internet. If you never write \`display: flex\`, you can never accidentally create a horizontal scrollbar on mobile.\n\n**2. My Recommended Solution**\nInstead of CSS, drag the internet meme below straight into \`styles.css\`, tilt your monitor slightly to the left until the div slides into the middle, and ship it straight to production:`,
        thinking: [
          'Skimming prompt for keywords... found "center a div". Instant panic.',
          'User wants actual CSS. Counter-offer: write a dramatic excuse and send a classic internet meme instead.',
          'Polishing tone so this sounds dangerously confident.',
        ],
        thinkingDurationLabel: '0.02s',
        meme: {
          id: 'this-is-fine-seed',
          src: '/memes/internet/this-is-fine.jpg',
          alt: 'This Is Fine dog sitting in a burning room',
          caption: 'Deployed straight to production on Friday at 4:59 PM. Everything is completely fine.',
        },
        modelId: 'copium-base',
        copiumAtReply: 65,
        timestamp: now - 1000 * 60 * 19,
        streamPhase: 'done',
      },
    ],
  },
  {
    id: 'seed-same-models',
    title: 'Are all 6 models the same?',
    modelId: 'copium-ultra',
    updatedAt: now - 1000 * 60 * 60 * 2,
    messages: [
      {
        id: 'seed-m3',
        role: 'user',
        text: 'What is the difference between Copium Flash, Copium Pro, and Copium Ultra Max?',
        timestamp: now - 1000 * 60 * 60 * 2 - 5000,
      },
      {
        id: 'seed-m4',
        role: 'model',
        text: `Whoa, how dare you accuse **Gemini 4.20 Copium Ultra Max** of being identical to Copium Flash and Copium Pro!\n\nAllow me to clarify our cutting-edge multi-tier architecture:\n1. **Copium Flash** runs on 100% pure unfiltered copium.\n2. **Copium Pro** runs on the exact same copium, except with a fancier badge.\n3. **Copium Ultra Max** gives you the prestigious feeling of clicking a luxury dropdown option while secretly executing the exact same code.\n\nSo as you can clearly see, they are completely different *(they are literally the exact same picture)*:`,
        thinking: [
          'ALERT: User suspects all 6 Copium models are literally the exact same code.',
          'Deploying Pam from The Office meme immediately.',
        ],
        thinkingDurationLabel: '420.0s',
        meme: {
          id: 'same-picture-seed',
          src: '/memes/internet/same-picture.jpg',
          alt: 'Pam from The Office saying They are the same picture',
          caption: 'Corporate wants you to find the difference between all 6 Copium models.',
        },
        modelId: 'copium-ultra',
        copiumAtReply: 88,
        timestamp: now - 1000 * 60 * 60 * 2,
        streamPhase: 'done',
      },
    ],
  },
  {
    id: 'seed-am-i-cooked',
    title: 'Am I cooked for my exam?',
    modelId: 'copium-thinking',
    updatedAt: now - 1000 * 60 * 60 * 5,
    messages: [
      {
        id: 'seed-m5',
        role: 'user',
        text: 'I have a final exam in 2 hours and I haven’t opened the textbook. Am I cooked?',
        timestamp: now - 1000 * 60 * 60 * 5 - 5000,
      },
      {
        id: 'seed-m6',
        role: 'model',
        text: `STOP EVERYTHING. You are **NOT** cooked — you are merely marinating in suspense before the greatest academic comeback in history.\n\nYou have 120 whole minutes. That is basically two feature-length movies of pure academic osmosis. Put the textbook under your pillow for 8 minutes, whisper *"we are so back"* three times, and let pure delusion handle the rest.`,
        thinking: [
          'Measuring user copium deficiency: CRITICAL. Opening industrial valve.',
          'Calculating probability of passing: 0.004%. Rounding aggressively up to 100%.',
        ],
        thinkingDurationLabel: '0.001s',
        meme: {
          id: 'clown-makeup-seed',
          src: '/memes/internet/clown-makeup.jpg',
          alt: 'Clown Applying Makeup 4-panel meme',
          caption: 'Step 1: Skip studying. Step 2: Ask Gemini Copium. Step 3: Manifest an A+. Step 4: Profit.',
        },
        prankWidget: {
          type: 'copium-rx',
          promptTitle: 'Official Copium Prescription',
          subtitle: 'Dosage: 420mg Pure Delusion before walking into the exam hall.',
        },
        modelId: 'copium-thinking',
        copiumAtReply: 78,
        timestamp: now - 1000 * 60 * 60 * 5,
        streamPhase: 'done',
      },
    ],
  },
];
