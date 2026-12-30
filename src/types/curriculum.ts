export type ModuleId = 'number' | 'pattern' | 'logic' | 'space' | 'life' | 'shanhai';
export type AdaptiveLevel = 1 | 2 | 3 | 4;
export type CurriculumStage = 1 | 2 | 3 | 4;
export type GrowthRegionId =
  | 'garden'
  | 'split'
  | 'add'
  | 'sub'
  | 'maketen'
  | 'bridge'
  | 'shop'
  | 'challenge';
export type MathStrategy = 'direct-count' | 'decompose' | 'make-ten' | 'inverse' | 'mixed';
/**
 * V2.3.2：孩子实际操作中「观察到的」策略。
 * 与题目配置里的 strategyTag（建议策略）严格分离：
 * - 只有引擎能给出操作证据时才记录（如凑十 / 平十 / 破十 / 混合拆分）；
 * - 证据不足一律记为 'unknown'，绝不根据题目配置或「答对了」反推。
 */
export type ObservedStrategy =
  | 'make-ten'
  | 'flat-ten'
  | 'break-ten'
  | 'mixed-split'
  | 'direct-count'
  | 'inverse'
  | 'unknown';
export type TransferStatus = 'passed' | 'needs-practice' | 'not-tested';
export type ExpressionLevel = 'explained' | 'demonstrated' | 'guided' | 'skipped';

export type TaskEngineType =
  | 'choice'
  | 'quantity'
  | 'sort-order'
  | 'shape-puzzle'
  | 'grid-path'
  | 'thinking-lab'
  | 'chase-maze'
  | 'make-ten'
  | 'number-jump'
  | 'code-lock';

export interface VisualSpec {
  kind:
    | 'emoji-row'
    | 'apple-groups'
    | 'compare-bars'
    | 'balance-scale'
    | 'number-line'
    | 'train-pattern'
    | 'animal-line'
    | 'clock'
    | 'shapes-gallery'
    | 'coin-shop'
    | 'clue-cards'
    | 'ten-frame'
    | 'matrix-grid'
    | 'cube-stack'
    | 'bar-chart'
    | 'venn-diagram'
    | 'part-whole';
  data: Record<string, unknown>;
}

export type ChoiceVisualCuePart = {
  emoji?: string;
  text?: string;
  color?: string;
};

/** V2.4.4：选择题选项的视觉锚点（图/色块/符号/钟面/小棒/组合图标）。 */
export type ChoiceVisualCue =
  | { kind: 'color'; color: string }
  | { kind: 'emoji'; emoji: string }
  | { kind: 'symbol'; symbol: string; tone?: 'neutral' | 'yes' | 'no' }
  | { kind: 'combo'; parts: ChoiceVisualCuePart[] }
  | { kind: 'clock'; hour: number; minute: number }
  | { kind: 'sticks'; tens: number; ones: number };

export interface ChoiceOption {
  id: string;
  label: string;
  emoji?: string;
  /** V2.4.4：不认字也能区分选项的视觉提示；保留中文标签用于家长/后续识字。 */
  visualCue?: ChoiceVisualCue;
  distractorPurpose?: string;
}

export interface BaseTask {
  id: string;
  title: string;
  prompt: string;
  engine: TaskEngineType;
  difficulty: AdaptiveLevel;
  isTransfer?: boolean;
  hint: string;
  concreteTip?: string;
  successMessage: string;
  explanation: string;
  visual?: VisualSpec;
  /** V2.3 成长世界：记录孩子使用的计算策略（仅观察，不打分） */
  strategyTag?: MathStrategy;
  /** V2.3 成长世界：便于自动化校验的算式真值（如 "8+5=13" 或 "15=10+5"） */
  mathCheck?: string;
}

export interface ChoiceTask extends BaseTask {
  engine: 'choice';
  options: ChoiceOption[];
  validAnswers: string[];
  allowAnyValidNote?: string;
}

export interface QuantityBucket {
  id: string;
  label: string;
  emoji: string;
  targetCount?: number;
}

export interface QuantityTask extends BaseTask {
  engine: 'quantity';
  mode: 'distribute-exact' | 'decompose-discover' | 'adjust-count';
  itemEmoji: string;
  itemName: string;
  totalItems: number;
  initialCount?: number;
  targetTotal?: number;
  requiredUniqueSolutions?: number;
  forbidZero?: boolean;
  buckets: QuantityBucket[];
}

export interface SortToken {
  id: string;
  label: string;
  emoji: string;
  color?: string;
}

