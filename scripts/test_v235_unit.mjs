/**
 * V2.3.5 纯函数回归测试（Vite SSR 加载真实 TS，不复制业务逻辑）
 *
 * 覆盖：
 * 1. 旧 schema v3 存档迁移：完成记录分线保留、星星不重复发、双线状态存在
 * 2. 经典线 / 成长线自适应状态按各自历史回放，NG 课不污染经典线
 * 3. 多标签合并：最终等级高于回放等级时 independentStreak 归零，不取 max
 * 4. 推荐不跨越不适合的难度等级，巩固模式优先具象任务
 * 5. L1/L2/L3 支架层级
 * 6. 角色减法提示的四种分支 + 加法提示看大数拆小数
 * 7. 山海经 14 位角色与 SH03–SH05 专属映射
 * 8. V2.3.5 新增：130 课 sort-order 固定槽位引用完整性（含 NG03-T4 / NG05-T5）
 * 9. V2.3.5 新增：世界神话课（GR01–WS02）触发巩固标记后，经典线推荐仍进入 consolidation
 * 10. V2.3.5 新增：多标签合并对重复 incoming 记录与 200 条上限淘汰尾记录不虚增星星
 *
 * 运行：cd math-adventure-island && node scripts/test_v235_unit.mjs
 */
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = process.cwd();
const require = createRequire(path.join(ROOT, 'package.json'));
const viteMod = await import(pathToFileURL(require.resolve('vite')).href);
const createServer = viteMod.createServer || (viteMod.default && viteMod.default.createServer);

const results = [];
const log = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
};

const server = await createServer({
  root: ROOT,
  configFile: false,
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error'
});

const emptyModuleState = () => ({
  level: 1,
  completedLessonIds: [],
  independentStreak: 0,
  transferPassedCount: 0,
  enginesMastered: [],
  needsConsolidation: false
});

const record = (lessonId, moduleId, overrides = {}) => ({
  lessonId,
  lessonTitle: `课程 ${lessonId}`,
  moduleId,
  completedAt: '2026-12-20T10:00:00.000Z',
  durationSeconds: 300,
  starsEarned: 3,
  independentTasks: 5,
  hintedTasks: 0,
  multiAttemptTasks: 0,
  transferStatus: 'passed',
  transferPassed: true,
  totalTasks: 5,
  strategiesUsed: [],
  taskRecords: [],
  ...overrides
});

const legacySnapshot = () => ({
  schemaVersion: 3,
  stars: 9,
  unlockedDecorations: [],
  soundEnabled: true,
  speechEnabled: true,
  dailyGoalMinutes: 15,
  moduleStates: {
    number: { ...emptyModuleState(), completedLessonIds: ['W01', 'NG01'] },
    pattern: emptyModuleState(),
    logic: emptyModuleState(),
    space: emptyModuleState(),
    life: emptyModuleState(),
    shanhai: emptyModuleState()
  },
  lessonHistory: [
    record('W01', 'number', { completedAt: '2026-12-01T10:00:00.000Z' }),
    record('NG01', 'number', { completedAt: '2026-12-02T10:00:00.000Z' })
  ],
  labNotes: [],
  lastPlayedDate: null
});

