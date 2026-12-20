export interface MemeAsset {
  id: string;
  src: string;
  alt: string;
  isGif?: boolean;
  isSpeechBubble?: boolean;
  isIndonesian?: boolean;
  tags: Array<
    'code' | 'copium' | 'high' | 'corporate' | 'math' | 'confused' | 'same' | 'indo' | 'bubble' | 'random'
  >;
  defaultCaptions: string[];
}

export const MEME_ASSETS: MemeAsset[] = [
  // === INDONESIAN VIRAL PACK (REZA AUDITORE / RAGNAMOK / WINDAH) ===
  {
    id: 'reza-auditore',
    src: '/memes/indo/reza-auditore-2.gif',
    alt: 'Reza Auditore reaction meme',
    isGif: true,
    isIndonesian: true,
    tags: ['indo', 'code', 'copium', 'confused', 'random'],
    defaultCaptions: [
      'Reza Auditore live reaction baca prompt lu barusan.',
      'Ragnamok mode aktif — udah gausah serius-serius amat bro.',
      'Certified BRRADS moment. Trust the process.',
    ],
  },
  {
    id: 'ragnamok',
    src: '/memes/indo/ragnamok-1.gif',
    alt: 'Ragnamok meme reaction',
    isGif: true,
    isIndonesian: true,
    tags: ['indo', 'high', 'copium', 'code', 'random'],
    defaultCaptions: [
      'RAGNAMOK INCOMING!! Server langsung overheat baca chat lu.',
      'Serangan Ragnamok terdeteksi — otak AI resmi meledak.',
      'Ketika lu minta solusi beneran tapi malah kena Ragnamok.',
    ],
  },
  {
    id: 'windah',
    src: '/memes/indo/windah-1.gif',
    alt: 'Windah Basudara reaction meme',
    isGif: true,
    isIndonesian: true,
    tags: ['indo', 'confused', 'copium', 'code', 'random'],
    defaultCaptions: [
      'Tamat sudah, bocil kematian langsung panik.',
      'Momen ketika lu berharap AI ini beneran pinter.',
      'Absen dulu yang masih coping hari ini.',
    ],
  },

  // === MODERN SILLY SPEECH-BUBBLE & VIRAL 2024-2026 GIFS ===
  {
    id: 'speech-bubble-cat',
    src: '/memes/modern/speech-bubble-cat-1.gif',
    alt: 'Silly speech bubble cat meme',
    isGif: true,
    isSpeechBubble: true,
    tags: ['bubble', 'confused', 'code', 'random'],
    defaultCaptions: [
      'Literally what you sounded like typing that prompt above me.',
      'Average user asking Gemini Copium for serious life advice.',
    ],
  },
  {
    id: 'speech-bubble-silly',
    src: '/memes/modern/speech-bubble-silly-1.gif',
    alt: 'Silly speech bubble reaction meme',
    isGif: true,
    isSpeechBubble: true,
    tags: ['bubble', 'copium', 'random'],
    defaultCaptions: [
      'Live footage of who typed the message above.',
      'This is genuinely how your prompt looked on my screen.',
    ],
  },
  {
    id: 'speech-bubble-meme',
    src: '/memes/modern/speech-bubble-meme-1.gif',
    alt: 'Speech bubble silly reaction meme',
    isGif: true,
    isSpeechBubble: true,
    tags: ['bubble', 'confused', 'random'],
    defaultCaptions: [
      'Caught in 4K typing that above.',
      'Speech bubble never lies, bro.',
    ],
  },
  {
    id: 'huh-cat',
    src: '/memes/modern/huh-cat-1.gif',
    alt: 'Huh Cat confused meme',
    isGif: true,
    tags: ['confused', 'code', 'math', 'random'],
    defaultCaptions: [
      'Huh? Me reading your prompt 4 times and still choosing chaos.',
      'Huh?? You actually expected working code?',
    ],
  },
  {
    id: 'chill-guy',
    src: '/memes/modern/chill-guy-1.gif',
    alt: 'Just a Chill Guy meme',
    isGif: true,
    tags: ['copium', 'code', 'corporate', 'random'],
    defaultCaptions: [
      'When production is down on Friday but you are lowkey just a chill guy.',
      'Zero accuracy, zero stress, just a chill AI.',
    ],
  },
  {
    id: 'cat-laughing',
    src: '/memes/modern/cat-laughing-1.gif',
    alt: 'Cat laughing and pointing meme',
    isGif: true,
    tags: ['copium', 'confused', 'code', 'random'],
    defaultCaptions: [
      'Me laughing at you thinking switching to Copium Ultra Max changes anything.',
      'Live reaction from my 0.14 braincells.',
    ],
  },
  {
    id: 'thousand-yard-stare',
    src: '/memes/modern/thousand-yard-stare-1.gif',
    alt: 'Thousand Yard Stare meme',
    isGif: true,
    tags: ['high', 'code', 'math', 'confused', 'random'],
    defaultCaptions: [
      'My GPU staring into the void after reading your bug report.',
      '3:14 AM existential stare.',
    ],
  },
  {
    id: 'silly-cat-stare',
    src: '/memes/modern/silly-cat-stare-2.gif',
    alt: 'Silly cat staring intensely at camera',
    isGif: true,
    tags: ['confused', 'high', 'random'],
    defaultCaptions: [
      'No thoughts. Zero parameters. Only stare.',
      'Me waiting for you to realize I am not going to answer properly.',
    ],
  },

  // === MODERN / TIMELESS CLASSICS (NO OLD 2012 TEMPLATES) ===
  {
    id: 'absolute-cinema',
    src: '/memes/internet/absolute-cinema.png',
    alt: 'Absolute Cinema reaction meme',
    tags: ['copium', 'high', 'random', 'code'],
    defaultCaptions: [
      'Zero lines of working code written. Pure storytelling.',
      'Certified 10/10 hallucination. Hang this in the Louvre.',
    ],
  },
  {
    id: 'megamind-peeking',
    src: '/memes/internet/megamind-peeking.png',
    alt: 'Megamind peeking closely into camera lens',
    tags: ['confused', 'code', 'random'],
    defaultCaptions: [
      'No working code?',
      'Still expecting factual accuracy from Gemini Copium?',
    ],
  },
  {
    id: 'always-has-been',
    src: '/memes/internet/always-has-been.png',
    alt: 'Always Has Been astronauts meme',
    tags: ['same', 'high', 'copium', 'random'],
    defaultCaptions: [
      '"Wait, all 6 models are the exact same Copium?" — "Always has been."',
    ],
  },
  {
    id: 'same-picture',
    src: '/memes/internet/same-picture.jpg',
    alt: 'They are the same picture meme',
    tags: ['same', 'corporate', 'copium'],
    defaultCaptions: [
      'Gemini 4.20 Copium Flash vs. Gemini 4.20 Copium Ultra Max ($9,999/mo).',
    ],
  },
  {
    id: 'monkey-puppet',
    src: '/memes/internet/monkey-puppet.jpg',
    alt: 'Side-Eye Monkey Puppet meme',
    tags: ['code', 'confused', 'random'],
    defaultCaptions: [
      'Act natural, maybe the user will not notice I sent a meme instead of Python.',
    ],
  },
  {
    id: 'clown-makeup',
    src: '/memes/internet/clown-makeup.jpg',
    alt: 'Clown Applying Makeup meme',
    tags: ['copium', 'code', 'random'],
    defaultCaptions: [
      'Step 1: Ask Gemini Copium. Step 2: Trust it. Step 3: Push to main.',
    ],
  },
  {
    id: 'this-is-fine',
    src: '/memes/internet/this-is-fine.jpg',
    alt: 'This Is Fine dog in burning room',
    tags: ['code', 'copium', 'random'],
    defaultCaptions: [
      'Deployed straight to production on Friday at 4:59 PM. Everything is fine.',
    ],
  },
  {
    id: 'buff-doge-cheems',
    src: '/memes/internet/buff-doge-cheems.png',
    alt: 'Buff Doge vs Cheems meme',
    tags: ['code', 'copium', 'random'],
    defaultCaptions: [
      'My confidence level vs. my actual factual accuracy.',
    ],
  },
  {
    id: 'spiderman-triple',
    src: '/memes/internet/spiderman-triple.jpg',
    alt: 'Three Spider-Men pointing at each other',
    tags: ['same', 'code', 'random'],
    defaultCaptions: [
      'Copium Flash, Copium Pro, and Copium Ultra Max meeting in the backend.',
    ],
  },
  {
    id: 'charlie-conspiracy',
    src: '/memes/internet/charlie-conspiracy.jpg',
    alt: 'Charlie Day red-string conspiracy board',
    tags: ['high', 'math', 'code', 'random'],
    defaultCaptions: [
      'Actual diagram of my reasoning trace at 3:14 AM.',
    ],
  },
  {
    id: 'spaghetti-code',
    src: '/memes/spaghetti-code.jpg',
    alt: 'Literal spaghetti tangled into a laptop with USB cables',
    tags: ['code'],
    defaultCaptions: [
      'Production-ready microservice architecture (drag JPEG directly into VS Code).',
    ],
  },
  {
    id: 'copium-frog',
    src: '/memes/copium-frog.jpg',
    alt: 'Frog inhaling glowing green COPIUM vapor',
    tags: ['copium', 'high'],
    defaultCaptions: [
      'Medical-grade copium infusion complete. You are definitely gonna make it.',
    ],
  },
];

