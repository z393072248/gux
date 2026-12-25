#!/usr/bin/env node
/**
 * V2.4.1 英语奇遇岛课程生成器。
 *
 * 作用：
 * - 保留 EN01 手工课程与全部旧音频 ID，保证旧存档、旧测试和旧链接不断；
 * - 用同一套六种游戏机制生成 EN02–EN12；
 * - 按“文本去重”分配音频 ID，同一句英文只生成一条 MP3；
 * - 只写 src/data/englishIsland/levels.json 与 audioManifest.json。
 *
 * 运行：node scripts/build_english_curriculum.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const LEVELS_PATH = path.join(ROOT, 'src/data/englishIsland/levels.json');
const MANIFEST_PATH = path.join(ROOT, 'src/data/englishIsland/audioManifest.json');

const oldLevels = JSON.parse(fs.readFileSync(LEVELS_PATH, 'utf8'));
const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
const en01 = oldLevels.find((level) => level.id === 'EN01');
const oldById = new Map(oldLevels.map((level) => [level.id, level]));

if (!en01) throw new Error('EN01 不存在，拒绝覆盖课程');

const entries = [...manifest.entries];
const usedIds = new Set(entries.map((entry) => entry.id));
const textToEntry = new Map();
for (const entry of entries) textToEntry.set(entry.text.trim().toLowerCase(), entry);

function slug(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 46) || 'line';
}

/** 同一句英文复用同一条音频；避免 12 关重复生成几百条相同语音。 */
function audio(text, category = 'dialogue') {
  const key = text.trim().toLowerCase();
  const old = textToEntry.get(key);
  if (old) return old.id;

  const base = `p_${slug(text)}`;
  let id = base;
  let n = 2;
  while (usedIds.has(id)) id = `${base}_${n++}`;
  const entry = {
    id,
    src: `./audio/en-island/phrases/${id}.mp3`,
    text,
    voiceId: 'ana',
    category
  };
  entries.push(entry);
  usedIds.add(id);
  textToEntry.set(key, entry);
  return id;
}

function option(roundId, key, label, emoji, text, correct = false) {
  return {
    id: key,
    label,
    emoji,
    audioId: audio(text),
    ...(correct ? { isCorrect: true } : {})
  };
}

function rounds(levelId, gameNo, specs) {
  return specs.map((spec, index) => {
    const roundId = `${levelId}-G${gameNo}-R${index + 1}`;
    return {
      id: roundId,
      audioId: audio(spec.line),
      lineText: spec.line,
      speakerId: spec.speaker,
      options: spec.options.map((item) => option(roundId, ...item))
    };
  });
}

function games(levelId, spec) {
  return [
    {
      id: `${levelId}-G1`,
      type: 'listen-find',
      title: 'Listen & Find',
      instructionAudioId: 'en_instruction_listen_find',
      successAudioId: 'en_feedback_great_listening',
      retryAudioId: 'en_feedback_try_again',
      rounds: rounds(levelId, 1, spec.listen)
    },
    {
      id: `${levelId}-G2`,
      type: 'watch-do',
      title: 'Watch & Do',
      instructionAudioId: 'en_instruction_watch_do',
      successAudioId: 'en_feedback_great_listening',
      retryAudioId: 'en_feedback_try_again',
      rounds: rounds(levelId, 2, spec.watch)
    },
    {
      id: `${levelId}-G3`,
      type: 'choose-reply',
      title: 'Choose Your Reply',
      instructionAudioId: 'en_instruction_choose_reply',
      successAudioId: 'en_feedback_nice_choice',
      retryAudioId: 'en_feedback_try_again',
      rounds: rounds(levelId, 3, spec.reply)
    },
    {
      id: `${levelId}-G4`,
      type: 'build-talk',
      title: 'Build the Talk',
      instructionAudioId: 'en_instruction_build_talk',
      successAudioId: 'en_feedback_nice_choice',
      retryAudioId: 'en_feedback_try_again',
      lines: spec.build.map(([speakerId, text], index) => ({
        id: `${levelId}-G4-L${index + 1}`,
        speakerId,
        text,
        audioId: audio(text),
        order: index + 1
      }))
    },
    {
      id: `${levelId}-G5`,
      type: 'speak-play',
      title: 'Your Turn!',
      instructionAudioId: 'en_instruction_speak_play',
      successAudioId: 'en_feedback_you_did_it',
      retryAudioId: 'en_feedback_try_again',
      promptAudioId: audio(spec.speak.prompt),
      promptText: spec.speak.prompt,
      choices: spec.speak.choices.map(([key, label, emoji, text]) => ({
        id: key,
        label,
        emoji,
        audioId: audio(text)
      }))
    },
    {
      id: `${levelId}-G6`,
      type: 'mini-role-play',
      title: 'Mini Role-play',
      instructionAudioId: 'en_instruction_role_play',
      successAudioId: 'en_feedback_you_did_it',
      retryAudioId: 'en_feedback_try_again',
      turns: spec.role.map(([speakerId, text, options], index) => {
        const turnId = `${levelId}-G6-T${index + 1}`;
        return {
          id: turnId,
          speakerId,
          text,
          audioId: audio(text),
          options: options.map((item) => option(turnId, ...item))
        };
      })
    }
  ];
}

/**
 * 课程内容 DSL：
 * listen/watch/reply 的 options 为 [key, label, emoji, audioText, isCorrect]
 * build 为 [speakerId, text]
 * speak.choices 为 [key, label, emoji, text]
 * role 为 [speakerId, text, options]
 */
