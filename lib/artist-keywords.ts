/**
 * 艺人关键词检测
 *
 * KIE API 不允许在 prompt/tags 中引用特定艺人名称。
 * 这里维护一个常见被拦截的艺人列表，前端提交前做友好提示。
 *
 * 注意：这个列表不可能覆盖所有，KIE 有自己的检测逻辑。
 * 前端提示的目的是让用户提前知道可能失败，而不是完全拦截。
 */

// 从实际失败数据中收集的被拦截艺人
const KNOWN_ARTISTS = [
  // 流行
  'taylor swift', 'drake', 'ed sheeran', 'billie eilish', 'olivia rodrigo',
  'ariana grande', 'justin bieber', 'the weeknd', 'bad bunny', 'harry styles',
  'dua lipa', 'adele', 'bruno mars', 'rihanna', 'beyoncé', 'beyonce',
  'lady gaga', 'kanye west', 'jay-z', 'eminem', 'post malone',
  'travis scott', 'kendrick lamar', 'doja cat', 'miley cyrus',
  'shakira', 'j balvin', 'rosalía', 'karol g', 'tame impala',

  // 摇滚/另类
  'radiohead', 'coldplay', 'nirvana', 'queen', 'pink floyd',
  'led zeppelin', 'metallica', 'linkin park', 'green day', 'red hot chili peppers',
  'foo fighters', 'arctic monkeys', 'oasis', 'blur', 'muse',

  // 说唱/Hip-Hop
  'tupac', 'biggie', 'the notorious b.i.g.', 'snoop dogg',
  'ice cube', 'dr. dre', '50 cent', 'lil wayne', 'nicki minaj',
  'cardi b', 'megan thee stallion', 'lil nas x', 'juice wrld',
  'pop smoke', 'xxx', 'xxx tentacion', 'lil uzi vert', 'playboi carti',

  // K-pop
  'bts', 'blackpink', 'twice', 'stray kids', 'nct',
  'aespa', 'newjeans', 'seventeen', 'exo', 'psy',

  // 从实际失败数据中提取的
  'skank', 'bebe', 'lyly', 'zaho', 'ivanna', 'belo', 'mehriban',
  'martin garrix', 'yama', 'metan', 'lil mosey', 'congregar',
  'mikolas josef', 'shawn mendes', 'camila cabello', 'charlie puth',
  'imagine dragons', 'maroon 5', 'onerepublic', 'sia',
];

/**
 * 检测文本中是否包含艺人名称
 * @returns 匹配到的艺人名数组（空数组表示没有匹配）
 */
export function detectArtistNames(text: string): string[] {
  if (!text) return [];

  const lower = text.toLowerCase();
  const found: string[] = [];

  for (const artist of KNOWN_ARTISTS) {
    if (lower.includes(artist)) {
      found.push(artist);
    }
  }

  return found;
}

/**
 * 检测文本是否可能包含侵权歌词（检测常见歌词模式）
 * 这是一个非常简单的检测，KIE 有更全面的机制
 */
export function detectCopyrightedLyrics(text: string): boolean {
  if (!text) return false;

  const lower = text.toLowerCase();
  // 检测常见的歌词结构标记（表明这是现有歌曲的歌词）
  const copyrightPatterns = [
    /\[verse\]/i, /\[chorus\]/i, /\[bridge\]/i, /\[intro\]/i, /\[outro\]/i,
    /\[pre-chorus\]/i, /\[hook\]/i, /\[verse 1\]/i, /\[verse 2\]/i,
  ];

  // 如果有歌曲结构标记，不一定是侵权的
  // 但如果有以下模式，表明可能是现有歌曲
  const suspiciousPatterns = [
    /lyrics from/i, /written by/i, /copyright/i, /©/i, /℗/i,
  ];

  for (const pattern of suspiciousPatterns) {
    if (pattern.test(lower)) return true;
  }

  return false;
}
