import { ModuleId } from '../types/curriculum';

/**
 * V2.2.1-Family：六世界角色资源系统
 *
 * 公开仓库只包含原创 SVG 角色（FamilyCharacter.tsx），不提交任何第三方官方卡通图片、
 * 截图或原声音频。家长自备的合法家庭素材可放入 `public/family-assets/<world>/`
 * （已写入 .gitignore，仅本机使用），并通过 URL `?familySkins=1` 或 localStorage
 * `math_adventure_island_family_skins_v1=1` 开启；缺失或加载失败时无缝回退原创 SVG。
 */

export type CharacterMood = 'idle' | 'happy' | 'surprised' | 'celebrate' | 'think';

export type CharacterArt =
  | 'pig'
  | 'music-sprite'
  | 'rescue-pup'
  | 'magic-cat'
  | 'magic-bunny'
  | 'cat'
  | 'mouse'
  | 'dragon'
  | 'griffin'
  | 'ninefox'
  | 'kunpeng'
  | 'dangkang'
  | 'bifang'
  | 'centaur'
  | 'squirrel'
  | 'sleipnir'
  | 'sphinx'
  | 'scarab'
  | 'kappa'
  | 'nessie'
  | 'mermaid';

export interface CharacterAsset {
  id: string;
  name: string;
  art: CharacterArt;
  role: string;
  /** 原创 SVG 主色与辅助色 */
  color: string;
  secondary: string;
  accent: string;
  accessory?: 'glasses' | 'bow' | 'cap' | 'helmet' | 'medal' | 'scarf' | 'crown' | 'star';
  /** 角色在场景中的默认台词 */
  line: string;
  /** 可选本地家庭皮肤路径（公开仓库默认不存在，走原创 SVG；开启 familySkins 时尝试加载） */
  portrait: string;
  idle: string;
  happy: string;
  surprised: string;
  celebrate: string;
}

export type WorldScene = 'number' | 'pattern' | 'logic' | 'space' | 'life' | 'shanhai';

export interface WorldInteraction {
  label: string;
  mood: CharacterMood;
  line: string;
}

export interface FamilyWorld {
  id: ModuleId;
  themeName: string;
  englishName: string;
  scene: WorldScene;
  /** 本地家庭素材目录（gitignore），仅作本地覆盖钩子 */
  customSkinDir: string;
  characters: CharacterAsset[];
  interactions: WorldInteraction[];
}

type CharacterSeed = Omit<
  CharacterAsset,
  'portrait' | 'idle' | 'happy' | 'surprised' | 'celebrate'
>;

function defineCharacter(worldId: ModuleId, seed: CharacterSeed): CharacterAsset {
  // 使用相对路径，确保 GitHub Pages 子路径（/gux/）部署时也能命中 /gux/family-assets/...
  const base = `./family-assets/${worldId}/${seed.id}`;
  return {
    ...seed,
    portrait: `${base}.webp`,
    idle: `${base}-idle.webp`,
    happy: `${base}-happy.webp`,
    surprised: `${base}-surprised.webp`,
    celebrate: `${base}-celebrate.webp`
  };
}

function defineWorld(
  world: Omit<FamilyWorld, 'customSkinDir' | 'characters'> & { characters: CharacterSeed[] }
): FamilyWorld {
  return {
    ...world,
    customSkinDir: `./family-assets/${world.id}/`,
    characters: world.characters.map((c) => defineCharacter(world.id, c))
  };
}

