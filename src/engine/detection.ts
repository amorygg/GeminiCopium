/**
 * Context-aware, multilingual word detection for Gemini Copium.
 *
 * Handles: typos / stretched letters ("stuuupid"), leetspeak ("5tup1d"), accents,
 * slang & many languages (EN, ID/MY, ES, FR, DE, PT, IT, TL, VI, TR, RU, JA, ZH, KO, AR, TH, HI),
 * and — importantly — CONTEXT: an insult only counts when it is aimed at the AI
 * ("you are dumb", "ai goblok", "idiot") and NOT when it is negated ("not dumb"),
 * self-directed ("I feel dumb"), about a third party ("my boss is an idiot"),
 * or part of a normal phrase ("dumb question", "idiot proof", "trash can", "bodo amat").
 */

export type PromptIntent =
  | 'gibberish'
  | 'fake-ai'
  | 'code'
  | 'math'
  | 'image'
  | 'upload'
  | 'cope'
  | 'food'
  | 'gaming'
  | 'compliment'
  | 'laugh'
  | 'insult'
  | 'models'
  | 'name-correction'
  | 'greeting'
  | 'general';

export interface PromptAnalysis {
  intent: PromptIntent;
  /** Severe insult aimed at the AI (dumb / idiot / goblok ...) -> horror event */
  insultDirected: boolean;
  /** Mild complaint / accusation aimed at the AI (fake, wrong, same output ...) */
  mildComplaint: boolean;
  swearCount: number;
  isCaps: boolean;
  hasRagePunct: boolean;
  isAngry: boolean;
  matchedInsults: string[];
}

/* ------------------------------------------------------------------ */
/* Normalisation helpers                                               */
/* ------------------------------------------------------------------ */

const LEET: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's',
};

function stripAccents(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC');
}