const specs = [
  {
    id: 'EN02',
    listen: [
      { line: "I'm six.", speaker: 'mia', options: [
        ['six', 'Six', '6️⃣', 'Six.', true],
        ['seven', 'Seven', '7️⃣', 'Seven.'],
        ['ten', 'Ten', '🔟', 'Ten.']
      ] },
      { line: 'I like cats.', speaker: 'ollie', options: [
        ['cats', 'Cats', '🐱', 'Cats.', true],
        ['dogs', 'Dogs', '🐶', 'Dogs.'],
        ['fish', 'Fish', '🐟', 'Fish.']
      ] },
      { line: 'I like blue.', speaker: 'pip', options: [
        ['blue', 'Blue', '🔵', 'Blue.', true],
        ['red', 'Red', '🔴', 'Red.'],
        ['green', 'Green', '🟢', 'Green.']
      ] }
    ],
    watch: [
      { line: 'Clap three times!', speaker: 'ollie', options: [
        ['clap', 'Clap', '👏', 'Clap.', true],
        ['jump', 'Jump', '🦘', 'Jump.'],
        ['stomp', 'Stomp', '👣', 'Stomp.']
      ] },
      { line: 'Jump two times!', speaker: 'pip', options: [
        ['jump-2', 'Jump', '🦘', 'Jump.', true],
        ['clap-2', 'Clap', '👏', 'Clap.'],
        ['wave-2', 'Wave', '👋', 'Wave.']
      ] },
      { line: 'Touch your nose!', speaker: 'robo', options: [
        ['nose', 'Nose', '👃', 'Nose.', true],
        ['ears', 'Ears', '👂', 'Ears.'],
        ['toes', 'Toes', '🦶', 'Toes.']
      ] }
    ],
    reply: [
      { line: 'How old are you?', speaker: 'ollie', options: [
        ['six', "I'm six.", '6️⃣', "I'm six.", true],
        ['seven', "I'm seven.", '7️⃣', "I'm seven."],
        ['ten', "I'm ten.", '🔟', "I'm ten."]
      ] },
      { line: 'What do you like?', speaker: 'mia', options: [
        ['cats', 'I like cats.', '🐱', 'I like cats.', true],
        ['dogs', 'I like dogs.', '🐶', 'I like dogs.'],
        ['fish', 'I like fish.', '🐟', 'I like fish.']
      ] },
      { line: "What's your name?", speaker: 'ollie', options: [
        ['name', 'My name is Mia.', '🪪', 'My name is Mia.', true],
        ['six', "I'm six.", '6️⃣', "I'm six."],
        ['blue', 'I like blue.', '🔵', 'I like blue.']
      ] }
    ],
    build: [
      ['ollie', 'Hello!'],
      ['ollie', 'How old are you?'],
      ['mia', "I'm six."]
    ],
    speak: { prompt: 'What do you like?', choices: [
      ['cats', 'I like cats.', '🐱', 'I like cats.'],
      ['dogs', 'I like dogs.', '🐶', 'I like dogs.']
    ] },
    role: [
      ['ollie', 'Hello!', [
        ['hi', 'Hi!', '👋', 'Hi!', true],
        ['bye', 'Goodbye!', '👋', 'Goodbye!']
      ]],
      ['ollie', 'How old are you?', [
        ['six', "I'm six.", '6️⃣', "I'm six.", true],
        ['ten', "I'm ten.", '🔟', "I'm ten."]
      ]],
      ['ollie', 'What do you like?', [
        ['cats', 'I like cats.', '🐱', 'I like cats.', true],
        ['fish', 'I like fish.', '🐟', 'I like fish.']
      ]],
      ['mia', 'Me too! Goodbye!', [
        ['see-you', 'See you!', '👋', 'See you!', true],
        ['hello', 'Hello!', '👋', 'Hello!']
      ]]
    ]
  },
  {
    id: 'EN03',
    listen: [
      { line: 'This is my mum.', speaker: 'mia', options: [
        ['mum', 'Mum', '👩', 'Mum.', true],
        ['dad', 'Dad', '👨', 'Dad.'],
        ['baby', 'Baby', '👶', 'Baby.']
      ] },
      { line: 'This is my dad.', speaker: 'ollie', options: [
        ['dad', 'Dad', '👨', 'Dad.', true],
        ['mum', 'Mum', '👩', 'Mum.'],
        ['sister', 'Sister', '👧', 'Sister.']
      ] },
      { line: 'This is my grandma.', speaker: 'pip', options: [
        ['grandma', 'Grandma', '👵', 'Grandma.', true],
        ['grandpa', 'Grandpa', '👴', 'Grandpa.'],
        ['brother', 'Brother', '🧒', 'Brother.']
      ] }
    ],
    watch: [
      { line: 'Wave to Grandma!', speaker: 'ollie', options: [
        ['wave', 'Wave', '👋', 'Wave.', true],
        ['hug', 'Hug', '🤗', 'Hug.'],
        ['clap', 'Clap', '👏', 'Clap.']
      ] },
      { line: 'Give Mum a hug!', speaker: 'mia', options: [
        ['hug', 'Hug', '🤗', 'Hug.', true],
        ['wave', 'Wave', '👋', 'Wave.'],
        ['jump', 'Jump', '🦘', 'Jump.']
      ] },
      { line: 'Clap for Dad!', speaker: 'pip', options: [
        ['clap', 'Clap', '👏', 'Clap.', true],
        ['wave', 'Wave', '👋', 'Wave.'],
        ['nose', 'Nose', '👃', 'Nose.']
      ] }
    ],
    reply: [
      { line: 'Who is this?', speaker: 'ollie', options: [
        ['mum', 'This is my mum.', '👩', 'This is my mum.', true],
        ['dad', 'This is my dad.', '👨', 'This is my dad.'],
        ['baby', 'This is my baby.', '👶', 'This is my baby.']
      ] },
      { line: 'Is this your dad?', speaker: 'mia', options: [
        ['yes-dad', "Yes, it's my dad.", '👨', "Yes, it's my dad.", true],
        ['no-mum', "No, it's my mum.", '👩', "No, it's my mum."],
        ['yes-grandma', "Yes, it's my grandma.", '👵', "Yes, it's my grandma."]
      ] },
      { line: 'Where is your family?', speaker: 'robo', options: [
        ['home', 'They are at home.', '🏡', 'They are at home.', true],
        ['school', 'They are at school.', '🏫', 'They are at school.'],
        ['park', 'They are at the park.', '🌳', 'They are at the park.']
      ] }
    ],
    build: [
      ['ollie', 'Hello!'],
      ['ollie', 'Who is this?'],
      ['mia', 'This is my mum.']
    ],
    speak: { prompt: 'Who is this?', choices: [
      ['mum', 'This is my mum.', '👩', 'This is my mum.'],
      ['dad', 'This is my dad.', '👨', 'This is my dad.']
    ] },
    role: [
      ['ollie', 'Hello! Who is this?', [
        ['mum', 'This is my mum.', '👩', 'This is my mum.', true],
        ['dad', 'This is my dad.', '👨', 'This is my dad.']
      ]],
      ['mia', 'Hello, Mum!', [
        ['hello', 'Hello!', '👋', 'Hello!', true],
        ['bye', 'Goodbye!', '👋', 'Goodbye!']
      ]],
      ['ollie', 'Come here!', [
        ['coming', 'Coming!', '🏃', 'Coming!', true],
        ['night', 'Good night!', '🌙', 'Good night!']
      ]],
      ['mia', 'Goodbye!', [
        ['see-you', 'See you!', '👋', 'See you!', true],
        ['hello', 'Hello!', '👋', 'Hello!']
      ]]
    ]
  },
  {
    id: 'EN04',
    listen: [
      { line: "It's red.", speaker: 'mia', options: [
        ['red', 'Red', '🔴', 'Red.', true],
        ['blue', 'Blue', '🔵', 'Blue.'],
        ['yellow', 'Yellow', '🟡', 'Yellow.']
      ] },
      { line: "It's blue.", speaker: 'ollie', options: [
        ['blue', 'Blue', '🔵', 'Blue.', true],
        ['red', 'Red', '🔴', 'Red.'],
        ['green', 'Green', '🟢', 'Green.']
      ] },
      { line: "It's a yellow ball.", speaker: 'pip', options: [
        ['yellow-ball', 'Yellow ball', '🟡', 'Yellow ball.', true],
        ['red-ball', 'Red ball', '🔴', 'Red ball.'],
        ['blue-ball', 'Blue ball', '🔵', 'Blue ball.']
      ] }
    ],
    watch: [
      { line: 'Pick up the ball.', speaker: 'ollie', options: [
        ['ball', 'Ball', '⚽', 'Ball.', true],
        ['car', 'Car', '🚗', 'Car.'],
        ['teddy', 'Teddy', '🧸', 'Teddy.']
      ] },
      { line: 'Touch something red.', speaker: 'mia', options: [
        ['red', 'Red', '🔴', 'Red.', true],
        ['blue', 'Blue', '🔵', 'Blue.'],
        ['yellow', 'Yellow', '🟡', 'Yellow.']
      ] },
      { line: 'Put the toy in the box.', speaker: 'robo', options: [
        ['box', 'Box', '📦', 'Box.', true],
        ['bag', 'Bag', '🛍️', 'Bag.'],
        ['bed', 'Bed', '🛏️', 'Bed.']
      ] }
    ],
    reply: [
      { line: 'What color is it?', speaker: 'ollie', options: [
        ['red', "It's red.", '🔴', "It's red.", true],
        ['blue', "It's blue.", '🔵', "It's blue."],
        ['yellow', "It's yellow.", '🟡', "It's yellow."]
      ] },
      { line: 'Can I have the ball?', speaker: 'mia', options: [
        ['here', 'Here you are.', '🤲', 'Here you are.', true],
        ['thanks', 'Thank you.', '🙏', 'Thank you.'],
        ['bye', 'Goodbye.', '👋', 'Goodbye.']
      ] },
      { line: 'Thank you!', speaker: 'ollie', options: [
        ['welcome', "You're welcome.", '😊', "You're welcome.", true],
        ['here', 'Here you are.', '🤲', 'Here you are.'],
        ['see', 'See you.', '👋', 'See you.']
      ] }
    ],
    build: [
      ['ollie', 'What color is it?'],
      ['mia', "It's red."],
      ['mia', 'I like red!']
    ],
    speak: { prompt: 'What color do you like?', choices: [
      ['red', 'I like red.', '🔴', 'I like red.'],
      ['blue', 'I like blue.', '🔵', 'I like blue.']
    ] },
    role: [
      ['ollie', 'Hello! What color is it?', [
        ['red', "It's red.", '🔴', "It's red.", true],
        ['blue', "It's blue.", '🔵', "It's blue."]
      ]],
      ['mia', 'Can I have the ball?', [
        ['here', 'Here you are.', '🤲', 'Here you are.', true],
        ['thanks', 'Thank you.', '🙏', 'Thank you.']
      ]],
      ['ollie', 'Thank you!', [
        ['welcome', "You're welcome.", '😊', "You're welcome.", true],
        ['bye', 'Goodbye.', '👋', 'Goodbye.']
      ]],
      ['mia', "Let's play!", [
        ['okay', 'Okay!', '✅', 'Okay!', true],
        ['night', 'Good night!', '🌙', 'Good night!']
      ]]
    ]
  },
  {
    id: 'EN05',
    listen: [
      { line: 'Three apples.', speaker: 'pip', options: [
        ['three', 'Three apples', '🍎🍎🍎', 'Three apples.', true],
        ['two', 'Two apples', '🍎🍎', 'Two apples.'],
        ['four', 'Four apples', '🍎🍎🍎🍎', 'Four apples.']
      ] },
      { line: 'Five cookies.', speaker: 'mia', options: [
        ['five', 'Five cookies', '🍪🍪🍪🍪🍪', 'Five cookies.', true],
        ['three', 'Three cookies', '🍪🍪🍪', 'Three cookies.'],
        ['four', 'Four cookies', '🍪🍪🍪🍪', 'Four cookies.']
      ] },
      { line: 'Two bananas.', speaker: 'ollie', options: [
        ['two', 'Two bananas', '🍌🍌', 'Two bananas.', true],
        ['three', 'Three bananas', '🍌🍌🍌', 'Three bananas.'],
        ['one', 'One banana', '🍌', 'One banana.']
      ] }
    ],
    watch: [
      { line: 'Clap four times.', speaker: 'ollie', options: [
        ['clap', 'Clap', '👏', 'Clap.', true],
        ['jump', 'Jump', '🦘', 'Jump.'],
        ['wave', 'Wave', '👋', 'Wave.']
      ] },
      { line: 'Jump three times.', speaker: 'pip', options: [
        ['jump', 'Jump', '🦘', 'Jump.', true],
        ['clap', 'Clap', '👏', 'Clap.'],
        ['nose', 'Nose', '👃', 'Nose.']
      ] },
      { line: 'Touch two apples.', speaker: 'mia', options: [
        ['two', 'Two apples', '🍎🍎', 'Two apples.', true],
        ['three', 'Three apples', '🍎🍎🍎', 'Three apples.'],
        ['one', 'One apple', '🍎', 'One apple.']
      ] }
    ],
    reply: [
      { line: 'How many apples?', speaker: 'pip', options: [
        ['three', 'Three apples.', '3️⃣', 'Three apples.', true],
        ['two', 'Two apples.', '2️⃣', 'Two apples.'],
        ['five', 'Five apples.', '5️⃣', 'Five apples.']
      ] },
      { line: 'One more?', speaker: 'mia', options: [
        ['yes', 'Yes, please.', '😊', 'Yes, please.', true],
        ['no', 'No, thank you.', '🙅', 'No, thank you.'],
        ['bye', 'Goodbye.', '👋', 'Goodbye.']
      ] },
      { line: 'Are you hungry?', speaker: 'ollie', options: [
        ['yes', "Yes, I am.", '🍽️', "Yes, I am.", true],
        ['no', "No, I'm not.", '🙅', "No, I'm not."],
        ['six', "I'm six.", '6️⃣', "I'm six."]
      ] }
    ],
    build: [
      ['pip', 'How many apples?'],
      ['mia', 'Three apples.'],
      ['mia', 'One more, please.']
    ],
    speak: { prompt: 'How many cookies?', choices: [
      ['four', 'Four cookies.', '4️⃣', 'Four cookies.'],
      ['five', 'Five cookies.', '5️⃣', 'Five cookies.']
    ] },
    role: [
      ['pip', "I'm hungry.", [
        ['me-too', 'Me too!', '😊', 'Me too!', true],
        ['bye', 'Goodbye!', '👋', 'Goodbye!']
      ]],
      ['pip', 'How many apples?', [
        ['three', 'Three apples.', '3️⃣', 'Three apples.', true],
        ['five', 'Five apples.', '5️⃣', 'Five apples.']
      ]],
      ['mia', 'One more, please.', [
        ['here', 'Here you are.', '🤲', 'Here you are.', true],
        ['thanks', 'Thank you.', '🙏', 'Thank you.']
      ]],
      ['pip', 'Thank you!', [
        ['welcome', "You're welcome.", '😊', "You're welcome.", true],
        ['see', 'See you.', '👋', 'See you.']
      ]]
    ]
  },
  {
    id: 'EN06',
    listen: [
      { line: 'A sandwich, please.', speaker: 'mia', options: [
        ['sandwich', 'Sandwich', '🥪', 'Sandwich.', true],
        ['cake', 'Cake', '🍰', 'Cake.'],
        ['milk', 'Milk', '🥛', 'Milk.']
      ] },
      { line: 'A glass of milk.', speaker: 'ollie', options: [
        ['milk', 'Milk', '🥛', 'Milk.', true],
        ['juice', 'Juice', '🧃', 'Juice.'],
        ['water', 'Water', '💧', 'Water.']
      ] },
      { line: 'A cake, please.', speaker: 'pip', options: [
        ['cake', 'Cake', '🍰', 'Cake.', true],
        ['sandwich', 'Sandwich', '🥪', 'Sandwich.'],
        ['cookie', 'Cookie', '🍪', 'Cookie.']
      ] }
    ],
    watch: [
      { line: 'Pick up the cup.', speaker: 'mia', options: [
        ['cup', 'Cup', '☕', 'Cup.', true],
        ['plate', 'Plate', '🍽️', 'Plate.'],
        ['menu', 'Menu', '📋', 'Menu.']
      ] },
      { line: 'Open the menu.', speaker: 'ollie', options: [
        ['menu', 'Menu', '📋', 'Menu.', true],
        ['cup', 'Cup', '☕', 'Cup.'],
        ['cake', 'Cake', '🍰', 'Cake.']
      ] },
      { line: 'Wipe your mouth.', speaker: 'robo', options: [
        ['napkin', 'Napkin', '🧻', 'Napkin.', true],
        ['cup', 'Cup', '☕', 'Cup.'],
        ['plate', 'Plate', '🍽️', 'Plate.']
      ] }
    ],
    reply: [
      { line: 'Can I have a sandwich, please?', speaker: 'mia', options: [
        ['here', 'Here you are.', '🤲', 'Here you are.', true],
        ['thanks', 'Thank you.', '🙏', 'Thank you.'],
        ['bye', 'Goodbye.', '👋', 'Goodbye.']
      ] },
      { line: 'Anything else?', speaker: 'ollie', options: [
        ['all', "That's all, thank you.", '✅', "That's all, thank you.", true],
        ['cake', 'A cake, please.', '🍰', 'A cake, please.'],
        ['night', 'Good night.', '🌙', 'Good night.']
      ] },
      { line: 'How much is it?', speaker: 'robo', options: [
        ['five', 'Five coins, please.', '💰', 'Five coins, please.', true],
        ['here', 'Here you are.', '🤲', 'Here you are.'],
        ['welcome', "You're welcome.", '😊', "You're welcome."]
      ] }
    ],
    build: [
      ['mia', 'Can I have a sandwich, please?'],
      ['ollie', 'Here you are.'],
      ['mia', 'Thank you!']
    ],
    speak: { prompt: 'What would you like?', choices: [
      ['sandwich', 'A sandwich, please.', '🥪', 'A sandwich, please.'],
      ['cake', 'A cake, please.', '🍰', 'A cake, please.']
    ] },
    role: [
      ['ollie', 'Hello! What would you like?', [
        ['sandwich', 'A sandwich, please.', '🥪', 'A sandwich, please.', true],
        ['cake', 'A cake, please.', '🍰', 'A cake, please.']
      ]],
      ['ollie', 'Anything else?', [
        ['milk', 'A glass of milk, please.', '🥛', 'A glass of milk, please.', true],
        ['all', "That's all, thank you.", '✅', "That's all, thank you."]
      ]],
      ['ollie', 'Here you are.', [
        ['thanks', 'Thank you!', '🙏', 'Thank you!', true],
        ['bye', 'Goodbye!', '👋', 'Goodbye!']
      ]],
      ['ollie', "That's all?", [
        ['yes', "Yes, that's all.", '✅', "Yes, that's all.", true],
        ['no', 'No, thank you.', '🙅', 'No, thank you.']
      ]]
    ]
  },
  {
    id: 'EN07',
    listen: [
      { line: 'A red hat.', speaker: 'mia', options: [
        ['red-hat', 'Red hat', '🔴🧢', 'Red hat.', true],
        ['blue-hat', 'Blue hat', '🔵🧢', 'Blue hat.'],
        ['green-hat', 'Green hat', '🟢🧢', 'Green hat.']
      ] },
      { line: 'Five coins.', speaker: 'ollie', options: [
        ['five', 'Five coins', '5️⃣💰', 'Five coins.', true],
        ['three', 'Three coins', '3️⃣💰', 'Three coins.'],
        ['ten', 'Ten coins', '🔟💰', 'Ten coins.']
      ] },
      { line: 'I want this one.', speaker: 'pip', options: [
        ['this', 'This one', '👉', 'This one.', true],
        ['bag', 'Bag', '🛍️', 'Bag.'],
        ['coin', 'Coin', '💰', 'Coin.']
      ] }
    ],
    watch: [
      { line: 'Pick up the red hat.', speaker: 'ollie', options: [
        ['red-hat', 'Red hat', '🔴🧢', 'Red hat.', true],
        ['blue-hat', 'Blue hat', '🔵🧢', 'Blue hat.'],
        ['bag', 'Bag', '🛍️', 'Bag.']
      ] },
      { line: 'Put it in the bag.', speaker: 'mia', options: [
        ['bag', 'Bag', '🛍️', 'Bag.', true],
        ['hat', 'Hat', '🧢', 'Hat.'],
        ['box', 'Box', '📦', 'Box.']
      ] },
      { line: 'Give me the blue one.', speaker: 'robo', options: [
        ['blue-hat', 'Blue hat', '🔵🧢', 'Blue hat.', true],
        ['red-hat', 'Red hat', '🔴🧢', 'Red hat.'],
        ['green-hat', 'Green hat', '🟢🧢', 'Green hat.']
      ] }
    ],
    reply: [
      { line: 'Can I help you?', speaker: 'ollie', options: [
        ['this', 'I want this one, please.', '👉', 'I want this one, please.', true],
        ['five', 'Five coins.', '💰', 'Five coins.'],
        ['bye', 'Goodbye.', '👋', 'Goodbye.']
      ] },
      { line: 'How much is it?', speaker: 'mia', options: [
        ['five', 'Five coins.', '💰', 'Five coins.', true],
        ['here', 'Here you are.', '🤲', 'Here you are.'],
        ['thanks', 'Thank you.', '🙏', 'Thank you.']
      ] },
      { line: 'Do you have a red one?', speaker: 'ollie', options: [
        ['yes', 'Yes, here you are.', '🔴🧢', 'Yes, here you are.', true],
        ['no', 'No, thank you.', '🙅', 'No, thank you.'],
        ['night', 'Good night.', '🌙', 'Good night.']
      ] }
    ],
    build: [
      ['ollie', 'Can I help you?'],
      ['mia', 'I want this one, please.'],
      ['ollie', 'Five coins, please.']
    ],
    speak: { prompt: 'Which one do you want?', choices: [
      ['red', 'The red one, please.', '🔴', 'The red one, please.'],
      ['blue', 'The blue one, please.', '🔵', 'The blue one, please.']
    ] },
    role: [
      ['ollie', 'Hello! Can I help you?', [
        ['this', 'I want this one, please.', '👉', 'I want this one, please.', true],
        ['bye', 'Goodbye.', '👋', 'Goodbye.']
      ]],
      ['mia', 'Do you have a red one?', [
        ['yes', 'Yes, here you are.', '🔴🧢', 'Yes, here you are.', true],
        ['no', 'No, thank you.', '🙅', 'No, thank you.']
      ]],
      ['ollie', 'How much is it?', [
        ['five', 'Five coins.', '💰', 'Five coins.', true],
        ['three', 'Three coins.', '3️⃣💰', 'Three coins.']
      ]],
      ['mia', 'Thank you!', [
        ['welcome', "You're welcome.", '😊', "You're welcome.", true],
        ['see', 'See you.', '👋', 'See you.']
      ]]
    ]
  },
  {
    id: 'EN08',
    listen: [
      { line: "It's sunny.", speaker: 'robo', options: [
        ['sunny', 'Sunny', '☀️', 'Sunny.', true],
        ['rainy', 'Rainy', '🌧️', 'Rainy.'],
        ['snowy', 'Snowy', '❄️', 'Snowy.']
      ] },
      { line: "It's rainy.", speaker: 'mia', options: [
        ['rainy', 'Rainy', '🌧️', 'Rainy.', true],
        ['sunny', 'Sunny', '☀️', 'Sunny.'],
        ['windy', 'Windy', '🌬️', 'Windy.']
      ] },
      { line: "It's cold.", speaker: 'ollie', options: [
        ['cold', 'Cold', '❄️', 'Cold.', true],
        ['hot', 'Hot', '🔥', 'Hot.'],
        ['warm', 'Warm', '🌤️', 'Warm.']
      ] }
    ],
    watch: [
      { line: 'Put on your hat.', speaker: 'mia', options: [
        ['hat', 'Hat', '🧢', 'Hat.', true],
        ['coat', 'Coat', '🧥', 'Coat.'],
        ['umbrella', 'Umbrella', '☂️', 'Umbrella.']
      ] },
      { line: 'Take off your coat.', speaker: 'ollie', options: [
        ['coat', 'Coat', '🧥', 'Coat.', true],
        ['hat', 'Hat', '🧢', 'Hat.'],
        ['boots', 'Boots', '👢', 'Boots.']
      ] },
      { line: 'Open your umbrella.', speaker: 'robo', options: [
        ['umbrella', 'Umbrella', '☂️', 'Umbrella.', true],
        ['hat', 'Hat', '🧢', 'Hat.'],
        ['coat', 'Coat', '🧥', 'Coat.']
      ] }
    ],
    reply: [
      { line: "What's the weather like?", speaker: 'robo', options: [
        ['sunny', "It's sunny.", '☀️', "It's sunny.", true],
        ['rainy', "It's rainy.", '🌧️', "It's rainy."],
        ['cold', "It's cold.", '❄️', "It's cold."]
      ] },
      { line: 'Put on your hat.', speaker: 'mia', options: [
        ['okay', 'Okay!', '✅', 'Okay!', true],
        ['night', 'Good night.', '🌙', 'Good night.'],
        ['thanks', 'Thank you.', '🙏', 'Thank you.']
      ] },
      { line: 'Is it rainy?', speaker: 'ollie', options: [
        ['yes', 'Yes, it is.', '🌧️', 'Yes, it is.', true],
        ['no', "No, it's sunny.", '☀️', "No, it's sunny."],
        ['six', "I'm six.", '6️⃣', "I'm six."]
      ] }
    ],
    build: [
      ['robo', "What's the weather like?"],
      ['mia', "It's rainy."],
      ['robo', 'Put on your coat.']
    ],
    speak: { prompt: "What's the weather like?", choices: [
      ['sunny', "It's sunny.", '☀️', "It's sunny."],
      ['rainy', "It's rainy.", '🌧️', "It's rainy."]
    ] },
    role: [
      ['robo', "Let's go outside!", [
        ['okay', 'Okay!', '✅', 'Okay!', true],
        ['night', 'Good night!', '🌙', 'Good night!']
      ]],
      ['robo', "What's the weather like?", [
        ['sunny', "It's sunny.", '☀️', "It's sunny.", true],
        ['rainy', "It's rainy.", '🌧️', "It's rainy."]
      ]],
      ['robo', 'Put on your hat.', [
        ['okay', 'Okay!', '✅', 'Okay!', true],
        ['thanks', 'Thank you.', '🙏', 'Thank you.']
      ]],
      ['robo', "Let's go!", [
        ['go', "Yes, let's go!", '🏃', "Yes, let's go!", true],
        ['see', 'See you!', '👋', 'See you!']
      ]]
    ]
  },
  {
    id: 'EN09',
    listen: [
      { line: 'Brush your teeth.', speaker: 'mia', options: [
        ['teeth', 'Teeth', '🦷', 'Teeth.', true],
        ['hands', 'Hands', '🖐️', 'Hands.'],
        ['bed', 'Bed', '🛏️', 'Bed.']
      ] },
      { line: 'Wash your hands.', speaker: 'ollie', options: [
        ['hands', 'Hands', '🖐️', 'Hands.', true],
        ['teeth', 'Teeth', '🦷', 'Teeth.'],
        ['light', 'Light', '💡', 'Light.']
      ] },
      { line: 'Go to bed.', speaker: 'pip', options: [
        ['bed', 'Bed', '🛏️', 'Bed.', true],
        ['book', 'Book', '📖', 'Book.'],
        ['toy', 'Toy', '🧸', 'Toy.']
      ] }
    ],
    watch: [
      { line: 'Brush your teeth.', speaker: 'mia', options: [
        ['teeth', 'Teeth', '🦷', 'Teeth.', true],
        ['hands', 'Hands', '🖐️', 'Hands.'],
        ['bed', 'Bed', '🛏️', 'Bed.']
      ] },
      { line: 'Wash your hands.', speaker: 'ollie', options: [
        ['hands', 'Hands', '🖐️', 'Hands.', true],
        ['teeth', 'Teeth', '🦷', 'Teeth.'],
        ['light', 'Light', '💡', 'Light.']
      ] },
      { line: 'Turn off the light.', speaker: 'robo', options: [
        ['light', 'Light', '💡', 'Light.', true],
        ['bed', 'Bed', '🛏️', 'Bed.'],
        ['book', 'Book', '📖', 'Book.']
      ] }
    ],
    reply: [
      { line: 'Where is my toy?', speaker: 'mia', options: [
        ['under', "It's under the bed.", '🛏️', "It's under the bed.", true],
        ['table', "It's on the table.", '🪑', "It's on the table."],
        ['box', "It's in the box.", '📦', "It's in the box."]
      ] },
      { line: 'What time is it?', speaker: 'ollie', options: [
        ['bedtime', "It's bedtime.", '🌙', "It's bedtime.", true],
        ['lunch', "It's lunchtime.", '🍽️', "It's lunchtime."],
        ['play', "It's playtime.", '⚽', "It's playtime."]
      ] },
      { line: 'Good night!', speaker: 'mia', options: [
        ['night', 'Good night!', '🌙', 'Good night!', true],
        ['morning', 'Good morning!', '☀️', 'Good morning!'],
        ['hello', 'Hello!', '👋', 'Hello!']
      ] }
    ],
    build: [
      ['mia', 'Where is my toy?'],
      ['ollie', "It's under the bed."],
      ['mia', 'Good night!']
    ],
    speak: { prompt: 'What do you do at night?', choices: [
      ['teeth', 'Brush my teeth.', '🦷', 'Brush my teeth.'],
      ['bed', 'Go to bed.', '🛏️', 'Go to bed.']
    ] },
    role: [
      ['ollie', "It's time for bed.", [
        ['okay', 'Okay.', '✅', 'Okay.', true],
        ['morning', 'Good morning.', '☀️', 'Good morning.']
      ]],
      ['mia', 'Where is my toy?', [
        ['under', "It's under the bed.", '🛏️', "It's under the bed.", true],
        ['table', "It's on the table.", '🪑', "It's on the table."]
      ]],
      ['ollie', 'Brush your teeth.', [
        ['done', 'All done!', '✅', 'All done!', true],
        ['night', 'Good night.', '🌙', 'Good night.']
      ]],
      ['mia', 'Good night!', [
        ['night', 'Good night!', '🌙', 'Good night!', true],
        ['hello', 'Hello!', '👋', 'Hello!']
      ]]
    ]
  },
  {
    id: 'EN10',
    listen: [
      { line: 'Kick the ball.', speaker: 'ollie', options: [
        ['kick', 'Kick', '🦵', 'Kick.', true],
        ['throw', 'Throw', '🤾', 'Throw.'],
        ['catch', 'Catch', '🤲', 'Catch.']
      ] },
      { line: 'Throw the ball.', speaker: 'mia', options: [
        ['throw', 'Throw', '🤾', 'Throw.', true],
        ['kick', 'Kick', '🦵', 'Kick.'],
        ['catch', 'Catch', '🤲', 'Catch.']
      ] },
      { line: 'Catch the ball.', speaker: 'pip', options: [
        ['catch', 'Catch', '🤲', 'Catch.', true],
        ['kick', 'Kick', '🦵', 'Kick.'],
        ['throw', 'Throw', '🤾', 'Throw.']
      ] }
    ],
    watch: [
      { line: 'Kick the ball.', speaker: 'ollie', options: [
        ['kick', 'Kick', '🦵', 'Kick.', true],
        ['throw', 'Throw', '🤾', 'Throw.'],
        ['catch', 'Catch', '🤲', 'Catch.']
      ] },
      { line: 'Throw the ball.', speaker: 'mia', options: [
        ['throw', 'Throw', '🤾', 'Throw.', true],
        ['kick', 'Kick', '🦵', 'Kick.'],
        ['catch', 'Catch', '🤲', 'Catch.']
      ] },
      { line: 'Clap your hands.', speaker: 'robo', options: [
        ['clap', 'Clap', '👏', 'Clap.', true],
        ['kick', 'Kick', '🦵', 'Kick.'],
        ['throw', 'Throw', '🤾', 'Throw.']
      ] }
    ],
    reply: [
      { line: "Let's play!", speaker: 'ollie', options: [
        ['okay', 'Okay!', '✅', 'Okay!', true],
        ['night', 'Good night!', '🌙', 'Good night!'],
        ['thanks', 'Thank you!', '🙏', 'Thank you!']
      ] },
      { line: 'Can I join?', speaker: 'mia', options: [
        ['yes', 'Yes, come and play!', '🙋', 'Yes, come and play!', true],
        ['no', 'No, thank you.', '🙅', 'No, thank you.'],
        ['bye', 'Goodbye.', '👋', 'Goodbye.']
      ] },
      { line: 'Are you okay?', speaker: 'ollie', options: [
        ['yes', "Yes, I'm okay.", '😊', "Yes, I'm okay.", true],
        ['no', "No, I'm hurt.", '🤕', "No, I'm hurt."],
        ['six', "I'm six.", '6️⃣', "I'm six."]
      ] }
    ],
    build: [
      ['ollie', "Let's play!"],
      ['mia', 'Can I join?'],
      ['ollie', 'Yes, come and play!']
    ],
    speak: { prompt: 'Can I join?', choices: [
      ['yes', 'Yes, come and play!', '🙋', 'Yes, come and play!'],
      ['turn', 'Your turn!', '🔁', 'Your turn!']
    ] },
    role: [
      ['ollie', "Hello! Let's play!", [
        ['okay', 'Okay!', '✅', 'Okay!', true],
        ['night', 'Good night!', '🌙', 'Good night!']
      ]],
      ['mia', 'Can I join?', [
        ['yes', 'Yes, come and play!', '🙋', 'Yes, come and play!', true],
        ['no', 'No, thank you.', '🙅', 'No, thank you.']
      ]],
      ['ollie', 'Your turn!', [
        ['thanks', 'Thank you!', '🙏', 'Thank you!', true],
        ['bye', 'Goodbye!', '👋', 'Goodbye!']
      ]],
      ['mia', 'Are you okay?', [
        ['okay', "Yes, I'm okay.", '😊', "Yes, I'm okay.", true],
        ['hurt', "No, I'm hurt.", '🤕', "No, I'm hurt."]
      ]]
    ]
  },
  {
    id: 'EN11',
    listen: [
      { line: 'Go straight.', speaker: 'robo', options: [
        ['straight', 'Straight', '⬆️', 'Straight.', true],
        ['left', 'Left', '⬅️', 'Left.'],
        ['right', 'Right', '➡️', 'Right.']
      ] },
      { line: 'Turn left.', speaker: 'mia', options: [
        ['left', 'Left', '⬅️', 'Left.', true],
        ['right', 'Right', '➡️', 'Right.'],
        ['straight', 'Straight', '⬆️', 'Straight.']
      ] },
      { line: 'Take the bus.', speaker: 'ollie', options: [
        ['bus', 'Bus', '🚌', 'Bus.', true],
        ['bike', 'Bike', '🚲', 'Bike.'],
        ['car', 'Car', '🚗', 'Car.']
      ] }
    ],
    watch: [
      { line: 'Go straight.', speaker: 'robo', options: [
        ['straight', 'Straight', '⬆️', 'Straight.', true],
        ['left', 'Left', '⬅️', 'Left.'],
        ['right', 'Right', '➡️', 'Right.']
      ] },
      { line: 'Turn left.', speaker: 'mia', options: [
        ['left', 'Left', '⬅️', 'Left.', true],
        ['right', 'Right', '➡️', 'Right.'],
        ['straight', 'Straight', '⬆️', 'Straight.']
      ] },
      { line: 'Stop at the park.', speaker: 'ollie', options: [
        ['park', 'Park', '🌳', 'Park.', true],
        ['bus', 'Bus', '🚌', 'Bus.'],
        ['shop', 'Shop', '🏪', 'Shop.']
      ] }
    ],
    reply: [
      { line: 'Where is the park?', speaker: 'robo', options: [
        ['straight-left', 'Go straight, then turn left.', '🗺️', 'Go straight, then turn left.', true],
        ['right', 'Turn right.', '➡️', 'Turn right.'],
        ['bus', 'Take the bus.', '🚌', 'Take the bus.']
      ] },
      { line: 'Which bus?', speaker: 'mia', options: [
        ['five', 'Bus number five.', '5️⃣🚌', 'Bus number five.', true],
        ['two', 'Bus number two.', '2️⃣🚌', 'Bus number two.'],
        ['ten', 'Bus number ten.', '🔟🚌', 'Bus number ten.']
      ] },
      { line: 'Thank you!', speaker: 'ollie', options: [
        ['welcome', "You're welcome.", '😊', "You're welcome.", true],
        ['bye', 'Goodbye.', '👋', 'Goodbye.'],
        ['straight', 'Go straight.', '⬆️', 'Go straight.']
      ] }
    ],
    build: [
      ['robo', 'Where is the park?'],
      ['mia', 'Go straight, then turn left.'],
      ['robo', 'Thank you!']
    ],
    speak: { prompt: 'Where is the park?', choices: [
      ['straight', 'Go straight.', '⬆️', 'Go straight.'],
      ['left', 'Turn left.', '⬅️', 'Turn left.']
    ] },
    role: [
      ['robo', 'Excuse me, where is the park?', [
        ['straight-left', 'Go straight, then turn left.', '🗺️', 'Go straight, then turn left.', true],
        ['right', 'Turn right.', '➡️', 'Turn right.']
      ]],
      ['mia', 'Is it far?', [
        ['near', "No, it's near.", '📍', "No, it's near.", true],
        ['far', "Yes, it's far.", '🛣️', "Yes, it's far."]
      ]],
      ['robo', 'Which bus?', [
        ['five', 'Bus number five.', '5️⃣🚌', 'Bus number five.', true],
        ['two', 'Bus number two.', '2️⃣🚌', 'Bus number two.']
      ]],
      ['mia', 'Thank you!', [
        ['welcome', "You're welcome.", '😊', "You're welcome.", true],
        ['bye', 'Goodbye.', '👋', 'Goodbye.']
      ]]
    ]
  },
  {
    id: 'EN12',
    listen: [
      { line: "I can't find my mum.", speaker: 'mia', options: [
        ['lost', 'Lost child', '🧒❓', "I can't find my mum.", true],
        ['hungry', 'Hungry', '🍽️', "I'm hungry."],
        ['happy', 'Happy', '😊', "I'm happy."]
      ] },
      { line: 'Help, please!', speaker: 'ollie', options: [
        ['help', 'Helping hand', '🤝', 'Help, please!', true],
        ['night', 'Good night', '🌙', 'Good night!'],
        ['thanks', 'Thank you', '🙏', 'Thank you!']
      ] },
      { line: 'I need a doctor.', speaker: 'pip', options: [
        ['doctor', 'Doctor', '🩺', 'Doctor.', true],
        ['teacher', 'Teacher', '🧑‍🏫', 'Teacher.'],
        ['driver', 'Bus driver', '🚌', 'Bus driver.']
      ] }
    ],
    watch: [
      { line: 'Raise your hand.', speaker: 'ollie', options: [
        ['hand', 'Hand', '🙋', 'Hand.', true],
        ['foot', 'Foot', '🦶', 'Foot.'],
        ['head', 'Head', '🧠', 'Head.']
      ] },
      { line: 'Stay here.', speaker: 'mia', options: [
        ['stay', 'Stay', '🧍', 'Stay.', true],
        ['run', 'Run', '🏃', 'Run.'],
        ['home', 'Go home', '🏠', 'Go home.']
      ] },
      { line: 'Take my hand.', speaker: 'robo', options: [
        ['hand', 'Hand', '🤝', 'Hand.', true],
        ['bag', 'Bag', '🎒', 'Bag.'],
        ['hat', 'Hat', '🧢', 'Hat.']
      ] }
    ],
    reply: [
      { line: "What's wrong?", speaker: 'ollie', options: [
        ['lost', "I can't find my mum.", '🧒❓', "I can't find my mum.", true],
        ['six', "I'm six.", '6️⃣', "I'm six."],
        ['cats', 'I like cats.', '🐱', 'I like cats.']
      ] },
      { line: 'Can I help you?', speaker: 'mia', options: [
        ['yes', 'Yes, please. Help me.', '🤝', 'Yes, please. Help me.', true],
        ['no', 'No, thank you.', '🙅', 'No, thank you.'],
        ['bye', 'Goodbye.', '👋', 'Goodbye.']
      ] },
      { line: 'Are you hurt?', speaker: 'ollie', options: [
        ['okay', "No, I'm okay.", '😊', "No, I'm okay.", true],
        ['hurt', "Yes, I'm hurt.", '🤕', "Yes, I'm hurt."],
        ['six', "I'm six.", '6️⃣', "I'm six."]
      ] }
    ],
    build: [
      ['mia', "What's wrong?"],
      ['ollie', "I can't find my mum."],
      ['mia', "Let's find her together."]
    ],
    speak: { prompt: "What's wrong?", choices: [
      ['lost', "I can't find my mum.", '🧒❓', "I can't find my mum."],
      ['help', 'I need help, please.', '🤝', 'I need help, please.']
    ] },
    role: [
      ['ollie', "Hello, what's wrong?", [
        ['lost', "I can't find my mum.", '🧒❓', "I can't find my mum.", true],
        ['happy', "I'm happy.", '😊', "I'm happy."]
      ]],
      ['ollie', "Don't worry. I can help.", [
        ['thanks', 'Thank you!', '🙏', 'Thank you!', true],
        ['bye', 'Goodbye!', '👋', 'Goodbye!']
      ]],
      ['ollie', 'Is this your mum?', [
        ['yes', 'Yes! Mum!', '👩', 'Yes! Mum!', true],
        ['no', "No, it's my dad.", '👨', "No, it's my dad."]
      ]],
      ['mia', 'Thank you for helping me.', [
        ['welcome', "You're welcome.", '😊', "You're welcome.", true],
        ['see', 'See you.', '👋', 'See you.']
      ]]
    ]
  }
];