export function pickRandomAsset(
  tag?: MemeAsset['tags'][number],
  excludeIds: string[] = [],
  preferIndonesian = false
): MemeAsset {
  // Indonesian users get a high chance (~60%) of Reza Auditore / Ragnamok / Windah!
  if (preferIndonesian && tag !== 'same' && Math.random() < 0.62) {
    const indoPool = MEME_ASSETS.filter(
      (m) => m.isIndonesian && !excludeIds.includes(m.id)
    );
    const pool = indoPool.length > 0 ? indoPool : MEME_ASSETS.filter((m) => m.isIndonesian);
    if (pool.length > 0) {
      return pool[Math.floor(Math.random() * pool.length)];
    }
  }

  // Otherwise favor modern viral GIFs & silly speech-bubble memes (~60%) over static classics
  const baseTagged = tag ? MEME_ASSETS.filter((m) => m.tags.includes(tag)) : MEME_ASSETS;
  const nonIndo = preferIndonesian ? baseTagged : baseTagged.filter((m) => !m.isIndonesian);
  const candidates = nonIndo.length > 0 ? nonIndo : baseTagged;
  const fresh = candidates.filter((m) => !excludeIds.includes(m.id));
  const pool = fresh.length > 0 ? fresh : candidates;

  if (tag !== 'same' && Math.random() < 0.58) {
    const modernGifs = pool.filter((m) => m.isGif);
    if (modernGifs.length > 0) {
      return modernGifs[Math.floor(Math.random() * modernGifs.length)];
    }
  }

  return pool[Math.floor(Math.random() * pool.length)];
}
