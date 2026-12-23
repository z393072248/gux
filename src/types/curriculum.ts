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

export interface ChoiceOption {
  id: string;
  label: string;
  emoji?: string;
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
  strategy?: MathStrategy;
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
  /** V2.3：本节尝试过的计算策略集合（仅观察记录） */
  strategiesUsed?: MathStrategy[];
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
  moduleStates: Record<ModuleId, ModuleAdaptiveState>;
  lessonHistory: LessonCompletionRecord[];
  labNotes: ThinkingLabNote[];
  lastPlayedDate: string | null;
}