export const FAMILY_WORLDS: Record<ModuleId, FamilyWorld> = {
  number: defineWorld({
    id: 'number',
    themeName: '小粉猪家庭数字王国',
    englishName: 'Little Pig Family Number Kingdom',
    scene: 'number',
    characters: [
      {
        id: 'pig-dad',
        name: '猪爸爸',
        art: 'pig',
        role: '数字王国的大厨师',
        color: '#f7a8bd',
        secondary: '#6c9df5',
        accent: '#ffd166',
        accessory: 'glasses',
        line: '欢迎来到数字王国！我们先把点心摆整齐，再一起数一数吧。'
      },
      {
        id: 'pig-mom',
        name: '猪妈妈',
        art: 'pig',
        role: '爱分点心的故事妈妈',
        color: '#ffb7c9',
        secondary: '#f28a6f',
        accent: '#ffe08a',
        accessory: 'bow',
        line: '分点心的时候，每个人一样多，大家都会笑眯眯哦！'
      },
      {
        id: 'pig-kid',
        name: '小猪宝宝',
        art: 'pig',
        role: '爱问为什么的小帮手',
        color: '#ffc4d3',
        secondary: '#7bc6a4',
        accent: '#ff9f68',
        accessory: 'cap',
        line: '我来数！一、二、三……原来数字就藏在生活里呀！'
      }
    ],
    interactions: [
      { label: '一起数数', mood: 'happy', line: '一、二、三！用手指点一点，数字就不会跑丢啦。' },
      { label: '分点心', mood: 'think', line: '先想一想一共有几块，再一块一块放到盘子里吧。' },
      { label: '击掌庆祝', mood: 'celebrate', line: '太棒啦！你把数字王国点亮啦，来击个掌！' }
    ]
  }),
  pattern: defineWorld({
    id: 'pattern',
    themeName: '节奏精灵音乐森林',
    englishName: 'Music Sprite Pattern Forest',
    scene: 'pattern',
    characters: [
      {
        id: 'music-green',
        name: '哆哆',
        art: 'music-sprite',
        role: '绿色节拍精灵',
        color: '#77c66e',
        secondary: '#f7f3c6',
        accent: '#ffd166',
        accessory: 'star',
        line: '听！森林里藏着一段小节奏：叮、咚、叮、咚……下一个是谁呀？'
      },
      {
        id: 'music-pink',
        name: '咪咪',
        art: 'music-sprite',
        role: '粉色旋律精灵',
        color: '#f28fb1',
        secondary: '#fff0f5',
        accent: '#ffe08a',
        accessory: 'bow',
        line: '我先唱第一拍，你接第二拍，我们就能拼出完整的旋律！'
      },
      {
        id: 'music-blue',
        name: '索索',
        art: 'music-sprite',
        role: '蓝色鼓点精灵',
        color: '#6ea8e8',
        secondary: '#eaf4ff',
        accent: '#ffcf5c',
        accessory: 'cap',
        line: '跟着节拍轻轻拍手，规律就会自己跳出来啦！'
      }
    ],
    interactions: [
      { label: '打节拍', mood: 'happy', line: '拍一拍手：哒、哒、哒哒！你听见重复的规律了吗？' },
      { label: '想一想', mood: 'think', line: '先看前面重复的一组是什么，再猜后面的格子。' },
      { label: '森林合奏', mood: 'celebrate', line: '哇！整片森林都在为你的规律鼓掌，太动听啦！' }
    ]
  }),
  logic: defineWorld({
    id: 'logic',
    themeName: '救援小队逻辑城堡',
    englishName: 'Rescue Pups Logic Castle',
    scene: 'logic',
    characters: [
      {
        id: 'rescue-leader',
        name: '阿勇队长',
        art: 'rescue-pup',
        role: '救援小队队长',
        color: '#7c8ee8',
        secondary: '#ffd166',
        accent: '#e86666',
        accessory: 'helmet',
        line: '救援任务开始！先把每一条线索听清楚，再决定第一步。'
      },
      {
        id: 'rescue-medic',
        name: '暖暖',
        art: 'rescue-pup',
        role: '温柔的小队医生',
        color: '#f39aa8',
        secondary: '#fff4d6',
        accent: '#6cc5a1',
        accessory: 'medal',
        line: '别着急，一条线索一条线索来，答案会越来越清楚。'
      },
      {
        id: 'rescue-tech',
        name: '小机灵',
        art: 'rescue-pup',
        role: '爱动脑筋的工程员',
        color: '#f3b45c',
        secondary: '#eaf4ff',
        accent: '#6c9df5',
        accessory: 'scarf',
        line: '如果这个不对，那一定在剩下的里面！排除法真好用。'
      }
    ],
    interactions: [
      { label: '领取任务', mood: 'happy', line: '救援小队集合完毕！准备好了吗？我们一起出发！' },
      { label: '分析线索', mood: 'think', line: '先排除不可能的，再找唯一剩下的那个答案。' },
      { label: '任务完成', mood: 'celebrate', line: '任务圆满完成！逻辑城堡的旗帜为你升起来啦！' }
    ]
  }),
  space: defineWorld({
    id: 'space',
    themeName: '奇妙道具空间迷宫',
    englishName: 'Magic Gadget Space Maze',
    scene: 'space',
    characters: [
      {
        id: 'magic-cat',
        name: '星蓝机器猫',
        art: 'magic-cat',
        role: '百宝道具管理员',
        color: '#5c9ee8',
        secondary: '#ffffff',
        accent: '#ffd166',
        accessory: 'star',
        line: '欢迎来到空间迷宫！我的星蓝口袋里有好多奇妙道具等着你。'
      },
      {
        id: 'magic-bunny',
        name: '跳跳兔',
        art: 'magic-bunny',
        role: '方向与旋转向导',
        color: '#f7f3ee',
        secondary: '#f3a6ba',
        accent: '#8aa8f5',
        accessory: 'cap',
        line: '转一转、看一看，换个方向，图形就对上啦！'
      }
    ],
    interactions: [
      { label: '拿出道具', mood: 'happy', line: '叮当！奇妙道具准备好啦，选一个顺手的办法试试看。' },
      { label: '辨认方向', mood: 'think', line: '先找自己的位置，再看目标在哪个方向。' },
      { label: '打开任意门', mood: 'celebrate', line: '太厉害了！空间迷宫的通路被你打开啦！' }
    ]
  }),
  life: defineWorld({
    id: 'life',
    themeName: '猫和老鼠欢乐世界',
    englishName: 'Happy Cat & Mouse World',
    scene: 'life',
    characters: [
      {
        id: 'jerry',
        name: '杰瑞',
        art: 'mouse',
        role: '机灵的小老鼠',
        color: '#c98b54',
        secondary: '#f7e3c4',
        accent: '#ffd166',
        accessory: 'star',
        line: '嘿嘿，厨房里有香喷喷的奶酪！我们一起数清楚、分明白，再安全回洞吧。'
      },
      {
        id: 'tom',
        name: '汤姆',
        art: 'cat',
        role: '爱在门口守着的猫',
        color: '#8b9db8',
        secondary: '#f6efe4',
        accent: '#f28b82',
        accessory: 'scarf',
        line: '呜呼！我看到有动静啦——不过别担心，这是一场欢乐的追逐游戏！'
      }
    ],
    interactions: [
      { label: '寻找奶酪', mood: 'happy', line: '厨房的奶酪香喷喷！记得先观察汤姆看向哪一边再出发。' },
      { label: '躲一躲', mood: 'think', line: '纸箱能挡住视线，香奶酪能引开注意，两个都是好办法！' },
      { label: '欢乐大胜利', mood: 'celebrate', line: '耶！杰瑞带着奶酪安全回洞啦，汤姆只好挠挠头！' }
    ]
  }),
  shanhai: defineWorld({
    id: 'shanhai',
    themeName: '万国山海经',
    englishName: 'World Bestiary',
    scene: 'shanhai',
    characters: [
      {
        id: 'dragon-guide',
        name: '小龙向导',
        art: 'dragon',
        role: '山海图鉴向导',
        color: '#69c4ad',
        secondary: '#fff3d6',
        accent: '#f2b65a',
        accessory: 'crown',
        line: '欢迎来到万国山海经！这里住着来自中国和世界各地的神奇异兽，我们一起观察它们吧。'
      },
      {
        id: 'griffin',
        name: '狮鹫',
        art: 'griffin',
        role: '狮身鹰翼的守门兽',
        color: '#d8a45b',
        secondary: '#fff0c9',
        accent: '#6c9df5',
        line: '我有狮子的身体和鹰的翅膀，观察我的时候要看清每个部分哦！'
      },
      {
        id: 'ninefox',
        name: '九尾狐',
        art: 'ninefox',
        role: '宝石规律守护者',
        color: '#f19a62',
        secondary: '#fff4e6',
        accent: '#e86666',
        line: '我的九条尾巴上串着宝石项链，你能发现它们排队的秘密吗？'
      },
      {
        id: 'centaur',
        name: '半人马',
        art: 'centaur',
        role: '希腊运动会上的奔跑者',
        color: '#c98b54',
        secondary: '#f7e3c4',
        accent: '#6c9df5',
        line: '我的四条腿跑得快，两条手臂会数数；一起算算接力赛的步数吧！'
      },
      {
        id: 'squirrel',
        name: '世界树松鼠',
        art: 'squirrel',
        role: '北欧世界树的送信员',
        color: '#b97a4a',
        secondary: '#ffe9c7',
        accent: '#7bc66a',
        line: '我沿着世界树的枝干送信，每一层都要数清楚，可别漏掉哦。'
      },
      {
        id: 'sleipnir',
        name: '八足马',
        art: 'sleipnir',
        role: '北欧神话里的八条腿骏马',
        color: '#7d8fa8',
        secondary: '#eef3f8',
        accent: '#ffd166',
        line: '我有八条腿，走一步能留下好多脚印；帮我算算一共走了几步吧。'
      },
      {
        id: 'sphinx',
        name: '狮身人面像',
        art: 'sphinx',
        role: '埃及金字塔前的守门者',
        color: '#d9a05b',
        secondary: '#ffe9b8',
        accent: '#5f9fe0',
        line: '我守在金字塔前，喜欢用排队和分类的谜题考考路过的小探险家。'
      },
      {
        id: 'scarab',
        name: '圣甲虫',
        art: 'scarab',
        role: '埃及太阳路上推球的小甲虫',
        color: '#4f8f7a',
        secondary: '#d9f2e6',
        accent: '#f2b65a',
        line: '我推着太阳球一步一步走，滚过的格子都要数一数。'
      },
      {
        id: 'kappa',
        name: '河童',
        art: 'kappa',
        role: '日本河边爱数黄瓜的小妖怪',
        color: '#6cc5a1',
        secondary: '#e8fff6',
        accent: '#f28b82',
        line: '我最喜欢数黄瓜啦！不过要按大小排好队，再分给大家。'
      },
      {
        id: 'nessie',
        name: '尼斯湖水怪',
        art: 'nessie',
        role: '世界传说海域的长颈朋友',
        color: '#5f9fb8',
        secondary: '#dff5fb',
        accent: '#7bc66a',
        line: '我从湖面探出长脖子，水波一圈一圈散开；你能看出第几圈最大吗？'
      },
      {
        id: 'mermaid',
        name: '美人鱼',
        art: 'mermaid',
        role: '世界传说海域的珍珠收集者',
        color: '#f19ab5',
        secondary: '#ffe8f0',
        accent: '#6c9df5',
        line: '我收集了好多珍珠，要平均分给海里的朋友；帮我算算每份几颗吧。'
      }
    ],
    interactions: [
      { label: '翻开图鉴', mood: 'happy', line: '图鉴翻开啦！比一比特征，分分类，每个奇兽都有小秘密。' },
      { label: '观察推理', mood: 'think', line: '先看它长什么样，再想想它属于哪一类、该排在哪里。' },
      { label: '图鉴点亮', mood: 'celebrate', line: '太棒啦！新的奇兽图鉴被你点亮了，山海世界又热闹了一分！' }
    ]
  })
};

