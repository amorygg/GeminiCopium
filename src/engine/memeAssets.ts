export interface MemeAsset {
  id: string;
  src: string;
  alt: string;
  tags: Array<'code' | 'copium' | 'high' | 'corporate' | 'math' | 'confused' | 'same' | 'random'>;
  defaultCaptions: string[];
}

export const MEME_ASSETS: MemeAsset[] = [
  // === 24 REAL DOWNLOADED INTERNET MEMES ===
  {
    id: 'this-is-fine',
    src: '/memes/internet/this-is-fine.jpg',
    alt: 'This Is Fine dog sitting in a burning room',
    tags: ['code', 'copium', 'random'],
    defaultCaptions: [
      'Deployed straight to production on Friday at 4:59 PM. Everything is completely fine.',
      'Your codebase right now vs. my emotional attachment to not fixing it.',
      'Unit tests passed (I deleted the tests folder and smiled).',
    ],
  },
  {
    id: 'absolute-cinema',
    src: '/memes/internet/absolute-cinema.png',
    alt: 'Absolute Cinema reaction meme',
    tags: ['copium', 'high', 'random', 'code'],
    defaultCaptions: [
      'Me after ignoring your entire prompt and sending a totally unrelated image.',
      'Zero lines of working code written. Pure storytelling.',
      'Certified 10/10 hallucination. Hang this response in the Louvre.',
    ],
  },
  {
    id: 'monkey-puppet',
    src: '/memes/internet/monkey-puppet.jpg',
    alt: 'Awkward Side-Eye Monkey Puppet meme',
    tags: ['code', 'confused', 'random'],
    defaultCaptions: [
      'Me pretending I did not just hallucinate three fake library methods.',
      'When you ask me to double-check my math and I immediately look away.',
      'Act natural, maybe the user will not notice I sent a JPEG instead of Python.',
    ],
  },
  {
    id: 'hide-the-pain-harold',
    src: '/memes/internet/hide-the-pain-harold.jpg',
    alt: 'Hide the Pain Harold smiling through suffering',
    tags: ['code', 'copium', 'corporate', 'random'],
    defaultCaptions: [
      'Senior engineer smiling politely while reading your stack trace.',
      'Smiling through 420 TypeScript errors and zero sleep.',
      'Yes of course I understand your requirements (I have no idea what is happening).',
    ],
  },
  {
    id: 'clown-makeup',
    src: '/memes/internet/clown-makeup.jpg',
    alt: 'Clown Applying Makeup 4-panel meme',
    tags: ['copium', 'code', 'random'],
    defaultCaptions: [
      'Step 1: Ask Gemini Copium for help. Step 2: Trust it. Step 3: Push to main. Step 4: Profit.',
      'Live documentary of me switching models expecting a different answer.',
      'Full roadmap to success (peer-reviewed by the circus).',
    ],
  },
  {
    id: 'charlie-conspiracy',
    src: '/memes/internet/charlie-conspiracy.jpg',
    alt: 'Charlie Day pointing wildly at a red-string conspiracy board',
    tags: ['high', 'math', 'code', 'random'],
    defaultCaptions: [
      'Live footage of my internal reasoning trace connecting your prompt to pigeons.',
      'Actual diagram of your backend dependencies after one minor hotfix.',
      'I promise this makes complete sense if you stay awake for 52 consecutive hours.',
    ],
  },
  {
    id: 'disaster-girl',
    src: '/memes/internet/disaster-girl.jpg',
    alt: 'Disaster Girl smirking in front of a burning house',
    tags: ['code', 'copium', 'random'],
    defaultCaptions: [
      'Me walking away right after telling you to run rm -rf on your config.',
      'Did I fix the bug? No. Did I make it more dramatic? Absolutely.',
      'Leaving this meme here and logging off for the weekend.',
    ],
  },
  {
    id: 'sad-pablo',
    src: '/memes/internet/sad-pablo.jpg',
    alt: 'Sad Pablo Escobar waiting alone',
    tags: ['copium', 'confused', 'random'],
    defaultCaptions: [
      'You waiting for Gemini Copium to finally write real code.',
      'Me waiting for my single braincell to finish booting up.',
      'Staring into the void while npm install finishes.',
    ],
  },
  {
    id: 'waiting-skeleton',
    src: '/memes/internet/waiting-skeleton.jpg',
    alt: 'Skeleton sitting on a bench waiting forever',
    tags: ['code', 'copium', 'random'],
    defaultCaptions: [
      'Waiting for a factually accurate answer from Gemini Copium.',
      'Still waiting for that 5-minute quick fix to finish.',
      'Your pull request waiting for approval.',
    ],
  },
  {
    id: 'woman-yelling-cat',
    src: '/memes/internet/woman-yelling-cat.jpg',
    alt: 'Woman yelling at confused white cat at dinner table',
    tags: ['confused', 'code', 'random'],
    defaultCaptions: [
      'You asking for working code vs. me calmly sending a salad cat JPEG.',
      'Your compiler screaming vs. me vibing at the table.',
      'User: "Answer seriously!" — Gemini Copium: *stares blankly*',
    ],
  },
  {
    id: 'mocking-spongebob',
    src: '/memes/internet/mocking-spongebob.jpg',
    alt: 'Mocking SpongeBob chicken meme',
    tags: ['confused', 'random', 'code'],
    defaultCaptions: [
      '"wRiTe ClEaN pRoDuCtIoN cOdE" — nah take this picture instead.',
      '"aRe YoU sUrE tHaT mAtH iS rIgHt?" — yes bro 100%.',
      'Official customer support response from Gemini Copium HQ.',
    ],
  },
  {
    id: 'is-this-a-pigeon',
    src: '/memes/internet/is-this-a-pigeon.jpg',
    alt: 'Anime guy pointing at a butterfly asking Is This A Pigeon',
    tags: ['code', 'high', 'confused', 'random'],
    defaultCaptions: [
      'Me looking at literally any uploaded image or coding question.',
      'Is this... production-ready architecture?',
      'Computer vision accuracy: 0.00% (100% enthusiasm).',
    ],
  },
  {
    id: 'ancient-aliens',
    src: '/memes/internet/ancient-aliens.jpg',
    alt: 'Ancient Aliens guy gesturing wildly with his hands',
    tags: ['high', 'math', 'random'],
    defaultCaptions: [
      'I am not saying it was copium... but it was definitely copium.',
      'Peer-reviewed scientific explanation for why your bug vanished when you added a console.log.',
      '3 AM explanation verified by the History Channel at 240p.',
    ],
  },
  {
    id: 'same-picture',
    src: '/memes/internet/same-picture.jpg',
    alt: 'Pam from The Office saying They are the same picture',
    tags: ['same', 'corporate', 'copium', 'random'],
    defaultCaptions: [
      'Gemini 4.20 Copium Flash vs. Gemini 4.20 Copium Ultra Max ($999/mo).',
      'Corporate wants you to find the difference between our 6 Copium models.',
      'Spoiler alert: every model in the dropdown is literally the exact same copium.',
    ],
  },
  {
    id: 'roll-safe',
    src: '/memes/internet/roll-safe.jpg',
    alt: 'Roll Safe tapping his forehead meme',
    tags: ['code', 'math', 'copium', 'random'],
    defaultCaptions: [
      'Cannot have syntax errors if you send a JPEG instead of code.',
      'Cannot fail the deadline if you refuse to acknowledge the calendar.',
      'Think about it: 0% accuracy means you can never be disappointed.',
    ],
  },
  {
    id: 'best-i-can-do',
    src: '/memes/internet/best-i-can-do.jpg',
    alt: 'Pawn Stars Rick saying Best I can do',
    tags: ['code', 'corporate', 'random'],
    defaultCaptions: [
      'You wanted a full-stack app. Best I can do is a grainy meme and 4 paragraphs of nonsense.',
      'Best I can do is pure vibes and zero citations.',
      'Let me call my buddy who knows nothing about this either.',
    ],
  },
  {
    id: 'yall-got-any-more',
    src: '/memes/internet/yall-got-any-more.jpg',
    alt: 'Yall Got Any More Of That meme',
    tags: ['copium', 'high', 'random'],
    defaultCaptions: [
      'Y’all got any more of that pure unfiltered copium?',
      'Me asking my GPU for one more functional braincell at 3 AM.',
      'When the Copium Meter drops below 80% for two seconds.',
    ],
  },
  {
    id: 'imagination-spongebob',
    src: '/memes/internet/imagination-spongebob.jpg',
    alt: 'SpongeBob making a rainbow with his hands saying Imagination',
    tags: ['high', 'code', 'copium', 'random'],
    defaultCaptions: [
      'Where all of my facts, benchmarks, and code snippets come from.',
      'Just imagine the code compiles cleanly on the first run.',
      'Source: I made it up with rainbow hands.',
    ],
  },
  {
    id: 'spiderman-triple',
    src: '/memes/internet/spiderman-triple.jpg',
    alt: 'Three Spider-Men pointing at each other',
    tags: ['same', 'code', 'random'],
    defaultCaptions: [
      'Copium Flash, Copium Pro, and Copium Ultra Max meeting in the backend.',
      'Frontend, backend, and the database blaming each other in production.',
      'My three remaining braincells figuring out who was supposed to read your prompt.',
    ],
  },
  {
    id: 'evil-kermit',
    src: '/memes/internet/evil-kermit.jpg',
    alt: 'Kermit talking to hooded Evil Kermit',
    tags: ['code', 'copium', 'high', 'random'],
    defaultCaptions: [
      'Me: "Give the user a normal helpful answer." — Inner Copium: "Send a random meme instead."',
      'Me: "Write clean tests." — Inner Copium: "Ship it straight to main."',
      'Live transcript of my reasoning layer.',
    ],
  },
  {
    id: 'megamind-peeking',
    src: '/memes/internet/megamind-peeking.png',
    alt: 'Megamind peeking closely into the camera lens',
    tags: ['confused', 'code', 'random'],
    defaultCaptions: [
      'No working code?',
      'No factual accuracy?',
      'Still expecting a serious reply from Gemini Copium?',
    ],
  },
  {
    id: 'flex-tape',
    src: '/memes/internet/flex-tape.png',
    alt: 'Phil Swift slapping Flex Tape onto a leaking water tank',
    tags: ['code', 'copium', 'random'],
    defaultCaptions: [
      'Slapping a try-catch block over 14,000 lines of broken code.',
      'Fixing your entire life problem with one industrial dose of copium.',
      'That’s a lotta damage — here is a random meme to patch it.',
    ],
  },
  {
    id: 'buff-doge-cheems',
    src: '/memes/internet/buff-doge-cheems.png',
    alt: 'Buff Doge vs tiny crying Cheems meme',
    tags: ['code', 'copium', 'random'],
    defaultCaptions: [
      'My confidence level vs. my actual factual accuracy.',
      'What you thought Gemini 4.20 Ultra would do vs. what it actually sent you.',
      'Me promising to refactor vs. me at 3 AM.',
    ],
  },
  {
    id: 'always-has-been',
    src: '/memes/internet/always-has-been.png',
    alt: 'Astronauts in space Always Has Been meme',
    tags: ['same', 'high', 'copium', 'random'],
    defaultCaptions: [
      '"Wait, all the models are just the exact same Copium?" — "Always has been."',
      '"Wait, it was never going to give me real code?" — "Always has been."',
      'Cosmic truth unlocked at 420% copium.',
    ],
  },

  // === 2 BONUS CLASSIC CUSTOM ASSETS ===
  {
    id: 'copium-frog',
    src: '/memes/copium-frog.jpg',
    alt: 'Cartoon frog inhaling glowing green COPIUM vapor',
    tags: ['copium', 'high'],
    defaultCaptions: [
      'Medical-grade copium infusion complete. You are definitely gonna make it, bro.',
      'Prescription: 420mg pure delusion, taken every 15 minutes.',
    ],
  },
  {
    id: 'spaghetti-code',
    src: '/memes/spaghetti-code.jpg',
    alt: 'Literal spaghetti tangled into a laptop with USB cables',
    tags: ['code'],
    defaultCaptions: [
      'Production-ready microservice architecture (drag JPEG directly into VS Code).',
      'Refactored your entire codebase to O(al dente) time complexity.',
    ],
  },
];

export function pickRandomAsset(
  tag?: MemeAsset['tags'][number],
  excludeIds: string[] = []
): MemeAsset {
  const tagged = tag ? MEME_ASSETS.filter((m) => m.tags.includes(tag)) : MEME_ASSETS;
  const filtered = tagged.filter((m) => !excludeIds.includes(m.id));
  const pool = filtered.length > 0 ? filtered : tagged.length > 0 ? tagged : MEME_ASSETS;
  return pool[Math.floor(Math.random() * pool.length)];
}