try {
  const storage = await server.ssrLoadModule('/src/utils/storage.ts');
  const adaptiveMod = await server.ssrLoadModule('/src/utils/adaptive.ts');
  const adaptiveState = await server.ssrLoadModule('/src/utils/adaptiveState.ts');
  const familyWorlds = await server.ssrLoadModule('/src/data/familyWorlds.ts');
  const playground = await server.ssrLoadModule('/src/components/common/MathPlayground.tsx');
  const mythWorld = await server.ssrLoadModule('/src/data/mythWorld.ts');

  // ===== 1. 旧档迁移 =====
  const migrated = storage.validateAndMigrateProgress(legacySnapshot(), false);
  if (!migrated.ok) {
    log('旧 v3 存档可通过 V2.3.5 迁移', false, migrated.error);
  } else {
    const data = migrated.data;
    log(
      '旧档完成记录：W01 留经典线、NG01 只进成长线',
      data.moduleStates.number.completedLessonIds.includes('W01') &&
        !data.moduleStates.number.completedLessonIds.includes('NG01') &&
        data.growthModuleStates.number.completedLessonIds.includes('NG01'),
      `classic=${data.moduleStates.number.completedLessonIds.join(',')} growth=${data.growthModuleStates.number.completedLessonIds.join(',')}`
    );
    log(
      '旧档迁移不重复发星星（仍为 9）',
      data.stars === 9 && data.schemaVersion === storage.CURRENT_SCHEMA_VERSION,
      `stars=${data.stars} schema=${data.schemaVersion}`
    );
  }

  // ===== 2. 双线回放隔离 =====
  const history = [
    record('W01', 'number', { completedAt: '2026-12-01T10:00:00.000Z' }),
    record('NG01', 'number', { completedAt: '2026-12-02T10:00:00.000Z' }),
    record('NG02', 'number', { completedAt: '2026-12-03T10:00:00.000Z' }),
    record('NG03', 'number', { completedAt: '2026-12-04T10:00:00.000Z' }),
    record('NG04', 'number', { completedAt: '2026-12-05T10:00:00.000Z' })
  ];
  const replayedGrowth = adaptiveState.replayModuleAdaptiveState(
    history,
    'number',
    true,
    ['NG01', 'NG02', 'NG03', 'NG04'],
    []
  );
  const replayedClassic = adaptiveState.replayModuleAdaptiveState(
    history,
    'number',
    false,
    ['W01'],
    []
  );
  log(
    '成长线回放只含 NG 课，4 节独立课升到 L3',
    replayedGrowth.completedLessonIds.every((id) => id.startsWith('NG')) &&
      replayedGrowth.level === 3,
    `lessons=${replayedGrowth.completedLessonIds.join(',')} level=${replayedGrowth.level}`
  );
  log(
    '经典线回放只含 W 课，不被 4 节 NG 课抬级',
    replayedClassic.completedLessonIds.length === 1 &&
      replayedClassic.completedLessonIds[0] === 'W01' &&
      replayedClassic.level === 1,
    `lessons=${replayedClassic.completedLessonIds.join(',')} level=${replayedClassic.level}`
  );

  // ===== 3. 多标签合并：等级保留但 streak 归零 =====
  const base = storage.createDefaultProgress();
  const incoming = storage.createDefaultProgress();
  base.growthModuleStates.number.completedLessonIds = ['NG01', 'NG02', 'NG03', 'NG04'];
  base.growthModuleStates.number.level = 3;
  base.growthModuleStates.number.independentStreak = 3;
  incoming.growthModuleStates.number.completedLessonIds = ['NG01', 'NG02', 'NG03', 'NG04'];
  incoming.growthModuleStates.number.level = 3;
  incoming.growthModuleStates.number.independentStreak = 0;
  base.lessonHistory = history.filter((r) => r.lessonId.startsWith('NG'));
  const merged = storage.mergeProgressSnapshots(base, incoming);
  log(
    '合并后成长线等级保持 L3，independentStreak 按回放归零（不取 max=3）',
    merged.growthModuleStates.number.level === 3 &&
      merged.growthModuleStates.number.independentStreak === 0,
    `level=${merged.growthModuleStates.number.level} streak=${merged.growthModuleStates.number.independentStreak}`
  );
  log(
    '合并时经典线不会被成长线历史牵连',
    merged.moduleStates.number.completedLessonIds.length === 0 &&
      merged.moduleStates.number.level === 1,
    `classicLessons=${merged.moduleStates.number.completedLessonIds.length} classicLevel=${merged.moduleStates.number.level}`
  );

  // ===== 4. 推荐不越级 + 巩固具象 =====
  const idx = await server.ssrLoadModule('/src/data/curriculumIndex.ts');
  const progress = storage.createDefaultProgress();
  progress.moduleStates.number.level = 1;
  progress.moduleStates.number.completedLessonIds = idx.ALL_LESSONS.filter(
    (l) => !l.id.startsWith('NG') && l.recommendedLevel <= 1
  ).map((l) => l.id);
  progress.growthModuleStates.number.level = 1;
  progress.growthModuleStates.number.completedLessonIds = ['NG01', 'NG02', 'NG03'];

  const recClassic = adaptiveMod.getRecommendedLesson(idx.ALL_LESSONS, progress, 'classic');
  log(
    '经典线推荐不越过当前等级 +1（L1 不会直跳高难课）',
    recClassic.lesson.recommendedLevel <= 2,
    `pick=${recClassic.lesson.id} level=${recClassic.lesson.recommendedLevel} strategy=${recClassic.strategy}`
  );
  const recGrowth = adaptiveMod.getRecommendedLesson(idx.ALL_LESSONS, progress, 'growth');
  log(
    '成长线推荐只从 NG 课中选，且不越级',
    recGrowth.lesson.id.startsWith('NG') && recGrowth.lesson.recommendedLevel <= 2,
    `pick=${recGrowth.lesson.id} level=${recGrowth.lesson.recommendedLevel}`
  );

  progress.moduleStates.number.needsConsolidation = true;
  const anchorLesson = idx.ALL_LESSONS.find((l) => l.moduleId === 'number' && !l.id.startsWith('NG'));
  progress.lessonHistory = [record(anchorLesson.id, 'number')];
  const recConsolidate = adaptiveMod.getRecommendedLesson(idx.ALL_LESSONS, progress, 'classic');
  log(
    '巩固模式优先具象动手课',
    ['quantity', 'shape', 'sort-order', 'grid-path', 'chase-maze', 'make-ten'].some((e) =>
      recConsolidate.lesson.tasks.some((t) => t.engine === e)
    ) && recConsolidate.strategy === 'consolidation',
    `pick=${recConsolidate.lesson.id} strategy=${recConsolidate.strategy}`
  );

  // V2.3.5：最近一节课是世界神话课（如 GR01，不在 ALL_LESSONS 内）且 shanhai 需要巩固时，仍进入 consolidation
  const mythProgress = storage.createDefaultProgress();
  mythProgress.moduleStates.shanhai.needsConsolidation = true;
  mythProgress.lessonHistory = [record('GR01', 'shanhai', { hintedTasks: 3, independentTasks: 0 })];
  const recMythConsolidate = adaptiveMod.getRecommendedLesson(idx.ALL_LESSONS, mythProgress, 'classic');
  log(
    'V2.3.5 世界神话课触发巩固后，推荐仍正确进入巩固模式',
    recMythConsolidate.strategy === 'consolidation',
    `pick=${recMythConsolidate.lesson.id} strategy=${recMythConsolidate.strategy}`
  );

  // ===== 5. L1/L2/L3 支架 =====
  const mkPlan = (level, needsConsolidation = false) =>
    adaptiveMod.buildAdaptiveTaskPlan(idx.ALL_LESSONS[0], {
      ...emptyModuleState(),
      level,
      needsConsolidation
    });
  const p1 = mkPlan(1);
  const p2 = mkPlan(2);
  const p3 = mkPlan(3);
  const pc = mkPlan(2, true);
  log(
    'L1=实物支架、L2=图形支架、L3=算式、巩固=实物',
    p1.scaffold === 'concrete' && p2.scaffold === 'visual' && p3.scaffold === 'symbolic' && pc.scaffold === 'concrete',
    `L1=${p1.scaffold} L2=${p2.scaffold} L3=${p3.scaffold} 巩固=${pc.scaffold}`
  );

  // ===== 6. 减法提示四分支 + 加法提示 =====
  const hints = {
    direct: playground.buildSubtractionHint(8, 3),
    exact: playground.buildSubtractionHint(13, 3),
    noBorrow: playground.buildSubtractionHint(18, 3),
    borrow: playground.buildSubtractionHint(13, 5)
  };
  log(
    '减法提示区分 ≤10 / 个位刚好拿完 / 不退位 / 退位平十',
    hints.direct.includes('直接拿走') &&
      hints.exact.includes('正好拿走') &&
      hints.noBorrow.includes('个位 8 减 3') &&
      hints.borrow.includes('先从 13 里拿走散的 3 个'),
    JSON.stringify(hints)
  );
  const addHint = playground.buildAdditionHint(3, 9);
  log(
    'V2.3.5 加法提示对小数加大数（3+9）按看大数拆小数引导',
    addHint.includes('9') && addHint.includes('10'),
    addHint
  );

  // ===== 7. 山海经角色库 & 神话课边界 =====
  const shanhai = familyWorlds.FAMILY_WORLDS.shanhai.characters;
  const shanhaiIds = shanhai.map((c) => c.id);
  log(
    '山海经角色库包含 14 位角色与鲲鹏/当康/毕方',
    shanhai.length >= 14 &&
      ['kunpeng', 'dangkang', 'bifang'].every((id) => shanhaiIds.includes(id)),
    `count=${shanhai.length} ids=${shanhaiIds.join(',')}`
  );
  log(
    'SH03–SH05 绑定专属角色',
    familyWorlds.MYTH_COMPANION_IDS.SH03 === 'kunpeng' &&
      familyWorlds.MYTH_COMPANION_IDS.SH04 === 'dangkang' &&
      familyWorlds.MYTH_COMPANION_IDS.SH05 === 'bifang',
    `SH03=${familyWorlds.MYTH_COMPANION_IDS.SH03} SH04=${familyWorlds.MYTH_COMPANION_IDS.SH04} SH05=${familyWorlds.MYTH_COMPANION_IDS.SH05}`
  );
  log(
    'V2.3.5 课程口径：ALL_LESSONS=120（72+48），MYTH_LESSONS=10 独立探索课',
    idx.ALL_LESSONS.length === 120 && mythWorld.MYTH_LESSONS.length === 10,
    `all=${idx.ALL_LESSONS.length} myth=${mythWorld.MYTH_LESSONS.length}`
  );

  // ===== 8. V2.3.5 全量 130 课 sort-order 固定槽位引用完整性 =====
  const fullLessons = [...idx.ALL_LESSONS, ...mythWorld.MYTH_LESSONS];
  const brokenSortTasks = [];
  for (const lesson of fullLessons) {
    for (const t of lesson.tasks) {
      if (t.engine === 'sort-order' && t.mode === 'fill-blanks') {
        const ids = new Set(t.tokens.map((x) => x.id));
        for (const s of t.slots || []) {
          if (s.fixedTokenId && !ids.has(s.fixedTokenId)) {
            brokenSortTasks.push(`${t.id}:${s.fixedTokenId}`);
          }
        }
      }
    }
  }
  const ng03t4 = idx.ALL_LESSONS.find((l) => l.id === 'NG03').tasks.find((t) => t.id === 'NG03-T4');
  const ng05t5 = idx.ALL_LESSONS.find((l) => l.id === 'NG05').tasks.find((t) => t.id === 'NG05-T5');
  log(
    'V2.3.5 全量 130 课 fill-blanks 固定槽位 100% 匹配 tokens（NG03-T4 / NG05-T5 已修复）',
    brokenSortTasks.length === 0 &&
      ['11', '13', '17', '19'].every((k) => ng03t4.tokens.some((x) => x.id === k)) &&
      ['11', '13', '15', '19'].every((k) => ng05t5.tokens.some((x) => x.id === k)),
    `broken=${brokenSortTasks.length} ng03t4Tokens=${ng03t4.tokens.length} ng05t5Tokens=${ng05t5.tokens.length}`
  );

  // ===== 9. V2.3.5 多标签合并：重复 incoming 与 200 条淘汰尾记录不虚增星星 =====
  const dupBase = storage.createDefaultProgress();
  dupBase.stars = 10;
  const dupIncoming = storage.createDefaultProgress();
  const dupRec = record('D01', 'number', { completedAt: '2026-12-22T09:00:00.000Z', starsEarned: 4 });
  dupIncoming.lessonHistory = [dupRec, { ...dupRec }];
  const dupMerged = storage.mergeProgressSnapshots(dupBase, dupIncoming);
  log(
    'V2.3.5 多标签合并遇到重复 incoming 记录只加一次星',
    dupMerged.stars === 14 && dupMerged.lessonHistory.length === 1,
    `stars=${dupMerged.stars} history=${dupMerged.lessonHistory.length}`
  );

  const capBase = storage.createDefaultProgress();
  capBase.stars = 600;
  capBase.lessonHistory = Array.from({ length: 200 }, (_, i) => {
    const ts = new Date(Date.UTC(2026, 11, 20, 0, 0, 0) - i * 60_000).toISOString();
    return record(`D${String((i % 12) + 1).padStart(2, '0')}`, 'number', { completedAt: ts, starsEarned: 3 });
  });
  const capIncoming = storage.createDefaultProgress();
  capIncoming.stars = 597;
  capIncoming.lessonHistory = [
    ...capBase.lessonHistory.slice(1),
    record('D01', 'number', { completedAt: '2026-11-01T00:00:00.000Z', starsEarned: 3 })
  ];
  const capMerged = storage.mergeProgressSnapshots(capBase, capIncoming);
  log(
    'V2.3.5 多标签合并在 200 条历史满额时不因已淘汰旧尾记录重复加星',
    capMerged.stars === 600 && capMerged.lessonHistory.length === 200,
    `stars=${capMerged.stars} history=${capMerged.lessonHistory.length}`
  );
} catch (err) {
  log('V2.3.5 纯函数套件未抛异常', false, String(err && err.stack ? err.stack.split('\n')[0] : err));
} finally {
  await server.close();
}

const passed = results.filter((r) => r.ok).length;
console.log(`\n=== V2.3.5 UNIT SUMMARY: ${passed}/${results.length} passed ===`);
if (passed !== results.length) process.exitCode = 1;