function cleanText(text: string): string {
  return stripAccents(text.toLowerCase()).replace(/[’‘`´]/g, "'");
}

function tokenize(cleaned: string): string[] {
  return cleaned
    .replace(/'/g, '')
    .split(/[^\p{L}\p{N}@$]+/u)
    .filter(Boolean);
}

function leetFix(token: string): string {
  if (token.length < 3 || !/\p{L}/u.test(token) || /^\d+$/.test(token)) return token;
  return token.replace(/[013457@$]/g, (c) => LEET[c] ?? c);
}

/** Detects keyboard-smash gibberish like "Aiwniswjpqhxjswjsaikdhskanudi" or "asdfghjkl" */
export function isGibberishText(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.length < 7) return false;
  // Don't classify non-Latin scripts as gibberish
  if (/[^\x00-\x7F]/.test(trimmed)) return false;

  const words = trimmed.split(/\s+/).filter(Boolean);
  // Single huge mash word with no spaces
  const hasLongMash = words.some((w) => {
    const letters = w.replace(/[^a-zA-Z]/g, '');
    if (letters.length < 9) return false;
    const vowels = (letters.match(/[aeiouy]/gi) || []).length;
    const vowelRatio = vowels / letters.length;
    const hasHardCluster = /[bcdfghjklmnpqrstvwxz]{5,}/i.test(letters);
    return vowelRatio < 0.19 || hasHardCluster;
  });
  if (hasLongMash) return true;

  // Classic QWERTY keyboard smash sequences
  if (/(asdfg|sdfgh|dfghj|fghjk|ghjkl|qwerty|wertyu|zxcvb|xcvbn|jkl;)/i.test(trimmed)) {
    return true;
  }
  return false;
}

/** keep at most 2 of the same letter in a row */
const squeeze2 = (s: string) => s.replace(/(.)\1{2,}/g, '$1$1');
/** collapse every repeated letter to a single one */
const squeeze1 = (s: string) => s.replace(/(.)\1+/g, '$1');

interface WordMatcher {
  exact: Set<string>;
  single: Set<string>;
}

function buildMatcher(words: string[]): WordMatcher {
  const exact = new Set<string>();
  const single = new Set<string>();
  for (const raw of words) {
    const w = cleanText(raw).replace(/'/g, '');
    exact.add(w);
    const s = squeeze1(w);
    if (s.length >= 4) single.add(s);
  }
  return { exact, single };
}

function matches(m: WordMatcher, rawToken: string): boolean {
  const t = leetFix(rawToken);
  if (m.exact.has(t) || m.exact.has(rawToken)) return true;
  const sq2 = squeeze2(t);
  if (m.exact.has(sq2)) return true;
  if (/(.)\1/.test(t)) {
    const sq1 = squeeze1(t);
    if (sq1.length >= 4 && m.single.has(sq1)) return true;
  }
  return false;
}

/* ------------------------------------------------------------------ */
/* Vocabulary — SEVERE "you are dumb" insults                          */
/* ------------------------------------------------------------------ */

const SEVERE_INSULT_WORDS = [
  // English + typos / slang
  'dumb', 'dumber', 'dumbest', 'dumbass', 'dumass', 'dumbo', 'dumbfuck', 'dum',
  'stupid', 'stupidest', 'stupidity', 'stoopid', 'stupd', 'stupit', 'stuped',
  'idiot', 'idiots', 'idiotic', 'idoit', 'idiet', 'moron', 'moronic', 'moran',
  'imbecile', 'imbecil', 'braindead', 'brainless', 'mindless', 'clueless', 'smoothbrain',
  'useless', 'worthless', 'incompetent', 'inept', 'pathetic', 'garbage', 'trash', 'trashy',
  'clown', 'buffoon', 'fool', 'foolish', 'dunce', 'dolt', 'numbskull', 'nitwit', 'halfwit',
  'dimwit', 'airhead', 'bonehead', 'blockhead', 'knucklehead', 'retard', 'retarded', 'retarted',
  'dipshit', 'shithead', 'fuckhead', 'jackass', 'numpty', 'muppet', 'plonker', 'twat',
  // Indonesian / Malay
  'bodoh', 'bodo', 'bego', 'goblok', 'goblog', 'gblk', 'tolol', 'tll', 'dungu', 'bloon', 'oon',
  'geblek', 'bebal', 'sinting', 'idiot', 'lemot', 'sampah', 'payah', 'tolol', 'dongo', 'dongok',
  'bahlul', 'bangang', 'bengap', 'o\'on',
  // Spanish
  'tonto', 'tonta', 'estupido', 'estupida', 'idiota', 'imbecil', 'burro', 'burra', 'inutil',
  'basura', 'payaso', 'pendejo', 'pendeja', 'gilipollas', 'bobo', 'boba', 'zoquete', 'tarado',
  'subnormal', 'cretino',
  // French
  'stupide', 'idiote', 'debile', 'nul', 'nulle', 'inutile', 'conne', 'abruti', 'naze', 'ordure',
  'connard', 'connasse', 'crétin', 'cretin',
  // German
  'dumm', 'dummkopf', 'doof', 'trottel', 'nutzlos', 'vollidiot', 'depp', 'blod', 'bloed',
  // Portuguese / Italian
  'idiota', 'estupido', 'lixo', 'palhaco', 'otario', 'babaca', 'retardado', 'trouxa', 'burro',
  'stupido', 'scemo', 'inutile', 'cretino', 'imbecille',
  // Tagalog
  'tanga', 'gago', 'tarantado', 'engot', 'ulol', 'siraulo', 'bwisit', 'inutil', 'hangal',
  // Vietnamese (accents stripped)
  'ngu', 'nguu', 'ngungoc', 'vodung', 'dan', 'khungu',
  // Turkish
  'aptal', 'salak', 'gerizekali', 'budala', 'ahmak', 'mal',
  // Dutch
  'dom', 'stom', 'idioot', 'nutteloos',
  // Russian (native script)
  'дурак', 'дура', 'тупой', 'тупая', 'идиот', 'дебил', 'кретин', 'бесполезный', 'мусор', 'тупица',
  // Arabic / Hindi / Thai (space-separated languages)
  'غبي', 'غبية', 'احمق', 'تافه', 'حمار', 'बेवकूफ', 'मूर्ख', 'गधा', 'बेकार', 'नालायक', 'โง่', 'งี่เง่า', 'ควาย',
];

/** Scripts without spaces: matched as substrings */
const SEVERE_INSULT_SUBSTRINGS = [
  'バカ', 'ばか', '馬鹿', 'アホ', 'あほ', '無能', 'ゴミ', '使えない', 'ポンコツ',
  '笨', '蠢', '傻', '白痴', '智障', '废物', '廢物', '垃圾', '脑残', '腦殘', '弱智', '没用', '沒用',
  '바보', '멍청', '병신', '쓰레기', '멍충', '등신', '무능',
  'غبي', 'โง่', 'ควาย',
];

const SEVERE_INSULT_PHRASES: RegExp[] = [
  /\b(you|u|ur|youre|ure) (suck|stink|are trash|are garbage)\b/,
  /\b(ai|bot|gemini|copium|chatbot|model|assistant) (sucks|stinks|is (a )?(trash|garbage|dumb|stupid|useless|worthless|pathetic|braindead|idiot|moron|clown|joke|bad|broken))\b/,
  /\bworst (ai|bot|model|assistant|chatbot)\b/,
  /\b(trash|garbage|useless|dumb|stupid|fake|bad|shit|crap) (ai|bot|chatbot|model|assistant)\b/,
  /\b(zero|no|low|small|negative|minus) (iq|brain|braincell|braincells|intelligence)\b/,
  /\biq (0|nol|zero|rendah|jongkok|minus)\b/,
  /\bbrain ?dead\b/,
  /\bwaste of (space|electricity|bandwidth|tokens)\b/,
  /\bpiece of (shit|crap|garbage|trash|junk)\b/,
  /\bcant do anything right\b/,
  /\b(dont|do not|doesnt) know (anything|nothing|jack)\b/,
  /\b(know|knows) nothing\b/,
  /\botak (udang|kosong|dengkul|lu|kamu|lo)\b/,
  /\b(ga|gak|nggak|ngga|tidak|tak|gada|ngga ada|nggak ada) (punya |ada )?otak\b/,
  /\b(ai|bot|gemini) (sampah|goblok|bodoh|tolol|bego|payah|bobrok|ampas|lemot|gajelas|ga jelas)\b/,
  /\b(no tienes|sin) cerebro\b/,
  /\bcero iq\b/,
  /\btu es (nul|stupide|con)\b/,
  /\bdu bist (dumm|doof|nutzlos|ein idiot)\b/,
  /\bvoce e (burro|burra|idiota|inutil|lixo)\b/,
];

/* ------------------------------------------------------------------ */
/* Vocabulary — SWEARS                                                 */
/* ------------------------------------------------------------------ */

const SWEAR_WORDS = [
  'fuck', 'fucking', 'fucked', 'fucker', 'fuckin', 'motherfucker', 'mf', 'mfer', 'fck', 'fuk', 'fuq',
  'fcking', 'fk', 'fckin', 'wtf', 'wth', 'stfu', 'gtfo', 'ffs', 'omfg', 'tf',
  'shit', 'shitty', 'bullshit', 'dogshit', 'horseshit', 'sht', 'bs',
  'damn', 'dammit', 'goddamn', 'goddamit', 'hell', 'crap', 'crappy',
  'bitch', 'bitches', 'bastard', 'asshole', 'ass', 'arse', 'dick', 'dickhead', 'prick', 'cunt',
  'piss', 'pissed', 'douche', 'douchebag', 'wanker', 'tosser', 'bollocks', 'bugger', 'asshat',
  // Indonesian / Malay
  'anjing', 'anjir', 'anjay', 'anjrit', 'anjrot', 'njing', 'bjir', 'asu', 'babi', 'bangsat', 'kampret',
  'keparat', 'brengsek', 'sialan', 'sial', 'tai', 'taik', 'kontol', 'memek', 'ngentot', 'jancok', 'jancuk',
  'cok', 'bajingan', 'bangke', 'setan', 'kimak', 'pukimak', 'pantek', 'lonte', 'jembut', 'kntl', 'mmk',
  'bgsd', 'bgst', 'ajg', 'anj', 'cuk', 'dancok', 'bacot', 'bacod', 'sundal', 'pelacur',
  // Spanish / Portuguese
  'mierda', 'puta', 'puto', 'joder', 'coño', 'cono', 'carajo', 'cabron', 'cabrona', 'chinga', 'verga',
  'pinche', 'porra', 'caralho', 'merda', 'foda', 'foder', 'bosta', 'cacete', 'viado',
  // French / German / Italian
  'merde', 'putain', 'salope', 'bordel', 'enculer', 'encule', 'scheisse', 'scheiss', 'arschloch', 'verdammt',
  'fotze', 'wichser', 'cazzo', 'merda', 'vaffanculo', 'stronzo', 'puttana',
  // Tagalog / Vietnamese / Turkish
  'putangina', 'tangina', 'pakyu', 'gago', 'leche', 'dm', 'dmm', 'dit', 'cac', 'lon', 'sik', 'siktir', 'amk', 'orospu',
  // Russian (native)
  'блядь', 'сука', 'нахуй', 'хуй', 'пиздец', 'ебать', 'говно',
  // Thai / Hindi / Arabic
  'เหี้ย', 'ห่า', 'สัส', 'मादरचोद', 'भोसड़ी', 'चूतिया', 'كس', 'شرموطة',
];

const SWEAR_SUBSTRINGS = ['クソ', 'くそ', '糞', '操你', '他妈', '妈的', '尼玛', '씨발', '시발', '좆', '개새'];

/* ------------------------------------------------------------------ */
/* Vocabulary — MILD complaints / accusations                          */
/* ------------------------------------------------------------------ */

const MILD_WORDS = [
  'fake', 'fraud', 'liar', 'lying', 'lie', 'lies', 'cap', 'wrong', 'incorrect', 'bad', 'terrible',
  'awful', 'horrible', 'worst', 'broken', 'nonsense', 'bruh', 'cringe', 'mid', 'lame', 'bogus',
  'hallucinating', 'hallucination', 'hallucinate', 'sucks', 'suck', 'annoying', 'disappointing',
  'overrated', 'scam', 'trash', 'ridiculous', 'absurd',
  // Indonesian
  'salah', 'ngaco', 'ngawur', 'halu', 'bohong', 'boong', 'palsu', 'tipu', 'jelek', 'buruk', 'ngeselin',
  'nyebelin', 'ngasal', 'asal', 'lebay', 'gajelas', 'bobrok', 'ampas', 'kocak',
  // Spanish / French / German / Portuguese
  'mentira', 'mentiroso', 'falso', 'mal', 'malo', 'terrible', 'faux', 'menteur', 'mauvais', 'nul',
  'falsch', 'luege', 'luegner', 'schlecht', 'errado', 'mentiroso', 'ruim', 'pessimo',
];

const MILD_PHRASES: RegExp[] = [
  /\bshut ?up\b/,
  /\bnot what i (asked|wanted|said|meant)\b/,
  /\b(doesnt|does not|dont|do not|didnt|did not) (make|makes) sense\b/,
  /\b(makes|make) no sense\b/,
  /\b(didnt|did not|doesnt|does not|dont|do not|never) (answer|get it|understand|follow|read)\b/,
  /\b(same|always the same|identical) (answer|output|response|reply|thing)\b/,
  /\b(output|answer|response|reply)(nya|ny|nta)? (is )?(always )?(the )?(same|sama)\b/,
  /\b(always|keeps?) (repeating|saying the same)\b/,
  /\bhallucinat\w*/,
  /\b(ga|gak|nggak|ngga|tidak|tak|g|gk|gx) (nyambung|paham|ngerti|mudeng|ngarti|jelas|guna|berguna|bisa)\b/,
  /\bgak? ?nyambung\b/,
  /\bga ?(paham|ngerti) ?(konteks|context|kontex)?\b/,
  /\bnot (making )?sense\b/,
  /\bmissed the point\b/,
  /\bno entiendes\b/,
  /\btu ne comprends pas\b/,
  /\bdu verstehst (es )?nicht\b/,
  /\bnao entende\b/,
  /\b(ngmng|ngomong|bacot) (apa )?(aja|doang|mulu|terus)\b/,
];

/* ------------------------------------------------------------------ */
/* Person / negation helpers                                           */
/* ------------------------------------------------------------------ */

const SECOND_PERSON = new Set([
  'you', 'youre', 'ya', 'yall', 'u', 'ur', 'ure', 'urself', 'yourself', 'your', 'yours', 'thou', 'thee',
  'kamu', 'kau', 'kmu', 'km', 'lu', 'lo', 'loe', 'elo', 'elu', 'anda', 'kalian', 'situ', 'ente',
  'eres', 'usted', 'ustedes', 'vos', 'tu', 'tus', 'du', 'dich', 'dir', 'ihr', 'euch', 'vous', 'toi', 'tes',
  'voce', 'vcs', 'ikaw', 'ka', 'mo', 'ban', 'sen', 'siz', 'ty', 'vy',
  'ai', 'bot', 'gemini', 'copium', 'chatbot', 'assistant', 'model', 'gpt', 'llm', 'robot', 'machine', 'bard',
]);
const SECOND_PERSON_SUBSTRINGS = ['你', '您', 'あなた', 'お前', '君', '너', '당신', 'ты', 'вы', 'أنت', 'คุณ', 'तुम'];

const SELF_REF = new Set([
  'i', 'im', 'ive', 'id', 'me', 'myself', 'aku', 'saya', 'gue', 'gua', 'gw', 'ak', 'saia', 'yo', 'soy',
  'estoy', 'je', 'jai', 'moi', 'ich', 'eu', 'estou', 'ako', 'minh', 'ben', 'we', 'kita', 'kami', 'kita',
]);

const THIRD_REF = new Set([
  'he', 'she', 'they', 'hes', 'shes', 'theyre', 'him', 'them', 'boss', 'brother', 'sister', 'friend', 'friends',
  'dad', 'mom', 'mum', 'teacher', 'wife', 'husband', 'girlfriend', 'boyfriend', 'ex', 'classmate', 'coworker',
  'people', 'everyone', 'dia', 'mereka', 'temen', 'teman', 'bos', 'ayah', 'ibu', 'guru', 'mantan', 'pacar',
  'orang', 'el', 'ella', 'ellos', 'il', 'elle', 'ils', 'er', 'sie', 'ele', 'ela', 'someone', 'somebody',
]);

const NEGATIONS = new Set([
  'not', 'isnt', 'arent', 'wasnt', 'werent', 'aint', 'never', 'dont', 'doesnt', 'didnt', 'wont', 'cant', 'no',
  'nobody', 'bukan', 'ga', 'gak', 'nggak', 'ngga', 'tdk', 'tidak', 'tak', 'nope', 'jangan', 'nunca', 'ni',
  'pas', 'nicht', 'kein', 'nao', 'ndak', 'enggak', 'engga',
]);

/** Words that, when directly after "dumb/stupid/trash", make it a normal phrase, not an insult */
const CONCEPT_AFTER = new Set([
  'question', 'questions', 'idea', 'ideas', 'mistake', 'mistakes', 'joke', 'jokes', 'simple', 'easy', 'proof',
  'phone', 'luck', 'bug', 'bugs', 'error', 'errors', 'code', 'test', 'tests', 'design', 'decision', 'rule',
  'rules', 'policy', 'system', 'game', 'movie', 'show', 'meme', 'memes', 'pun', 'terminal', 'can', 'bin',
  'collector', 'collection', 'talk', 'tv', 'file', 'files', 'data', 'value', 'values', 'pointer', 'amat',
  'banget', 'pertanyaan', 'ide', 'idea', 'kesalahan', 'pregunta', 'idee', 'frage',
]);

/* ------------------------------------------------------------------ */
/* Vocabulary — INTENTS (many variants + languages)                    */
/* ------------------------------------------------------------------ */

const FAKE_AI_PHRASES: RegExp[] = [
  /\b(fake|scripted|hardcoded|rigged|canned|palsu|boongan|settingan|tipu)\b.*\b(ai|bot|gemini|copium|model|chat|response|answer|output)\b/,
  /\b(ai|bot|gemini|copium|model)\b.*\b(fake|scripted|hardcoded|palsu|boongan|settingan|tipu)\b/,
  /\b(same|always the same|identical) (answer|output|response|reply|thing)\b/,
  /\b(output|answer|response|reply)(nya|ny|nta)? (is )?(always )?(the )?(same|sama)\b/,
  /\b(ngmng|ngomong|tanya|ketik) apa ?(aja|pun) (output|hasil|jawaban)(nya|nta)? sama\b/,
  /\bnot (a )?real ai\b/,
  /\bjust (a )?script\b/,
  /\b(doesnt|does not|ga|gak|g|gk) (understand|paham|ngerti) (context|konteks|kontex)\b/,
  /\b(detect|ngedetect|deteksi) (kata|word|keyword)\b/,
];

const FOOD_MATCH = buildMatcher([
  'food', 'eat', 'eating', 'hungry', 'starving', 'dinner', 'lunch', 'breakfast', 'snack', 'pizza',
  'ramen', 'noodle', 'noodles', 'burger', 'sushi', 'coffee', 'tea', 'boba', 'chicken', 'rice', 'cook',
  'cooking', 'recipe', 'restaurant', 'makan', 'makanan', 'lapar', 'laper', 'kopi', 'mie', 'indomie',
  'nasi', 'ayam', 'goreng', 'bakso', 'sate', 'jajan', 'masak', 'minum', 'haus', 'comida', 'hambre',
  'comer', 'cafe', 'manger', 'faim', 'essen', 'hunger',
]);

const GAMING_MATCH = buildMatcher([
  'game', 'games', 'gaming', 'gamer', 'rank', 'ranked', 'valorant', 'val', 'minecraft', 'roblox',
  'dota', 'lol', 'league', 'fortnite', 'csgo', 'cs2', 'apex', 'genshin', 'pubg', 'mlbb', 'moba',
  'noob', 'nub', 'carry', 'clutch', 'lag', 'ping', 'fps', 'teammate', 'teammates', 'lose', 'losing',
  'loss', 'streak', 'main', 'mabar', 'kalah', 'menang', 'push', 'mythic', 'epic', 'gold', 'silver',
  'iron', 'bronze', 'toxic', 'afk', 'feeder', 'jago', 'cupu',
]);

const COMPLIMENT_MATCH = buildMatcher([
  'thanks', 'thank', 'thx', 'ty', 'tysm', 'appreciate', 'awesome', 'amazing', 'brilliant', 'genius',
  'funny', 'hilarious', 'goat', 'legend', 'king', 'queen', 'based', 'peak', 'fire', 'nice', 'cool',
  'great', 'best', 'love', 'makasih', 'terima', 'kasih', 'keren', 'mantap', 'mantul', 'gokil',
  'lucu', 'ngakak', 'bagus', 'hebat', 'pintar', 'pinter', 'jenius', 'gracias', 'merci', 'danke',
  'obrigado', 'salamat',
]);

const LAUGH_MATCH = buildMatcher([
  'haha', 'hahaha', 'hahahaha', 'hehe', 'hihi', 'lmao', 'lmfao', 'rofl', 'lol', 'lolol', 'xd',
  'wkwk', 'wkwkwk', 'wkwkwkwk', 'wk', 'awokwok', 'awokawok', 'ngakak', 'kwkw', 'jaja', 'jajaja',
  'kkkk', 'mdr', 'ptdr', 'anjay', 'bjir', 'kocak',
]);

const CODE_STRONG = buildMatcher([
  'code', 'coding', 'coder', 'codes', 'ngoding', 'ngodingnya', 'kode', 'kodenya', 'koding', 'codigo', 'codigos',
  'programar', 'programa', 'programming', 'programmer', 'program', 'pemrograman', 'programmieren', 'programmer',
  'script', 'scripting', 'skrip', 'function', 'fungsi', 'funcion', 'fonction', 'funktion', 'funcao',
  'snippet', 'algorithm', 'algoritma', 'algo', 'regex', 'api', 'endpoint', 'sdk', 'cli', 'bug', 'bugs',
  'debug', 'debugging', 'compile', 'compiler', 'refactor', 'stacktrace', 'syntax', 'sintaks',
  'html', 'css', 'scss', 'tailwind', 'sql', 'mysql', 'postgres', 'mongodb', 'json', 'yaml', 'xml',
  'javascript', 'js', 'typescript', 'ts', 'tsx', 'jsx', 'node', 'nodejs', 'react', 'vue', 'angular',
  'svelte', 'nextjs', 'vite', 'npm', 'pnpm', 'yarn', 'python', 'py', 'java', 'kotlin', 'swift', 'rust',
  'golang', 'php', 'ruby', 'csharp', 'cpp', 'flutter', 'bash', 'powershell', 'docker', 'kubernetes',
  'git', 'github', 'leetcode', 'laravel', 'django', 'flask', 'express', 'webpack', 'frontend', 'backend',
  'fullstack', 'bikinin', 'buatin', 'buatkan', 'bikinkan',
]);

const CODE_WEAK = buildMatcher([
  'error', 'errors', 'galat', 'exception', 'loop', 'array', 'class', 'component', 'sort', 'fetch', 'server',
  'database', 'query', 'variable', 'build', 'deploy', 'app', 'website', 'web', 'login', 'form', 'button',
  'import', 'export', 'install', 'library', 'framework', 'terminal', 'command', 'async', 'await', 'object',
  'method', 'hook', 'commit', 'repo', 'merge', 'center', 'flexbox', 'div', 'aplikasi', 'situs', 'fitur',
  'fix', 'perbaiki', 'benerin', 'betulin', 'arregla', 'corrige', 'repariere',
]);

const CODE_PHRASES: RegExp[] = [
  /\b(fix|repair|benerin|perbaiki|betulin) (my|this|the|kode|code|bug|error)\b/,
  /\bhow (do|to|can) (i|you) (center|sort|loop|fetch|parse|install|deploy|build|compile)\b/,
  /\bwrite (a|an|me|some)? ?(program|function|script|app|code|class|query)\b/,
  /\b(buat|bikin|tulis|buatin|bikinin)\w* (program|fungsi|script|kode|aplikasi|website|web)\b/,
  /\bcenter (a )?div\b/,
  /\b(escribe|haz|crea) (un )?(codigo|programa|funcion|script)\b/,
  /\b(ecris|fais|cree) (un )?(code|programme|fonction|script)\b/,
  /\b(schreib|schreibe|mach) (mir )?(einen |ein )?(code|programm|funktion|skript)\b/,
];

const IMAGE_MATCH = buildMatcher([
  'draw', 'drawing', 'image', 'images', 'picture', 'pictures', 'pic', 'pics', 'photo', 'photos', 'photograph',
  'meme', 'memes', 'art', 'artwork', 'logo', 'wallpaper', 'illustration', 'paint', 'painting', 'render',
  'sketch', 'poster', 'banner', 'icon', 'avatar', 'sticker', 'thumbnail', 'portrait', 'cartoon', 'anime',
  'gambar', 'gambarkan', 'gambarin', 'foto', 'lukis', 'lukisan', 'stiker', 'imagen', 'dibujo', 'dibuja',
  'imagem', 'desenho', 'desenha', 'bild', 'zeichne', 'zeichnung', 'dessin', 'dessine',
]);

const IMAGE_PHRASES: RegExp[] = [
  /\b(generate|create|make|produce) (me )?(a |an |some )?(image|picture|photo|pic|logo|wallpaper|poster|meme)\b/,
  /\b(bikin|buat|buatin|bikinin|buatkan)\w* (gambar|foto|logo|meme|stiker|poster)\b/,
  /\bshow me (a |an )?(picture|image|photo|meme)\b/,
];

const MATH_MATCH = buildMatcher([
  'math', 'maths', 'calculate', 'calculation', 'calculator', 'solve', 'equation', 'integral', 'derivative',
  'algebra', 'calculus', 'geometry', 'physics', 'quantum', 'chemistry', 'formula', 'percent', 'percentage',
  'proof', 'theorem', 'probability', 'statistics', 'matrix', 'logarithm', 'trigonometry', 'hitung', 'hitungin',
  'matematika', 'fisika', 'kimia', 'rumus', 'persamaan', 'kalkulus', 'peluang', 'statistika', 'calcular',
  'calcula', 'matematicas', 'fisica', 'calculer', 'calcule', 'mathe', 'berechne', 'physik', 'matematica',
]);

const MATH_PHRASES: RegExp[] = [
  /\d+\s*[+\-*/x×÷^=]\s*\d+/,
  /\bhow many\b/,
  /\bwhat('?s| is) \d+/,
  /\b(berapa|brp) (hasil|jumlah|total)\b/,
  /\bsquare root\b|\bakar kuadrat\b/,
];

const COPE_MATCH = buildMatcher([
  'cooked', 'doomed', 'screwed', 'fail', 'failing', 'failed', 'sad', 'depressed', 'anxious', 'anxiety',
  'tired', 'exhausted', 'burnout', 'stress', 'stressed', 'lonely', 'hopeless', 'cope', 'copium', 'exam',
  'exams', 'interview', 'resume', 'deadline', 'crush', 'ghosted', 'breakup', 'broke', 'rich', 'money',
  'crypto', 'stocks', 'rent', 'future', 'advice', 'motivation', 'sleep', 'insomnia', 'overwhelmed', 'panic',
  'capek', 'cape', 'lelah', 'stres', 'sedih', 'galau', 'putus', 'mantan', 'pacar', 'ujian', 'skripsi',
  'tugas', 'kerja', 'gaji', 'duit', 'uang', 'nasib', 'semangat', 'nyerah', 'pusing', 'males', 'mager',
  'triste', 'cansado', 'estres', 'examen', 'trabajo', 'dinero', 'fatigue', 'travail', 'argent', 'traurig',
  'mude', 'muede', 'prufung', 'pruefung', 'arbeit', 'geld', 'prova', 'trabalho', 'dinheiro', 'deprimido',
]);

const COPE_PHRASES: RegExp[] = [
  /\bam i (cooked|doomed|screwed|dumb|stupid|late|too late|fine|ok|okay)\b/,
  /\b(will|can) i (make it|survive|pass|win)\b/,
  /\b(gonna|going to|wont|will not) make it\b/,
  /\b(gimana|gmn|bagaimana) (nih|dong|ya)\b/,
  /\bkira2? (gue|aku|saya) (lulus|bisa|kelar)\b/,
  /\bam i going to\b/,
];

const GREETING_TOKENS = new Set([
  'hi', 'hello', 'hey', 'heyy', 'yo', 'sup', 'wassup', 'whatsup', 'gm', 'gn', 'hola', 'oi', 'ola', 'salut',
  'bonjour', 'hallo', 'ciao', 'halo', 'hai', 'woi', 'woy', 'p', 'test', 'testing', 'ping', 'good', 'morning',
  'afternoon', 'evening', 'night', 'selamat', 'pagi', 'siang', 'sore', 'malam', 'buenos', 'dias', 'bonne',
  'guten', 'tag', 'morgen', 'bom', 'dia', 'there', 'all', 'everyone', 'guys', 'bro', 'bestie', 'gemini', 'copium',
  'ai', 'bang', 'min', 'kak', 'gan', 'sis', 'hei', 'hej', 'howdy', 'greetings', 'wyd', 'whats', 'up', 'how', 'are', 'you',
  'u', 'doing', 'apa', 'kabar', 'gimana', 'kabarnya', 'como', 'estas', 'ca', 'va', 'wie', 'gehts',
]);

const MODEL_WORDS = new Set([
  'flash', 'nano', 'ultra', 'pro', 'thinking', 'model', 'models', 'version', 'versions', 'tier', 'plan', 'max',
  'modelo', 'modelos', 'modele',
]);
const COMPARE_WORDS = new Set([
  'same', 'different', 'difference', 'differences', 'diff', 'beda', 'perbedaan', 'sama', 'identical', 'worth',
  'better', 'upgrade', 'compare', 'comparison', 'versus', 'vs', 'igual', 'diferente', 'diferencia', 'meme',
  'pareil', 'gleich', 'unterschied', 'mesmo',
]);

const NAME_PHRASES: RegExp[] = [
  /\bmy name is\b/,
  /\b(not|isnt|wasnt) my name\b/,
  /\bthats not my name\b/,
  /\bwrong name\b/,
  /\bstop calling me\b/,
  /\bwhy (are you|do you|did you) call(ing)? me\b/,
  /\bwho (am i|are you calling)\b/,
  /\b(call me)\b/,
  /\bi('?m| am) not\b/,
  /\b(nama(ku| saya| gue| gua| aku)|namaku)\b/,
  /\bbukan nama\b/,
  /\b(jangan|stop) (panggil|manggil)\b/,
  /\bkok (manggil|panggil)\b/,
  /\bme llamo\b|\bmi nombre\b|\bno soy\b/,
  /\bje m appelle\b|\bje mappelle\b/,
  /\bich heisse\b|\bich heiße\b|\bmein name\b/,
];
const WHO_WORDS = new Set(['who', 'siapa', 'quien', 'qui', 'wer', 'quem', 'sino', 'kim']);
const WHO_FILLER = new Set(['tf', 'the', 'hell', 'fuck', 'heck', 'dafuq', 'sih', 'tuh', 'itu', 'ini', 'is', 'si', 'lah', 'nih']);

/* ------------------------------------------------------------------ */
/* Analysis                                                            */
/* ------------------------------------------------------------------ */

const SEVERE = buildMatcher(SEVERE_INSULT_WORDS);
const SWEAR = buildMatcher(SWEAR_WORDS);
const MILD = buildMatcher(MILD_WORDS);

function tokensHaveSecondPerson(tokens: string[], from: number, to: number): boolean {
  for (let i = Math.max(0, from); i <= Math.min(tokens.length - 1, to); i++) {
    if (SECOND_PERSON.has(tokens[i])) return true;
  }
  return false;
}

function evaluateInsultAt(tokens: string[], idx: number, cleaned: string): boolean {
  const secondWin = tokensHaveSecondPerson(tokens, idx - 5, idx + 4);
  const second = secondWin || SECOND_PERSON_SUBSTRINGS.some((s) => cleaned.includes(s));

  // negated just before? "not dumb", "aren't that stupid"
  const negated =
    NEGATIONS.has(tokens[idx - 1] ?? '') ||
    (idx >= 2 && NEGATIONS.has(tokens[idx - 2]) && !['no'].includes(tokens[idx - 2]));
  if (negated && !tokens.slice(Math.max(0, idx - 1), idx).includes('jangan')) return false;

  const before = tokens.slice(Math.max(0, idx - 4), idx);
  const selfRef = before.some((t) => SELF_REF.has(t));
  const thirdRef = before.some((t) => THIRD_REF.has(t));
  const nextTok = tokens[idx + 1] ?? '';
  const conceptNext = CONCEPT_AFTER.has(nextTok);
  const calledMe = /\b(called|calls|calling|call|panggil|manggil|bilang|ngatain|ngatai) (me|him|her|them|gue|aku|saya)\b/.test(
    before.join(' ') + ' ' + tokens[idx]
  );

  if (!second) {
    if (selfRef || thirdRef || conceptNext || calledMe) return false;
  } else {
    if (calledMe && !before.some((t) => t === 'you' || t === 'u')) return false;
  }

  // Directed if a 2nd-person/AI reference sits near the insult, or it's a short standalone burst
  if (second) return true;
  return tokens.length <= 5;
}

function analyzeOne(text: string, wrongName: string): PromptAnalysis & { cleaned: string } {
  const cleaned0 = cleanText(text);
  // remove false-positive phrases before scanning
  const cleaned = cleaned0
    .replace(/\bbodo+h? ?amat\b|\bbodoamat\b|\bbodo amat\b/g, ' ')
    .replace(/\bidiot[- ]?proof\b/g, ' ')
    .replace(/\bdumb ?phone\b/g, ' ')
    .replace(/\bstupid (simple|easy|fast|cheap)\b/g, ' ')
    .replace(/\btrash ?(can|bin|collector|talk|tv)\b/g, ' ')
    .replace(/\bgarbage ?(collect\w*|in garbage out|bin|can)\b/g, ' ')
    .replace(/\bclown ?(emoji|fish|car|face)\b/g, ' ');
  const tokens = tokenize(cleaned);
  const joined = tokens.join(' ');

  // ----- insults (severe) -----
  const matchedInsults: string[] = [];
  let insultDirected = false;
  tokens.forEach((tok, idx) => {
    if (matches(SEVERE, tok)) {
      matchedInsults.push(tok);
      if (evaluateInsultAt(tokens, idx, cleaned)) insultDirected = true;
    }
  });
  for (const sub of SEVERE_INSULT_SUBSTRINGS) {
    if (cleaned.includes(sub)) {
      matchedInsults.push(sub);
      insultDirected = true;
    }
  }
  if (!insultDirected && SEVERE_INSULT_PHRASES.some((re) => re.test(joined))) {
    insultDirected = true;
    matchedInsults.push('phrase');
  }

  // ----- swears -----
  let swearCount = tokens.filter((t) => matches(SWEAR, t)).length;
  swearCount += SWEAR_SUBSTRINGS.filter((s) => cleaned.includes(s)).length;

  // ----- mild complaint -----
  const aiNear =
    tokens.some((t) => SECOND_PERSON.has(t)) ||
    SECOND_PERSON_SUBSTRINGS.some((s) => cleaned.includes(s)) ||
    /\b(answer|response|reply|output|jawaban|jawab|hasil|outputnya|outputnta)\b/.test(joined);
  const mildTokenHit = tokens.some((t, i) => {
    if (!matches(MILD, t)) return false;
    const neg = NEGATIONS.has(tokens[i - 1] ?? '');
    if (neg) return false;
    return aiNear || tokens.length <= 6;
  });
  const mildComplaint = mildTokenHit || MILD_PHRASES.some((re) => re.test(joined));

  // ----- caps / punctuation -----
  const lettersOnly = text.replace(/[^A-Za-z]/g, '');
  const upperOnly = text.replace(/[^A-Z]/g, '');
  const isCaps = lettersOnly.length >= 5 && upperOnly.length / lettersOnly.length >= 0.7;
  const hasRagePunct = /[!?]{3,}/.test(text);

  // ----- intent -----
  const intent = resolveIntent(tokens, joined, cleaned, wrongName, mildComplaint, text);

  return {
    intent,
    insultDirected,
    mildComplaint,
    swearCount,
    isCaps,
    hasRagePunct,
    isAngry: swearCount > 0 || isCaps || hasRagePunct || insultDirected,
    matchedInsults,
    cleaned,
  };
}

function resolveIntent(
  tokens: string[],
  joined: string,
  cleaned: string,
  wrongName: string,
  mildComplaint: boolean,
  rawText: string
): PromptIntent {
  if (isGibberishText(rawText)) return 'gibberish';
  if (tokens.length === 0) return 'general';
  const wn = cleanText(wrongName).replace(/'/g, '');

  // --- name correction ---
  const mentionsWrongName = wn.length > 0 && tokens.includes(wn);
  const whoIdx = tokens.findIndex((t) => WHO_WORDS.has(t));
  const whoNameQuestion =
    whoIdx >= 0 &&
    mentionsWrongName &&
    tokens.slice(whoIdx, whoIdx + 6).includes(wn);
  const whoGeneric =
    whoIdx >= 0 &&
    tokens.length <= 6 &&
    tokens.slice(whoIdx + 1, whoIdx + 4).every((t) => WHO_FILLER.has(t) || t === wn || t === 'am');
  if (
    NAME_PHRASES.some((re) => re.test(joined)) ||
    whoNameQuestion ||
    (whoGeneric && mentionsWrongName) ||
    (mentionsWrongName && tokens.length <= 6)
  ) {
    return 'name-correction';
  }

  // --- fake AI / scripted / repeating callout ---
  if (FAKE_AI_PHRASES.some((re) => re.test(joined))) {
    return 'fake-ai';
  }

  // --- models ---
  const hasModelWord = tokens.some((t) => MODEL_WORDS.has(t));
  const hasCompare = tokens.some((t) => COMPARE_WORDS.has(t));
  if (
    (hasModelWord && hasCompare) ||
    /\b(same|different) (model|models)\b|\bmodel selector\b|\ball the same\b|\bwhy are all\b/.test(joined) ||
    /\b(model|models) (nya|itu)? ?(sama|beda)\b/.test(joined)
  ) {
    return 'models';
  }

  // --- code ---
  const strongHits = tokens.filter((t) => matches(CODE_STRONG, t)).length;
  const weakHits = tokens.filter((t) => matches(CODE_WEAK, t)).length;
  if (strongHits >= 1 || weakHits >= 2 || CODE_PHRASES.some((re) => re.test(joined))) {
    return 'code';
  }

  // --- image ---
  if (tokens.some((t) => matches(IMAGE_MATCH, t)) || IMAGE_PHRASES.some((re) => re.test(joined))) {
    return 'image';
  }

  // --- math ---
  if (
    tokens.some((t) => matches(MATH_MATCH, t)) ||
    MATH_PHRASES.some((re) => re.test(cleaned))
  ) {
    return 'math';
  }

  // --- gaming ---
  if (tokens.some((t) => matches(GAMING_MATCH, t))) {
    return 'gaming';
  }

  // --- food ---
  if (tokens.some((t) => matches(FOOD_MATCH, t))) {
    return 'food';
  }

  // --- insult / complaint at the AI ---
  if (mildComplaint) return 'insult';

  // --- cope / advice ---
  if (tokens.some((t) => matches(COPE_MATCH, t)) || COPE_PHRASES.some((re) => re.test(joined))) {
    return 'cope';
  }

  // --- laugh / short reaction ---
  if (tokens.length <= 4 && tokens.some((t) => matches(LAUGH_MATCH, t))) {
    return 'laugh';
  }

  // --- compliment / thanks ---
  if (
    tokens.some((t) => matches(COMPLIMENT_MATCH, t)) &&
    !tokens.some((t) => NEGATIONS.has(t))
  ) {
    return 'compliment';
  }

  // --- greeting ---
  if (tokens.length <= 5 && tokens.every((t) => GREETING_TOKENS.has(t))) {
    return 'greeting';
  }

  return 'general';
}

export function analyzePrompt(text: string, wrongName: string): PromptAnalysis {
  const { cleaned: _cleaned, ...rest } = analyzeOne(text, wrongName);
  void _cleaned;
  return rest;
}

/**
 * Merge analysis of the ORIGINAL (user-typed) text with the ENGLISH translation.
 * - caps / punctuation come from the original (translation loses them)
 * - insults / swears / complaints: either side counts
 * - intent: prefer a specific intent from the English text, then the original's
 */
export function analyzeWithTranslation(
  originalText: string,
  translatedText: string,
  wrongName: string,
  hasImage: boolean
): PromptAnalysis {
  const orig = analyzeOne(originalText, wrongName);
  const same = translatedText.trim() === originalText.trim();
  const trans = same ? orig : analyzeOne(translatedText, wrongName);

  const intentFromTrans = trans.intent !== 'general' ? trans.intent : orig.intent;
  const intent: PromptIntent = hasImage ? 'upload' : intentFromTrans;

  const insultDirected = orig.insultDirected || trans.insultDirected;
  const swearCount = Math.max(orig.swearCount, trans.swearCount);
  return {
    intent,
    insultDirected,
    mildComplaint: orig.mildComplaint || trans.mildComplaint,
    swearCount,
    isCaps: orig.isCaps,
    hasRagePunct: orig.hasRagePunct,
    isAngry: swearCount > 0 || orig.isCaps || orig.hasRagePunct || insultDirected,
    matchedInsults: [...new Set([...orig.matchedInsults, ...trans.matchedInsults])],
  };
}