export interface MatrixCellSpec {
  r: number;
  c: number;
  fixedTokenId?: string;
  expectedTokenIds?: string[];
}

export interface SortOrderTask extends BaseTask {
  engine: 'sort-order';
  mode: 'order-all' | 'fill-blanks' | 'fix-one' | 'create-pattern' | 'matrix-fill';
  tokens: SortToken[];
  slots?: Array<{ id: string; fixedTokenId?: string; expectedTokenIds?: string[] }>;
  sequence?: string[];
  brokenIndex?: number;
  expectedReplacementIds?: string[];
  validOrders?: string[][];
  minPatternLength?: number;
  // matrix-fill mode (3x3 patterns, 3x3 logic matching, 4x4 color/shape Sudoku)
  gridRows?: number;
  gridCols?: number;
  rowHeaders?: string[];
  colHeaders?: string[];
  matrixCells?: MatrixCellSpec[];
  sudokuCheck?: boolean;
}

export interface ShapePiece {
  id: string;
  shape: 'triangle-up' | 'triangle-left' | 'triangle-right' | 'square' | 'rectangle' | 'circle' | 'semicircle';
  color: string;
  label: string;
  rotatable?: boolean;
  initialRotation?: 0 | 90 | 180 | 270;
}

export interface ShapeTargetSlot {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  acceptsShapes: ShapePiece['shape'][];
  acceptedRotations?: number[];
  hintLabel?: string;
}

export interface ShapePuzzleTask extends BaseTask {
  engine: 'shape-puzzle';
  mode: 'compose' | 'mirror-symmetry';
  boardWidth?: number;
  boardHeight?: number;
  pieces?: ShapePiece[];
  slots?: ShapeTargetSlot[];
  gridRows?: number;
  gridCols?: number;
  leftPattern?: Array<{ r: number; c: number; color: string }>;
  palette?: string[];
}

export interface GridCoord {
  r: number;
  c: number;
}

export interface GridPathTask extends BaseTask {
  engine: 'grid-path';
  rows: number;
  cols: number;
  start: GridCoord;
  goal: GridCoord;
  goalEmoji: string;
  moverEmoji: string;
  obstacles: Array<GridCoord & { emoji: string }>;
  mustCollect?: Array<GridCoord & { emoji: string }>;
  requireShortest?: boolean;
  maxSteps?: number;
  requireDistinctPaths?: number;
}

export type ChaseMazeDirection = 'up' | 'down' | 'left' | 'right';
export type ChaseMazePropKind = 'box' | 'bait';

export interface ChaseMazeTask extends BaseTask {
  engine: 'chase-maze';
  rows: number;
  cols: number;
  start: GridCoord;
  goal: GridCoord;
  tom: GridCoord;
  baseDir: ChaseMazeDirection;
  sight: number;
  walls: GridCoord[];
  cheeses: GridCoord[];
  inventory: ChaseMazePropKind[];
  hintText: string;
  parentQ?: string;
}

export interface ThinkingLabTask extends BaseTask {
  engine: 'thinking-lab';
  labMode:
    | 'split-items'
    | 'free-maze'
    | 'block-tower'
    | 'move-one-block'
    | 'secret-pattern'
    | 'market-budget'
    | 'free-tangram'
    | 'balance-lab'
    | 'free-sudoku'
    | 'shape-cut'
    | 'week-planner';
  config: Record<string, unknown>;
  guidingQuestions: string[];
}

export interface MakeTenTask extends BaseTask {
  engine: 'make-ten';
  /** add: 从右组拖到左组凑满 10；subtract: 把物品拿走做退位减 */
  mode: 'add' | 'subtract';
  leftCount: number;
  rightCount: number;
  totalCount: number;
  subtractCount?: number;
  itemEmoji: string;
  itemName: string;
  choices: number[];
  validAnswers: string[];
}

export interface NumberJumpTask extends BaseTask {
  engine: 'number-jump';
  start: number;
  /** 正数向右跳（加法），负数向左跳（减法） */
  delta: number;
  min: number;
  max: number;
  jumperEmoji: string;
}

export interface CodeLockTask extends BaseTask {
  engine: 'code-lock';
  digits: number;
  initialDigits?: string;
  validAnswers: string[];
  lockEmoji?: string;
}

export type LessonTask =
  | ChoiceTask
  | QuantityTask
  | SortOrderTask
  | ShapePuzzleTask
  | GridPathTask
  | ThinkingLabTask
  | ChaseMazeTask
  | MakeTenTask
  | NumberJumpTask
  | CodeLockTask;

