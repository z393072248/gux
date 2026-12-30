/**
 * V2.4.4 数学选择题「不认字也能选」纯函数与数据契约测试。
 * 运行：cd math-adventure-island && node scripts/test_v244_choice_unit.mjs
 *
 * 覆盖：
 * - 130 节数学课 / 529 个任务 / 281 道选择题结构不变；
 * - 17 道 P0/P1 观察题 + 1 道 L02-T4 伪图逻辑题，共 54 个选项均带合法 visualCue；
 * - 目标题正确答案与题干未改动；
 * - 选项朗读文本按顺序生成，不泄露正确项；
 * - ChoiceEngine / TaskRunner 已接入视觉锚点与「读选项」按钮。
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const require = createRequire(path.join(ROOT, 'package.json'));
const viteMod = await import(pathToFileURL(require.resolve('vite')).href);
const createServer = viteMod.createServer || (viteMod.default && viteMod.default.createServer);

const results = [];
function expect(name, condition, detail = '') {
  results.push({ name, ok: Boolean(condition), detail });
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

const server = await createServer({
  root: ROOT,
  configFile: false,
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error'
});

try {
  const { buildChoiceOptionsSpeech } = await server.ssrLoadModule('/src/utils/choiceOptions.ts');
  const dir = path.join(ROOT, 'src/data/lessons');
  const lessonFiles = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  const lessons = [];
  for (const f of lessonFiles) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    lessons.push(...(Array.isArray(d) ? d : d.lifeLessons || []));
  }
  const tasks = lessons.flatMap((l) => l.tasks || []);
  const choices = tasks.filter((t) => t.engine === 'choice');
  const byId = new Map(tasks.map((t) => [t.id, t]));

  expect('数学课程数为 130 节', lessons.length === 130, String(lessons.length));
  expect('数学任务数为 529 个', tasks.length === 529, String(tasks.length));
  expect('选择题为 281 道', choices.length === 281, String(choices.length));

  const EXPECTED_ANSWERS = {
    'W01-T1': ['blue'],
    'W01-T2': ['yellow'],
    'SH01-T2': ['winged'],
    'NG04-T1': ['blue'],
    'D03-T1': ['yellow'],
    'D03-T4': ['red'],
    'NG38-T4': ['both'],
    'W03-T3': ['apple_milk', 'apple_bread'],
    'W06-T3': ['cake_book', 'cake_bear'],
    'NG02-T1': ['a'],
    'W05-T1': ['8_30'],
    'W05-T2': ['3_30'],
    'S07-T1': ['3_row'],
    'W10-T2': ['3_rem2'],
    'NG04-T5': ['a'],
    'D02-T3': ['yes_2_5'],
    'D05-T3': ['6plus2', '2plus6'],
    'L02-T4': ['small_silver']
  };

  const P0_IDS = ['W01-T1', 'W01-T2', 'SH01-T2', 'NG04-T1', 'D03-T1', 'D03-T4', 'NG38-T4'];
  const P1_IDS = ['W03-T3', 'W06-T3', 'NG02-T1', 'W05-T1', 'W05-T2', 'S07-T1', 'W10-T2', 'NG04-T5', 'D02-T3', 'D05-T3'];

  let cuedOptions = 0;
  const invalidCues = [];
  for (const id of Object.keys(EXPECTED_ANSWERS)) {
    const task = byId.get(id);
    if (!task) {
      invalidCues.push(`${id}:missing`);
      continue;
    }
    const answers = task.validAnswers || [];
    expect(`${id} 正确答案保持不变`, JSON.stringify(answers) === JSON.stringify(EXPECTED_ANSWERS[id]), JSON.stringify(answers));
    const options = task.options || [];
    expect(`${id} 每个选项都有 visualCue`, options.length === 3 && options.every((o) => o.visualCue), String(options.filter((o) => o.visualCue).length));
    for (const opt of options) {
      if (!opt.visualCue) continue;
      cuedOptions += 1;
      const cue = opt.visualCue;
      const valid =
        (cue.kind === 'color' && typeof cue.color === 'string' && cue.color.startsWith('#')) ||
        (cue.kind === 'emoji' && typeof cue.emoji === 'string' && cue.emoji.length > 0) ||
        (cue.kind === 'symbol' && typeof cue.symbol === 'string' && cue.symbol.length > 0) ||
        (cue.kind === 'combo' && Array.isArray(cue.parts) && cue.parts.length > 0 && cue.parts.every((p) => p.emoji || p.text || p.color)) ||
        (cue.kind === 'clock' && Number.isInteger(cue.hour) && Number.isInteger(cue.minute) && cue.hour >= 0 && cue.hour <= 23 && cue.minute >= 0 && cue.minute < 60) ||
        (cue.kind === 'sticks' && Number.isInteger(cue.tens) && Number.isInteger(cue.ones) && cue.tens >= 0 && cue.tens <= 9 && cue.ones >= 0 && cue.ones <= 9);
      if (!valid) invalidCues.push(`${id}/${opt.id}:${JSON.stringify(cue)}`);
    }
  }
  expect('P0 7 题 + P1 10 题 + L02-T4 共 54 个选项全部带视觉锚点', cuedOptions === 54, String(cuedOptions));
  expect('所有 visualCue 字段合法', invalidCues.length === 0, invalidCues.join('; '));

  const p0Covered = P0_IDS.every((id) => byId.get(id)?.options?.every((o) => o.visualCue));
  const p1Covered = P1_IDS.every((id) => byId.get(id)?.options?.every((o) => o.visualCue));
  expect('P0 必修 7 题全部覆盖', p0Covered);
  expect('P1 建议改 10 题全部覆盖', p1Covered);

  // 全区扫描：任何带 visualCue 的选项都必须挂在 choice 题上且格式正确
  let totalCueFields = 0;
  const malformedAnywhere = [];
  for (const task of choices) {
    for (const opt of task.options || []) {
      if (!opt.visualCue) continue;
      totalCueFields += 1;
      if (!opt.label || !opt.id) malformedAnywhere.push(`${task.id}/${opt.id}`);
    }
  }
  expect('全套题库共 54 个选项带 visualCue（其余题目未误改）', totalCueFields === 54, String(totalCueFields));
  expect('带 visualCue 的选项仍保留 id/label', malformedAnywhere.length === 0, malformedAnywhere.join(','));

  const w01 = byId.get('W01-T1');
  const speech = buildChoiceOptionsSpeech(w01.options);
  expect(
    '读选项文本按顺序朗读且保留中文标签',
    speech === '请听选项。选项一，蓝铅笔更长。选项二，粉蜡笔更长。选项三，一样长。',
    speech
  );
  expect('读选项文本不泄露“正确/答案”等提示', !/正确|答案|选这个/.test(speech), speech);
  expect('空选项安全返回空字符串', buildChoiceOptionsSpeech([]) === '');

  const choiceEngine = fs.readFileSync(path.join(ROOT, 'src/components/engines/ChoiceEngine.tsx'), 'utf8');
  const cueComponent = fs.readFileSync(path.join(ROOT, 'src/components/engines/ChoiceOptionCue.tsx'), 'utf8');
  const taskRunner = fs.readFileSync(path.join(ROOT, 'src/components/engines/TaskRunner.tsx'), 'utf8');
  expect('ChoiceEngine 已渲染 visualCue', choiceEngine.includes('<ChoiceOptionCue cue={opt.visualCue} />'));
  expect('ChoiceEngine 保留中文标签渲染', choiceEngine.includes('<RichText text={opt.label} />'));
  expect('ChoiceOptionCue 支持色块/图示/符号/组合/钟面/小棒', ['color', 'emoji', 'symbol', 'combo', 'clock', 'sticks'].every((k) => cueComponent.includes(`'${k}'`)));
  expect('TaskRunner 已接入「读选项」按钮', taskRunner.includes('data-testid="read-options-btn"') && taskRunner.includes('buildChoiceOptionsSpeech(currentTask.options)'));
} finally {
  await server.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n=== V2.4.4 CHOICE UNIT: ${results.length - failed.length}/${results.length} passed, ${failed.length} failed ===`);
if (failed.length) process.exit(1);