const builtLevels = specs.map((spec) => {
  const base = oldById.get(spec.id);
  if (!base) throw new Error(`${spec.id} 的关卡元数据不存在`);
  return {
    ...base,
    status: 'playable',
    games: games(spec.id, spec)
  };
});

const nextLevels = [en01, ...builtLevels].sort((a, b) => a.order - b.order);
if (nextLevels.length !== 12) throw new Error(`关卡数量错误：${nextLevels.length}`);

const referenced = new Set();
function collectOptions(options = []) {
  for (const item of options) if (item.audioId) referenced.add(item.audioId);
}
for (const level of nextLevels) {
  for (const game of level.games) {
    for (const key of ['instructionAudioId', 'successAudioId', 'retryAudioId']) if (game[key]) referenced.add(game[key]);
    if (game.type === 'listen-find' || game.type === 'watch-do' || game.type === 'choose-reply') {
      for (const round of game.rounds) {
        referenced.add(round.audioId);
        collectOptions(round.options);
      }
    } else if (game.type === 'build-talk') {
      for (const line of game.lines) referenced.add(line.audioId);
    } else if (game.type === 'speak-play') {
      referenced.add(game.promptAudioId);
      for (const choice of game.choices) referenced.add(choice.audioId);
    } else if (game.type === 'mini-role-play') {
      for (const turn of game.turns) {
        referenced.add(turn.audioId);
        collectOptions(turn.options);
      }
    }
  }
  referenced.add('en_feedback_sticker');
}
for (const id of ['en_instruction_listen_find', 'en_instruction_watch_do', 'en_instruction_choose_reply', 'en_instruction_build_talk', 'en_instruction_speak_play', 'en_instruction_role_play', 'en_feedback_great_listening', 'en_feedback_nice_choice', 'en_feedback_you_did_it', 'en_feedback_try_again', 'en_feedback_sticker']) referenced.add(id);

const nextEntries = entries.filter((entry) => referenced.has(entry.id));
manifest.entries = nextEntries;

fs.writeFileSync(LEVELS_PATH, `${JSON.stringify(nextLevels, null, 2)}\n`, 'utf8');
fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

const gamesCount = nextLevels.reduce((sum, level) => sum + level.games.length, 0);
const audioCount = nextEntries.length;
const newAudioCount = nextEntries.filter((entry) => !entry.id.startsWith('l01_') && !entry.id.startsWith('en_')).length;
console.log(`levels=${nextLevels.length}, games=${gamesCount}, audio=${audioCount}, newPhraseAudio=${newAudioCount}`);