export interface Lesson {
  id: string;
  code: string;
  moduleId: ModuleId;
  stage?: CurriculumStage;
  /** V2.3 数字王国·20以内成长世界：所属主题区域（旧课程无此字段） */
  regionId?: GrowthRegionId;
  /** V2.3 区域内的课程序号 1-6 */
  regionOrder?: number;
  /** V2.3.2 万国山海经·世界神话生物探索区域（希腊/北欧/埃及/日本/世界传说海域） */
  mythRegionId?: MythRegionId;
  /** V2.3.2 文化来源说明，如「希腊神话·公元前 8 世纪《神谱》」 */
  cultureSource?: string;
  /** V2.3.2 传说与现实区分说明 */
  legendNote?: string;
  week: number;
  order: number;
  title: string;
  subtitle: string;
  story: string;
  mascot: string;
  learningGoal: string;
  reflectionPrompt?: string;
  estimatedMinutes: number;
  recommendedLevel: AdaptiveLevel;
  rewardDecoration: {
    id: string;
    name: string;
    emoji: string;
  };
  tasks: LessonTask[];
}

export type MythRegionId = 'greek' | 'norse' | 'egypt' | 'japan' | 'world-sea';

export interface ModuleMeta {
  id: ModuleId;
  name: string;
  englishName: string;
  emoji: string;
  mascot: string;
  tagline: string;
  color: string;
  accent: string;
  position: { x: number; y: number };
}

export interface TaskAttemptRecord {
  taskId: string;
  engine: TaskEngineType;
  attempts: number;
  usedHint: boolean;
  completedIndependently: boolean;
  isTransfer: boolean;
  timestamp: string;
  /** @deprecated V2.3.0/2.3.1 旧字段，等价于题目建议策略；导入时迁移为 plannedStrategy，不再作为实际策略使用 */
  strategy?: MathStrategy;
  /** V2.3.2：题目设计时建议使用的策略（来自 task.strategyTag，不代表孩子真的用了） */
  plannedStrategy?: MathStrategy | null;
  /** V2.3.2：引擎在操作过程中观察到的策略；无充分证据时为 'unknown' */
  observedStrategy?: ObservedStrategy;
  /** V2.3.2：是否有操作证据支持 observedStrategy（false 表示未知/未观察） */
  strategyObserved: boolean;
}

export interface LessonCompletionRecord {
  lessonId: string;
  lessonTitle: string;
  moduleId: ModuleId;
  completedAt: string;
  durationSeconds: number;
  starsEarned: number;
  independentTasks: number;
  hintedTasks: number;
  multiAttemptTasks: number;
  transferStatus: TransferStatus;
  /** @deprecated kept for backwards compatibility with v1 exports */
  transferPassed?: boolean;
  expressionLevel?: ExpressionLevel;
  expressionNote?: string;
  totalTasks: number;
  taskRecords: TaskAttemptRecord[];
  /** V2.3：本节出现过的建议策略集合（历史字段，语义等同 plannedStrategy 集合） */
  strategiesUsed?: MathStrategy[];
  /** V2.3.2：本节实际观察到的策略集合（仅含 strategyObserved=true 的记录） */
  observedStrategies?: ObservedStrategy[];
}

export interface ThinkingLabNote {
  id: string;
  challengeId: string;
  challengeTitle: string;
  createdAt: string;
  methodsTried: number;
  childSummary: string;
  expressionLevel?: ExpressionLevel;
  parentNote: string;
}

export interface ModuleAdaptiveState {
  level: AdaptiveLevel;
  completedLessonIds: string[];
  independentStreak: number;
  transferPassedCount: number;
  enginesMastered: TaskEngineType[];
  needsConsolidation: boolean;
}

export interface AppProgressData {
  schemaVersion: number;
  stars: number;
  unlockedDecorations: string[];
  soundEnabled: boolean;
  speechEnabled: boolean;
  dailyGoalMinutes: number;
  /** 经典 72 课的自适应状态 */
  moduleStates: Record<ModuleId, ModuleAdaptiveState>;
  /** V2.3.2：成长世界 48 课独立的自适应状态，不与经典线互相触发升级 */
  growthModuleStates: Record<ModuleId, ModuleAdaptiveState>;
  lessonHistory: LessonCompletionRecord[];
  labNotes: ThinkingLabNote[];
  lastPlayedDate: string | null;
}