/** 供测试/调试与本地素材开关使用：默认关闭，避免公开站点发出 404 请求 */
export function familySkinsEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('familySkins') === '1') return true;
    return window.localStorage.getItem('math_adventure_island_family_skins_v1') === '1';
  } catch {
    return false;
  }
}

export function getFamilyWorld(moduleId: ModuleId): FamilyWorld {
  return FAMILY_WORLDS[moduleId] || FAMILY_WORLDS.number;
}

export function getWorldLeadCharacter(moduleId: ModuleId): CharacterAsset {
  return getFamilyWorld(moduleId).characters[0];
}

export function getCharacterById(moduleId: ModuleId, characterId: string): CharacterAsset | null {
  return getFamilyWorld(moduleId).characters.find((c) => c.id === characterId) || null;
}

/**
 * V2.3.3：万国山海经 10 节世界神话课的专属陪伴角色。
 * 不再全部回退到小龙向导，也让家长能在工作室里给这些角色导入家庭照片。
 */
export const MYTH_COMPANION_IDS: Record<string, string> = {
  GR01: 'centaur',
  GR02: 'griffin',
  NR01: 'squirrel',
  NR02: 'sleipnir',
  EG01: 'sphinx',
  EG02: 'scarab',
  JP01: 'ninefox',
  JP02: 'kappa',
  WS01: 'nessie',
  WS02: 'mermaid'
};

/**
 * 课程专属陪伴角色：山海经按课题切换奇兽，猫鼠世界按关卡切换汤姆/杰瑞，
 * 其余世界使用各世界主角色（第一个角色）。
 */
export function getLessonCompanion(moduleId: ModuleId, lessonId: string): CharacterAsset {
  const world = getFamilyWorld(moduleId);
  if (moduleId === 'shanhai') {
    const mythId = MYTH_COMPANION_IDS[lessonId.slice(0, 4)];
    if (mythId) {
      return getCharacterById('shanhai', mythId) || world.characters[0];
    }
    const extraArt: Record<string, CharacterAsset> = {
      SH01: defineCharacter('shanhai', {
        id: 'griffin',
        name: '狮鹫',
        art: 'griffin',
        role: '狮身鹰翼的守门兽',
        color: '#d8a45b',
        secondary: '#fff0c9',
        accent: '#6c9df5',
        line: '我有狮子的身体和鹰的翅膀，观察我的时候要看清每个部分哦！'
      }),
      SH03: defineCharacter('shanhai', {
        id: 'kunpeng',
        name: '鲲鹏',
        art: 'kunpeng',
        role: '乘风翱翔的天空巨兽',
        color: '#5f9fe0',
        secondary: '#eaf7ff',
        accent: '#ffd166',
        line: '当我展开翅膀，天空就是我的探险地图！'
      }),
      SH04: defineCharacter('shanhai', {
        id: 'dangkang',
        name: '当康',
        art: 'dangkang',
        role: '带来丰收的瑞兽',
        color: '#d9a05b',
        secondary: '#fff2cf',
        accent: '#7bc66a',
        line: '丰收的季节到啦！谷穗要数清楚，也要分得公平哦。'
      }),
      SH05: defineCharacter('shanhai', {
        id: 'bifang',
        name: '毕方',
        art: 'bifang',
        role: '独脚火羽神鸟',
        color: '#ef7b5e',
        secondary: '#fff0d6',
        accent: '#ffd166',
        line: '我守着宝石阵的线索，仔细排除就能找到答案！'
      })
    };
    const prefix = lessonId.slice(0, 4);
    if (extraArt[prefix]) return extraArt[prefix];
    if (prefix === 'SH02') return getCharacterById('shanhai', 'ninefox') || world.characters[0];
    return world.characters[0];
  }
  if (moduleId === 'life') {
    const jerry = getCharacterById('life', 'jerry') || world.characters[0];
    const tom = getCharacterById('life', 'tom') || world.characters[0];
    if (lessonId.startsWith('TJ02') || lessonId.startsWith('TJ05')) return tom;
    return jerry;
  }
  return world.characters[0];
}