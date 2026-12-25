import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChaseMazeDirection,
  ChaseMazePropKind,
  ChaseMazeTask,
  GridCoord
} from '../../types/curriculum';
import { soundEngine } from '../../utils/sound';
import { EmojiGlyph } from '../common/EmojiGlyph';
import { resolveFamilySkinSrc, useFamilySkin } from '../../utils/familyAssets';
import { CharacterMood } from '../../data/familyWorlds';

type Coord = [number, number];
type JerryMood = 'idle' | 'happy' | 'hide' | 'bonk' | 'celebrate';
type TomMood = 'idle' | 'bait' | 'surprise' | 'dizzy';
type BubbleTone = '' | 'good' | 'bonk' | 'hint';
type DragKind = 'jerry' | ChaseMazePropKind;

interface ChaseMazeEngineProps {
  task: ChaseMazeTask;
  solved: boolean;
  onAttemptWrong: (nudge?: string) => void;
  onMilestone?: (msg: string) => void;
  onComplete: () => void;
  onNext?: () => void;
  nextLabel?: string;
  onHintUsed?: () => void;
}

interface DragState {
  kind: DragKind;
  fromPlaced: boolean;
  pointerId: number;
  startX: number;
  startY: number;
  active: boolean;
  overCell: Coord | null;
}

interface HintSolution {
  path: Coord[];
  suggestions: Array<{ kind: ChaseMazePropKind; r: number; c: number }>;
}

const DIRS: Record<ChaseMazeDirection, Coord> = {
  up: [-1, 0],
  down: [1, 0],
  left: [0, -1],
  right: [0, 1]
};

const DIR_ARROW: Record<ChaseMazeDirection, string> = {
  up: '⬆️',
  down: '⬇️',
  left: '⬅️',
  right: '➡️'
};

const keyOf = (r: number, c: number) => `${r},${c}`;
const toTuple = (p: GridCoord): Coord => [p.r, p.c];
const sameCoord = (a: Coord | null, b: Coord | null) => Boolean(a && b && a[0] === b[0] && a[1] === b[1]);
const inBounds = (r: number, c: number, rows: number, cols: number) => r >= 0 && r < rows && c >= 0 && c < cols;

/* ==================== Original hand-drawn SVG characters (zero third-party copyrighted assets) ==================== */

function JerrySvg() {
  return (
    <svg viewBox="0 0 80 80" className="chase-char-svg" aria-hidden="true">
      <path d="M18 56 Q4 52 10 38" fill="none" stroke="#b57a4a" strokeWidth="4" strokeLinecap="round" />
      <circle cx="24" cy="24" r="14" fill="#b87a46" stroke="#5d381b" strokeWidth="3" />
      <circle cx="24" cy="24" r="8" fill="#f6c4b0" />
      <circle cx="56" cy="24" r="14" fill="#b87a46" stroke="#5d381b" strokeWidth="3" />
      <circle cx="56" cy="24" r="8" fill="#f6c4b0" />
      <ellipse cx="40" cy="46" rx="22" ry="20" fill="#c78852" stroke="#5d381b" strokeWidth="3" />
      <ellipse cx="40" cy="54" rx="13" ry="10" fill="#f3d8b8" />
      <circle cx="32" cy="41" r="4.2" fill="#2b211a" />
      <circle cx="33.5" cy="39.5" r="1.5" fill="#fff" />
      <circle cx="48" cy="41" r="4.2" fill="#2b211a" />
      <circle cx="49.5" cy="39.5" r="1.5" fill="#fff" />
      <ellipse cx="40" cy="49" rx="4.2" ry="3" fill="#3a2318" />
      <path d="M35 55 Q40 60 45 55" fill="none" stroke="#5d381b" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="20" y1="47" x2="31" y2="49" stroke="#5d381b" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="20" y1="53" x2="31" y2="52" stroke="#5d381b" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="60" y1="47" x2="49" y2="49" stroke="#5d381b" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="60" y1="53" x2="49" y2="52" stroke="#5d381b" strokeWidth="1.8" strokeLinecap="round" />
      <ellipse cx="29" cy="65" rx="7" ry="4" fill="#d99f6c" stroke="#5d381b" strokeWidth="2" />
      <ellipse cx="51" cy="65" rx="7" ry="4" fill="#d99f6c" stroke="#5d381b" strokeWidth="2" />
    </svg>
  );
}

function TomSvg({ facing, mood }: { facing: ChaseMazeDirection; mood: TomMood }) {
  const rot = facing === 'left' ? -10 : facing === 'right' ? 10 : facing === 'up' ? -4 : 4;
  const eyeOffsetX = facing === 'left' ? -3 : facing === 'right' ? 3 : 0;
  const eyeOffsetY = facing === 'up' ? -2.5 : facing === 'down' ? 2.5 : 0;
  const mouth =
    mood === 'bait' ? (
      <path d="M33 55 Q40 63 47 55" fill="#e97272" stroke="#303846" strokeWidth="2.2" />
    ) : mood === 'surprise' ? (
      <ellipse cx="40" cy="56" rx="5.5" ry="6.5" fill="#e97272" stroke="#303846" strokeWidth="2.2" />
    ) : mood === 'dizzy' ? (
      <path d="M33 57 Q37 53 40 57 Q43 61 47 57" fill="none" stroke="#303846" strokeWidth="2.5" strokeLinecap="round" />
    ) : (
      <path d="M34 55 Q40 58 46 55" fill="none" stroke="#303846" strokeWidth="2.4" strokeLinecap="round" />
    );
  return (
    <svg viewBox="0 0 80 80" className="chase-char-svg" style={{ transform: `rotate(${rot}deg)` }} aria-hidden="true">
      <polygon points="18,32 23,8 37,24" fill="#6f89a8" stroke="#303846" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="22,29 25,15 33,24" fill="#f3b6be" />
      <polygon points="62,32 57,8 43,24" fill="#6f89a8" stroke="#303846" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="58,29 55,15 47,24" fill="#f3b6be" />
      <ellipse cx="40" cy="47" rx="25" ry="22" fill="#7c98b6" stroke="#303846" strokeWidth="3" />
      <ellipse cx="40" cy="54" rx="16" ry="11" fill="#edf2f7" />
      {mood === 'dizzy' ? (
        <>
          <text x="27" y="43" fontSize="14" fontWeight="900" fill="#2b2d42">×</text>
          <text x="45" y="43" fontSize="14" fontWeight="900" fill="#2b2d42">×</text>
        </>
      ) : (
        <>
          <ellipse cx="32" cy="40" rx="6" ry="7" fill="#fff7b8" stroke="#303846" strokeWidth="2" />
          <circle cx={32 + eyeOffsetX} cy={40 + eyeOffsetY} r="3.2" fill="#222" />
          <ellipse cx="48" cy="40" rx="6" ry="7" fill="#fff7b8" stroke="#303846" strokeWidth="2" />
          <circle cx={48 + eyeOffsetX} cy={40 + eyeOffsetY} r="3.2" fill="#222" />
        </>
      )}
      <polygon points="35,48 45,48 40,53" fill="#3a4559" />
      {mouth}
      <line x1="12" y1="49" x2="26" y2="51" stroke="#303846" strokeWidth="2" strokeLinecap="round" />
      <line x1="13" y1="56" x2="26" y2="54" stroke="#303846" strokeWidth="2" strokeLinecap="round" />
      <line x1="68" y1="49" x2="54" y2="51" stroke="#303846" strokeWidth="2" strokeLinecap="round" />
      <line x1="67" y1="56" x2="54" y2="54" stroke="#303846" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CheeseSvg({ bait = false }: { bait?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className={`chase-cheese-svg ${bait ? '' : 'chase-cheese-float'}`} aria-hidden="true">
      <path
        d="M10 40 L34 14 L56 30 L56 48 L10 48 Z"
        fill={bait ? '#ffa62b' : '#ffd13b'}
        stroke="#a86800"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M10 40 L34 14 L56 30 L10 40 Z" fill={bait ? '#ffcb69' : '#ffe680'} />
      <circle cx="24" cy="42" r="4" fill="#d98b00" opacity="0.65" />
      <circle cx="38" cy="39" r="5.5" fill="#d98b00" opacity="0.65" />
      <circle cx="48" cy="43" r="3" fill="#d98b00" opacity="0.65" />
      {bait && (
        <path d="M22 14 Q25 8 22 4 M32 11 Q35 6 32 2" fill="none" stroke="#ff6b6b" strokeWidth="2.5" strokeLinecap="round" />
      )}
    </svg>
  );
}

function BoxSvg() {
  return (
    <svg viewBox="0 0 64 64" className="chase-prop-svg" aria-hidden="true">
      <rect x="8" y="14" width="48" height="40" rx="7" fill="#d99f62" stroke="#6f4421" strokeWidth="3" />
      <path d="M8 24 L56 24" stroke="#6f4421" strokeWidth="2.5" />
      <rect x="26" y="14" width="12" height="18" fill="#f3d8a8" stroke="#9d6d3b" strokeWidth="1.5" />
      <text x="32" y="46" textAnchor="middle" fontSize="13" fontWeight="900" fill="#6f4421">挡</text>
    </svg>
  );
}

function HoleSvg() {
  return (
    <svg viewBox="0 0 64 64" className="chase-hole-svg" aria-hidden="true">
      <path d="M14 54 L14 34 A18 18 0 0 1 50 34 L50 54 Z" fill="#463225" stroke="#8b5d3b" strokeWidth="4" />
      <path d="M20 54 L20 36 A12 12 0 0 1 44 36 L44 54 Z" fill="#231811" />
      <text x="32" y="17" textAnchor="middle" fontSize="11" fontWeight="900" fill="#2d7a53">家</text>
    </svg>
  );
}

/* ==================== V2.3.2 家庭角色接入（猫鼠迷宫实际玩法） ==================== */

function tomSkinMood(mood: TomMood): CharacterMood {
  if (mood === 'bait') return 'happy';
  if (mood === 'surprise') return 'surprised';
  if (mood === 'dizzy') return 'think';
  return 'idle';
}

function jerrySkinMood(mood: JerryMood): CharacterMood {
  if (mood === 'celebrate') return 'celebrate';
  if (mood === 'bonk' || mood === 'hide') return 'surprised';
  if (mood === 'happy') return 'happy';
  return 'idle';
}

/** 汤姆精灵：家庭素材存在时用家庭图片，缺失则回退原创 SVG（不破图） */
function TomSprite({ facing, mood }: { facing: ChaseMazeDirection; mood: TomMood }) {
  const skin = useFamilySkin('tom');
  const src = resolveFamilySkinSrc(skin || undefined, tomSkinMood(mood));
  if (src) {
    return (
      <img
        src={src}
        alt="汤姆"
        className="chase-char-svg chase-char-photo"
        data-testid="chase-tom-family"
        data-skin="family"
        draggable={false}
      />
    );
  }
  return <TomSvg facing={facing} mood={mood} />;
}

/** 杰瑞精灵：同上，家庭角色替换会同时影响故事页和迷宫实际角色 */
function JerrySprite({ mood }: { mood: JerryMood }) {
  const skin = useFamilySkin('jerry');
  const src = resolveFamilySkinSrc(skin || undefined, jerrySkinMood(mood));
  if (src) {
    return (
      <img
        src={src}
        alt="杰瑞"
        className="chase-char-svg chase-char-photo"
        data-testid="chase-jerry-family"
        data-skin="family"
        draggable={false}
      />
    );
  }
  return <JerrySvg />;
}

/* ==================== Engine ==================== */

export const ChaseMazeEngine: React.FC<ChaseMazeEngineProps> = ({
  task,
  solved,
  onAttemptWrong,
  onMilestone,
  onComplete,
  onNext,
  nextLabel,
  onHintUsed
}) => {
  const rows = task.rows;
  const cols = task.cols;
  // V2.2.2：稳定棋盘数据结构引用，避免拖拽高频重渲染时反复创建数组 / Set 触发依赖抖动
  const walls = useMemo<Coord[]>(() => task.walls.map(toTuple), [task.walls]);
  const cheeses = useMemo<Coord[]>(() => task.cheeses.map(toTuple), [task.cheeses]);
  const inventory = task.inventory;
  const startPos = useMemo<Coord>(() => toTuple(task.start), [task.start]);
  const goalPos = useMemo<Coord>(() => toTuple(task.goal), [task.goal]);
  const tomPos = useMemo<Coord>(() => toTuple(task.tom), [task.tom]);

  const wallSet = useMemo(() => new Set(walls.map(([r, c]) => keyOf(r, c))), [walls]);
  const cheeseKeySet = useMemo(() => new Set(cheeses.map(([r, c]) => keyOf(r, c))), [cheeses]);

  const [jerry, setJerry] = useState<Coord>([startPos[0], startPos[1]]);
  const [pathHist, setPathHist] = useState<Coord[]>([[startPos[0], startPos[1]]]);
  const [collected, setCollected] = useState<Set<string>>(new Set());
  const [placedBox, setPlacedBox] = useState<Coord | null>(null);
  const [placedBait, setPlacedBait] = useState<Coord | null>(null);
  const [selectedProp, setSelectedProp] = useState<ChaseMazePropKind | null>(null);
  const [won, setWon] = useState(false);
  const [jerryMood, setJerryMood] = useState<JerryMood>('idle');
  const [tomMood, setTomMood] = useState<TomMood>('idle');
  const [hintLevel, setHintLevel] = useState(0);
  const [hintPath, setHintPath] = useState<Set<string>>(new Set());
  const [hintSuggestions, setHintSuggestions] = useState<Array<{ kind: ChaseMazePropKind; r: number; c: number }>>([]);
  const [solvedSigs, setSolvedSigs] = useState<Set<string>>(new Set());
  const [bubble, setBubble] = useState<{ en: string; zh: string; tone: BubbleTone }>({
    en: "Shh! Let's sneak for cheese!",
    zh: '先帮杰瑞放道具挡住或引开汤姆，再收集奶酪回洞！',
    tone: ''
  });
  const [dragGhost, setDragGhost] = useState<{ kind: DragKind; x: number; y: number } | null>(null);
  const [hoverCell, setHoverCell] = useState<{ cell: Coord; ok: boolean } | null>(null);

  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const resetTimerRef = useRef<number | null>(null);
  const suppressTimerRef = useRef<number | null>(null);
  const firstWinRef = useRef(false);
  // V2.2.2：全局 pointer / keydown 监听只挂载一次，通过 ref 读取每次渲染的最新棋盘与拖拽逻辑
  const dragHandlersRef = useRef<{
    move: (e: PointerEvent) => void;
    finish: (e: PointerEvent, cancelled: boolean) => void;
  }>({
    move: () => undefined,
    finish: () => undefined
  });
  const keyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => undefined);

  const clearTimers = useCallback(() => {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      if (suppressTimerRef.current !== null) window.clearTimeout(suppressTimerRef.current);
    };
  }, [clearTimers]);

  const computeTom = useCallback(
    (boxPos: Coord | null, baitPos: Coord | null): { facing: ChaseMazeDirection; watched: Set<string>; lured: boolean } => {
      const [tr, tc] = tomPos;
      let facing: ChaseMazeDirection = task.baseDir;
      let lured = false;
      if (baitPos) {
        const [br, bc] = baitPos;
        if (br === tr && bc !== tc) {
          facing = bc > tc ? 'right' : 'left';
          lured = true;
        } else if (bc === tc && br !== tr) {
          facing = br > tr ? 'down' : 'up';
          lured = true;
        }
      }
      const [dr, dc] = DIRS[facing];
      const watched = new Set<string>();
      for (let s = 1; s <= task.sight; s++) {
        const nr = tr + dr * s;
        const nc = tc + dc * s;
        if (!inBounds(nr, nc, rows, cols)) break;
        const k = keyOf(nr, nc);
        if (wallSet.has(k)) break;
        if (boxPos && boxPos[0] === nr && boxPos[1] === nc) break;
        watched.add(k);
      }
      return { facing, watched, lured };
    },
    [rows, cols, task.baseDir, task.sight, tomPos, wallSet]
  );

  const canPlacePropWith = useCallback(
    (r: number, c: number, kind: ChaseMazePropKind, boxPos: Coord | null, baitPos: Coord | null, jPos: Coord): boolean => {
      if (!inBounds(r, c, rows, cols)) return false;
      if (r === jPos[0] && c === jPos[1]) return false;
      if (r === goalPos[0] && c === goalPos[1]) return false;
      if (r === tomPos[0] && c === tomPos[1]) return false;
      const k = keyOf(r, c);
      if (wallSet.has(k) || cheeseKeySet.has(k)) return false;
      if (kind === 'box' && baitPos && baitPos[0] === r && baitPos[1] === c) return false;
      if (kind === 'bait' && boxPos && boxPos[0] === r && boxPos[1] === c) return false;
      return true;
    },
    [rows, cols, goalPos, tomPos, wallSet, cheeseKeySet]
  );

  const canPlaceProp = useCallback(
    (r: number, c: number, kind: ChaseMazePropKind): boolean =>
      canPlacePropWith(r, c, kind, placedBox, placedBait, jerry),
    [canPlacePropWith, placedBox, placedBait, jerry]
  );

  const solveFromState = useCallback(
    (boxPos: Coord | null, baitPos: Coord | null, from: Coord, collectedSet: Set<string>): Coord[] | null => {
      const tom = computeTom(boxPos, baitPos);
      const cIdx = new Map<string, number>();
      cheeses.forEach(([r, c], i) => cIdx.set(keyOf(r, c), i));
      const fullMask = (1 << cheeses.length) - 1;
      let smask = 0;
      collectedSet.forEach((ck) => {
        const idx = cIdx.get(ck);
        if (idx !== undefined) smask |= 1 << idx;
      });

      const blocked = new Set<string>(wallSet);
      if (boxPos) blocked.add(keyOf(boxPos[0], boxPos[1]));
      blocked.add(keyOf(tomPos[0], tomPos[1]));
      tom.watched.forEach((k) => blocked.add(k));

      const startKey = keyOf(from[0], from[1]);
      if (blocked.has(startKey)) return null;

      const queue: Array<{ r: number; c: number; mask: number; trail: Coord[] }> = [
        { r: from[0], c: from[1], mask: smask, trail: [from] }
      ];
      const seen = new Set<string>([`${startKey}|${smask}`]);
      let head = 0;
      while (head < queue.length) {
        const cur = queue[head++];
        if (cur.r === goalPos[0] && cur.c === goalPos[1] && cur.mask === fullMask) return cur.trail;
        for (const [dr, dc] of Object.values(DIRS)) {
          const nr = cur.r + dr;
          const nc = cur.c + dc;
          if (!inBounds(nr, nc, rows, cols)) continue;
          const nk = keyOf(nr, nc);
          if (blocked.has(nk)) continue;
          let nm = cur.mask;
          const idx = cIdx.get(nk);
          if (idx !== undefined) nm |= 1 << idx;
          const sig = `${nk}|${nm}`;
          if (!seen.has(sig)) {
            seen.add(sig);
            queue.push({ r: nr, c: nc, mask: nm, trail: [...cur.trail, [nr, nc]] });
          }
        }
      }
      return null;
    },
    [cheeses, cols, computeTom, goalPos, rows, tomPos, wallSet]
  );

  const bfsHintPath = useCallback(
    (boxPos: Coord | null, baitPos: Coord | null) => solveFromState(boxPos, baitPos, jerry, collected),
    [solveFromState, jerry, collected]
  );

  const findHintSolution = useCallback((): HintSolution | null => {
    const direct = bfsHintPath(placedBox, placedBait);
    if (direct) return { path: direct, suggestions: [] };

    const propKinds = (['box', 'bait'] as ChaseMazePropKind[]).filter((k) => inventory.includes(k));
    const candidatesFor = (kind: ChaseMazePropKind, otherBox: Coord | null, otherBait: Coord | null, jPos: Coord) => {
      const list: Coord[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (canPlacePropWith(r, c, kind, otherBox, otherBait, jPos)) list.push([r, c]);
        }
      }
      return list;
    };

    // 1) 单独放一种道具
    for (const kind of propKinds) {
      const otherBox = kind === 'box' ? null : placedBox;
      const otherBait = kind === 'bait' ? null : placedBait;
      for (const [r, c] of candidatesFor(kind, otherBox, otherBait, jerry)) {
        const nb = kind === 'box' ? ([r, c] as Coord) : otherBox;
        const nai = kind === 'bait' ? ([r, c] as Coord) : otherBait;
        const path = solveFromState(nb, nai, jerry, collected);
        if (path) {
          return { path, suggestions: [{ kind, r, c }] };
        }
      }
    }

    // 2) 同时摆两种道具（仅在关卡支持双道具时启用）
    if (propKinds.length === 2) {
      const boxCandidates = candidatesFor('box', null, placedBait, jerry);
      for (const [br, bc] of boxCandidates) {
        const baitCandidates = candidatesFor('bait', [br, bc], null, jerry);
        for (const [ar, ac] of baitCandidates) {
          const path = solveFromState([br, bc], [ar, ac], jerry, collected);
          if (path) {
            return {
              path,
              suggestions: [
                { kind: 'box', r: br, c: bc },
                { kind: 'bait', r: ar, c: ac }
              ]
            };
          }
        }
      }
    }
    return null;
  }, [bfsHintPath, placedBox, placedBait, inventory, rows, cols, canPlacePropWith, jerry, collected, solveFromState]);

  const scheduleMoodReset = (delay: number, lured: boolean) => {
    clearTimers();
    resetTimerRef.current = window.setTimeout(() => {
      setJerryMood('idle');
      setTomMood(lured ? 'bait' : 'idle');
      resetTimerRef.current = null;
    }, delay);
  };

  const loadLevel = (keepSols: boolean) => {
    clearTimers();
    dragRef.current = null;
    setDragGhost(null);
    setHoverCell(null);
    setJerry([startPos[0], startPos[1]]);
    setPathHist([[startPos[0], startPos[1]]]);
    setCollected(new Set());
    setPlacedBox(null);
    setPlacedBait(null);
    setSelectedProp(null);
    setWon(false);
    setJerryMood('idle');
    setTomMood('idle');
    setHintLevel(0);
    setHintPath(new Set());
    setHintSuggestions([]);
    if (keepSols) {
      setBubble({ en: "Let's try another way!", zh: '换一种摆法或路线试试看吧！', tone: 'hint' });
    } else {
      setBubble({
        en: "Shh! Let's sneak for cheese!",
        zh: '先帮杰瑞放道具挡住/引开汤姆，再收集奶酪回洞！',
        tone: ''
      });
    }
  };

  const placeProp = (kind: ChaseMazePropKind, r: number, c: number) => {
    if (won) return;
    if (!canPlaceProp(r, c, kind)) {
      soundEngine.playGentleNudge();
      setBubble({ en: 'Oops! Pick an empty tile!', zh: '这里已经有东西啦，放到空地板上试试！', tone: 'bonk' });
      return;
    }
    const nextBox = kind === 'box' ? ([r, c] as Coord) : placedBox;
    const nextBait = kind === 'bait' ? ([r, c] as Coord) : placedBait;
    setPlacedBox(nextBox);
    setPlacedBait(nextBait);
    setSelectedProp(null);

    const tom = computeTom(nextBox, nextBait);
    if (kind === 'bait') {
      if (tom.lured) {
        soundEngine.playPop();
        setTomMood('bait');
        setBubble({ en: 'Ooh, yummy cheese! Tom turned!', zh: '哈哈，汤姆被香奶酪吸引转头啦！快溜过去！', tone: 'good' });
      } else {
        soundEngine.playTap();
        setBubble({
          en: 'Try placing it beside or below Tom!',
          zh: '把香奶酪放在和汤姆同一排或同一列，他才能闻到哦！',
          tone: 'hint'
        });
      }
    } else {
      soundEngine.playPop();
      setBubble({ en: 'Nice cover! Now sneak past!', zh: '纸箱挡好啦！看看汤姆的视线是不是被挡住了？', tone: 'good' });
    }

    if (tom.watched.has(keyOf(jerry[0], jerry[1]))) {
      soundEngine.playGentleNudge();
      setTomMood('surprise');
      setJerryMood('bonk');
      setBubble({
        en: 'Whoa! Tom looked right at Jerry!',
        zh: '哎呀，汤姆转头正好看到杰瑞啦！换一格放诱饵吧！',
        tone: 'bonk'
      });
      onAttemptWrong('哎呀，汤姆转头正好看到杰瑞啦！换一格放诱饵，不着急～');
      scheduleMoodReset(650, tom.lured);
    }

    if (hintLevel >= 3) {
      const path = solveFromState(nextBox, nextBait, jerry, collected);
      setHintPath(new Set((path || []).map(([rr, cc]) => keyOf(rr, cc))));
      setHintSuggestions([]);
    }
  };

  const removeProp = (kind: ChaseMazePropKind) => {
    if (won) return;
    const nextBox = kind === 'box' ? null : placedBox;
    const nextBait = kind === 'bait' ? null : placedBait;
    setPlacedBox(nextBox);
    setPlacedBait(nextBait);
    soundEngine.playTap();
    const tom = computeTom(nextBox, nextBait);
    setTomMood(tom.lured ? 'bait' : 'idle');
    setBubble({ en: 'Picked it back up!', zh: '道具收回来啦，可以换个位置再放！', tone: '' });
    if (hintLevel >= 3) {
      setHintPath(new Set());
      setHintSuggestions([]);
    }
  };

  const moveJerryTo = (nr: number, nc: number) => {
    if (won) return;
    if (!inBounds(nr, nc, rows, cols)) return;
    if (Math.abs(nr - jerry[0]) + Math.abs(nc - jerry[1]) !== 1) return;

    const nk = keyOf(nr, nc);
    if (wallSet.has(nk) || (placedBox && placedBox[0] === nr && placedBox[1] === nc)) {
      soundEngine.playGentleNudge();
      setJerryMood('bonk');
      setBubble({ en: "Bonk! Something's in the way!", zh: '咚！前面有东西挡路，绕过去吧！', tone: 'bonk' });
      scheduleMoodReset(500, computeTom(placedBox, placedBait).lured);
      return;
    }

    if (nr === tomPos[0] && nc === tomPos[1]) {
      soundEngine.playGentleNudge();
      setTomMood('surprise');
      setJerryMood('bonk');
      setBubble({ en: 'Whoa! Too close to Tom!', zh: '哇，离汤姆太近啦！我们悄悄绕开他！', tone: 'bonk' });
      onAttemptWrong('哇，离汤姆太近啦！我们悄悄绕开他，再试试看～');
      scheduleMoodReset(600, computeTom(placedBox, placedBait).lured);
      return;
    }

    const tom = computeTom(placedBox, placedBait);
    if (tom.watched.has(nk)) {
      soundEngine.playGentleNudge();
      setTomMood('surprise');
      setJerryMood('bonk');
      setBubble({
        en: 'Oops! Tom spotted us!',
        zh: '嘻嘻，差点被汤姆发现！先用纸箱挡住或香奶酪引开他！',
        tone: 'bonk'
      });
      onAttemptWrong('嘻嘻，差点被汤姆发现！先用纸箱挡住，或者用香奶酪引开他～');
      scheduleMoodReset(650, tom.lured);
      return;
    }

    const nextCollected = new Set(collected);
    let gotCheese = false;
    if (cheeseKeySet.has(nk) && !nextCollected.has(nk)) {
      nextCollected.add(nk);
      gotCheese = true;
    }
    const nextPath: Coord[] = [...pathHist, [nr, nc]];
    setJerry([nr, nc]);
    setPathHist(nextPath);
    setCollected(nextCollected);
    soundEngine.playTap();

    const nearBox = Boolean(placedBox && Math.abs(nr - placedBox![0]) + Math.abs(nc - placedBox![1]) === 1);
    if (gotCheese) {
      soundEngine.playSuccess();
      setJerryMood('happy');
      setBubble({
        en: 'Yum! Cheese!',
        zh: `耶！拿到第 ${nextCollected.size} 块奶酪啦！`,
        tone: 'good'
      });
      scheduleMoodReset(550, tom.lured);
    } else if (nearBox) {
      setJerryMood('hide');
      setBubble({ en: 'Sneak, sneak! Good hiding!', zh: '悄悄贴着纸箱溜过去，汤姆看不见！', tone: '' });
    } else {
      setJerryMood('idle');
    }

    if (nr === goalPos[0] && nc === goalPos[1]) {
      if (nextCollected.size < cheeses.length) {
        setBubble({
          en: 'Get all the cheese first!',
          zh: `还差 ${cheeses.length - nextCollected.size} 块奶酪没拿哦，拿齐再回洞！`,
          tone: 'hint'
        });
      } else {
        clearTimers();
        setWon(true);
        setJerryMood('celebrate');
        setTomMood('dizzy');
        setSelectedProp(null);
        setHoverCell(null);
        soundEngine.playCelebration();
        const strategy =
          placedBox && placedBait ? 'box+bait' : placedBox ? 'box' : placedBait ? 'bait' : 'none';
        const sig = `${strategy}:${nextPath.map(([r, c]) => `${r}-${c}`).join('>')}`;
        setSolvedSigs((prev) => {
          const next = new Set(prev);
          next.add(sig);
          return next;
        });
        const isNew = !solvedSigs.has(sig);
        setBubble({
          en: 'Hooray! You did it!',
          zh: isNew ? '太棒了！你发现了一条全新的逃跑妙招！' : '又安全回家啦！再换个道具试试新办法？',
          tone: 'good'
        });
        if (!firstWinRef.current) {
          firstWinRef.current = true;
          onComplete();
        } else if (isNew) {
          onMilestone?.('🎉 又发现一种新解法！你真是爱动脑筋的小小设计师！');
        }
      }
    }
  };

  const handleHint = () => {
    if (won) return;
    soundEngine.playPop();
    onHintUsed?.();
    const nextLevel = Math.min(3, hintLevel + 1);
    setHintLevel(nextLevel);
    if (nextLevel === 1) {
      setBubble({
        en: "Look at Tom's bright yellow zone!",
        zh: '看汤姆前面的黄色警戒格！先想想怎么不让汤姆看到奶酪～',
        tone: 'hint'
      });
      setHintPath(new Set());
      setHintSuggestions([]);
    } else if (nextLevel === 2) {
      setBubble({ en: 'Try the box or the cheese bait!', zh: task.hintText, tone: 'hint' });
      setHintPath(new Set());
      setHintSuggestions([]);
    } else {
      const sol = findHintSolution();
      if (sol) {
        setHintPath(new Set(sol.path.map(([r, c]) => keyOf(r, c))));
        setHintSuggestions(sol.suggestions);
        if (sol.suggestions.length === 0) {
          setBubble({
            en: 'Follow the green dots!',
            zh: '绿色小圆点已经亮起来啦，跟着它就能安全回洞！',
            tone: 'hint'
          });
        } else {
          const text = sol.suggestions
            .map((s) => `${s.kind === 'box' ? '📦 纸箱' : '🧀 香奶酪'} → 第 ${s.r + 1} 行第 ${s.c + 1} 列`)
            .join('；');
          setBubble({
            en: 'Place a prop first, then follow the dots!',
            zh: `示范线索：先放好 ${text}，再跟着绿色小圆点走就畅通啦！`,
            tone: 'hint'
          });
        }
      } else {
        setHintPath(new Set());
        setHintSuggestions([]);
        setBubble({
          en: 'Try another route or prop spot!',
          zh: '这条摆法暂时走不通，先点一下已放的道具收回来，换个位置再试试看！',
          tone: 'hint'
        });
      }
    }
  };

  const undoStep = () => {
    if (pathHist.length <= 1 || won) return;
    const nextPath = pathHist.slice(0, -1);
    const prev = nextPath[nextPath.length - 1];
    const nextCollected = new Set<string>();
    nextPath.forEach(([r, c]) => {
      const k = keyOf(r, c);
      if (cheeseKeySet.has(k)) nextCollected.add(k);
    });
    soundEngine.playTap();
    setPathHist(nextPath);
    setJerry(prev);
    setCollected(nextCollected);
    setJerryMood('idle');
    setTomMood(computeTom(placedBox, placedBait).lured ? 'bait' : 'idle');
    setBubble({ en: 'One step back!', zh: '退回一步啦，重新想一想怎么走更安全！', tone: '' });
  };

  /* ==================== Pointer drag (mouse + touch) ==================== */

  const cellFromPoint = (x: number, y: number): Coord | null => {
    const cells = document.querySelectorAll<HTMLElement>('[data-chase-cell="true"]');
    for (const el of Array.from(cells)) {
      const rect = el.getBoundingClientRect();
      if (x >= rect.left - 4 && x <= rect.right + 4 && y >= rect.top - 4 && y <= rect.bottom + 4) {
        return [Number(el.dataset.r), Number(el.dataset.c)];
      }
    }
    return null;
  };

  const startDrag = (kind: DragKind, e: React.PointerEvent, fromPlaced = false) => {
    if (won) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragRef.current = {
      kind,
      fromPlaced,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
      overCell: null
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Some older browsers do not support pointer capture; window listeners still work.
    }
  };

  // 每次渲染把最新拖拽逻辑写入 ref；下方 effect 依赖 [] 仅挂载一次，拖拽期间不再反复拆装全局监听
  const handlePointerMove = (e: PointerEvent) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    if (!d.active) {
      if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 7) return;
      d.active = true;
    }
    if (e.cancelable) e.preventDefault();
    const hit = cellFromPoint(e.clientX, e.clientY - 22) || cellFromPoint(e.clientX, e.clientY);
    d.overCell = hit;
    setDragGhost({ kind: d.kind, x: e.clientX, y: e.clientY });
    if (hit) {
      const [r, c] = hit;
      if (d.kind === 'jerry') {
        const adj =
          Math.abs(r - jerry[0]) + Math.abs(c - jerry[1]) === 1 &&
          !wallSet.has(keyOf(r, c)) &&
          !(placedBox && placedBox[0] === r && placedBox[1] === c) &&
          !(r === tomPos[0] && c === tomPos[1]);
        setHoverCell({ cell: hit, ok: adj });
      } else {
        setHoverCell({ cell: hit, ok: canPlaceProp(r, c, d.kind) });
      }
    } else {
      setHoverCell(null);
    }
  };

  const finishDrag = (e: PointerEvent, cancelled: boolean) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setDragGhost(null);
    setHoverCell(null);
    if (!d.active) return;
    suppressClickRef.current = true;
    if (suppressTimerRef.current !== null) window.clearTimeout(suppressTimerRef.current);
    suppressTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false;
      suppressTimerRef.current = null;
    }, 80);
    if (cancelled) return;
    if (d.kind === 'jerry') {
      if (d.overCell) moveJerryTo(d.overCell[0], d.overCell[1]);
    } else if (d.overCell) {
      placeProp(d.kind, d.overCell[0], d.overCell[1]);
    } else if (d.fromPlaced) {
      removeProp(d.kind);
    }
  };

  dragHandlersRef.current = { move: handlePointerMove, finish: finishDrag };

  const handleKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
    const map: Record<string, ChaseMazeDirection> = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      ArrowRight: 'right'
    };
    const dir = map[e.key];
    if (!dir) return;
    e.preventDefault();
    const [dr, dc] = DIRS[dir];
    moveJerryTo(jerry[0] + dr, jerry[1] + dc);
  };
  keyHandlerRef.current = handleKeyDown;

  useEffect(() => {
    const onMove = (e: PointerEvent) => dragHandlersRef.current.move(e);
    const onUp = (e: PointerEvent) => dragHandlersRef.current.finish(e, false);
    const onCancel = (e: PointerEvent) => dragHandlersRef.current.finish(e, true);
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => keyHandlerRef.current(e);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  /* ==================== Derived render data ==================== */

  const tomState = computeTom(placedBox, placedBait);
  const effectiveTomMood: TomMood = won ? 'dizzy' : tomMood === 'surprise' ? 'surprise' : tomState.lured ? 'bait' : 'idle';
  const visitedSet = new Set(pathHist.map(([r, c]) => keyOf(r, c)));
  const tomBadge =
    effectiveTomMood === 'surprise' ? '!' : effectiveTomMood === 'bait' ? '😍' : effectiveTomMood === 'dizzy' ? '💫' : '';

  const allPropMeta: Array<{ id: ChaseMazePropKind; title: string; desc: string; placed: boolean }> = [
    {
      id: 'box',
      title: '纸箱挡板',
      desc: placedBox ? '已摆放（点此收回）' : '拖放挡住汤姆视线',
      placed: Boolean(placedBox)
    },
    {
      id: 'bait',
      title: '香奶酪诱饵',
      desc: placedBait ? '已摆放（点此收回）' : '吸引汤姆转头看它',
      placed: Boolean(placedBait)
    }
  ];
  const propMeta = allPropMeta.filter((pm) => inventory.includes(pm.id));

  return (
    <div className="chase-engine" data-testid="chase-maze" data-solved={solved ? 'true' : 'false'}>
      <div className="chase-stage-head">
        <div className="chase-stats-row">
          <span className="chase-stat-chip" data-testid="chase-cheese-stat">🧀 {collected.size} / {cheeses.length}</span>
          <span className="chase-stat-chip">🐾 {pathHist.length - 1} 步</span>
          <span className="chase-stat-chip">✨ 解法 {solvedSigs.size}</span>
        </div>
      </div>

      <div className="chase-play-layout">
        <div className="chase-board-col">
          <div className="chase-board-frame">
            <div
              className="chase-maze-grid"
              style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
              role="grid"
              aria-label="杰瑞的奶酪迷宫棋盘"
            >
              {Array.from({ length: rows }).map((_, r) =>
                Array.from({ length: cols }).map((__, c) => {
                  const k = keyOf(r, c);
                  const isFixedWall = wallSet.has(k);
                  const isTom = r === tomPos[0] && c === tomPos[1];
                  const isGoal = r === goalPos[0] && c === goalPos[1];
                  const isJerry = r === jerry[0] && c === jerry[1];
                  const hasCheese = cheeseKeySet.has(k) && !collected.has(k);
                  const isBox = sameCoord(placedBox, [r, c]);
                  const isBait = sameCoord(placedBait, [r, c]);
                  const isWatched = tomState.watched.has(k);
                  const isHover = hoverCell && hoverCell.cell[0] === r && hoverCell.cell[1] === c;
                  const isAdjSafe =
                    Math.abs(r - jerry[0]) + Math.abs(c - jerry[1]) === 1 &&
                    !isFixedWall && !isBox && !isTom && !won && !isWatched && !selectedProp;

                  const classNames = ['chase-cell'];
                  if ((r + c) % 2 === 1) classNames.push('checker');
                  if (isFixedWall) classNames.push('wall');
                  if (isWatched) classNames.push('watched');
                  if (isGoal) classNames.push('goal-cell');
                  if (isAdjSafe) classNames.push('adj-safe');
                  if (hintPath.has(k) && !isJerry) classNames.push('hint-path');
                  if (visitedSet.has(k) && !isJerry && !isGoal && !hasCheese) classNames.push('visited-dot');
                  if (isHover) classNames.push(hoverCell!.ok ? 'drop-over' : 'drop-bad');

                  return (
                    <div
                      key={k}
                      className={classNames.join(' ')}
                      data-chase-cell="true"
                      data-r={r}
                      data-c={c}
                      data-testid={`chase-cell-${r}-${c}`}
                      role="gridcell"
                      onClick={() => {
                        if (suppressClickRef.current || won || isFixedWall) return;
                        if (selectedProp) {
                          placeProp(selectedProp, r, c);
                          return;
                        }
                        if (Math.abs(r - jerry[0]) + Math.abs(c - jerry[1]) === 1) {
                          moveJerryTo(r, c);
                        }
                      }}
                    >
                      {isFixedWall ? (
                        <span className="chase-wall-icon" aria-hidden="true"><EmojiGlyph emoji="🪑" /></span>
                      ) : (
                        <>
                          {isWatched && (
                            <span className="chase-watch-eye" aria-hidden="true">{DIR_ARROW[tomState.facing]}👀</span>
                          )}
                          {isGoal && !isJerry && <HoleSvg />}
                          {hasCheese && !isJerry && <CheeseSvg />}

                          {isTom && (
                            <div className={`chase-char-wrap chase-tom-${effectiveTomMood}`}>
                              <TomSprite facing={tomState.facing} mood={effectiveTomMood} />
                              {tomBadge && <span className="chase-fx-badge">{tomBadge}</span>}
                            </div>
                          )}

                          {isBox && (
                            <div
                              className="chase-placed-prop"
                              data-testid="chase-placed-box"
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                startDrag('box', e, true);
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!suppressClickRef.current) removeProp('box');
                              }}
                            >
                              <BoxSvg />
                            </div>
                          )}

                          {isBait && (
                            <div
                              className="chase-placed-prop"
                              data-testid="chase-placed-bait"
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                startDrag('bait', e, true);
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!suppressClickRef.current) removeProp('bait');
                              }}
                            >
                              <CheeseSvg bait />
                              <span className="chase-bait-sparkle" aria-hidden="true">✨</span>
                            </div>
                          )}

                          {isJerry && (
                            <div
                              className={`chase-char-wrap chase-jerry chase-jerry-${jerryMood}`}
                              data-testid="chase-jerry"
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                startDrag('jerry', e, false);
                              }}
                            >
                              <JerrySprite mood={jerryMood} />
                              {jerryMood === 'bonk' && <span className="chase-fx-badge">💦</span>}
                              {jerryMood === 'celebrate' && <span className="chase-fx-badge">🎉</span>}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
          <p className="chase-drag-tip">
            按住杰瑞拖动或点旁边发光格子走 · 拖纸箱挡视线 / 拖香奶酪引开汤姆！
          </p>
        </div>

        <aside className="chase-side-panel">
          <div className={`chase-bubble-box ${bubble.tone ? `tone-${bubble.tone}` : ''}`} role="status">
            <div className="chase-bubble-en">🎧 {bubble.en}</div>
            <div className="chase-bubble-zh">{bubble.zh}</div>
          </div>

          {propMeta.length > 0 && (
            <div className="chase-panel-block">
              <div className="chase-block-label">
                <span>🎒 神奇小道具（可拖动也可点选）</span>
                <small>点已放道具可收回</small>
              </div>
              <div className="chase-prop-tray">
                {propMeta.map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    className={`chase-prop-card ${selectedProp === pm.id ? 'selected' : ''} ${pm.placed ? 'used' : ''}`}
                    data-testid={`chase-prop-${pm.id}`}
                    onClick={() => {
                      if (suppressClickRef.current || won) return;
                      if (pm.placed) {
                        removeProp(pm.id);
                        return;
                      }
                      const next = selectedProp === pm.id ? null : pm.id;
                      setSelectedProp(next);
                      soundEngine.playTap();
                      if (next) {
                        setBubble({
                          en: next === 'box' ? 'Tap an empty tile to place the box!' : 'Place bait in Tom’s row or column!',
                          zh: next === 'box' ? '再点一个空地板放下纸箱挡板！' : '再点汤姆同一排或同一列的空地板放下诱饵！',
                          tone: 'hint'
                        });
                      }
                    }}
                    onPointerDown={(e) => {
                      if (pm.placed) return;
                      startDrag(pm.id, e, false);
                    }}
                  >
                    <span className="chase-prop-icon">{pm.id === 'box' ? <BoxSvg /> : <CheeseSvg bait />}</span>
                    <strong>{pm.title}</strong>
                    <small>{pm.desc}</small>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="chase-panel-block">
            <div className="chase-block-label">
              <span>🧭 帮杰瑞走一走</span>
              <small>或直接拖杰瑞</small>
            </div>
            <div className="chase-dpad-wrap">
              <div className="chase-dpad">
                <span />
                <button type="button" data-dir="up" aria-label="向上" onClick={() => moveJerryTo(jerry[0] - 1, jerry[1])}>⬆️</button>
                <span />
                <button type="button" data-dir="left" aria-label="向左" onClick={() => moveJerryTo(jerry[0], jerry[1] - 1)}>⬅️</button>
                <button type="button" data-dir="down" aria-label="向下" onClick={() => moveJerryTo(jerry[0] + 1, jerry[1])}>⬇️</button>
                <button type="button" data-dir="right" aria-label="向右" onClick={() => moveJerryTo(jerry[0], jerry[1] + 1)}>➡️</button>
              </div>
              <div className="chase-tool-col">
                <button type="button" className="chase-action-btn chase-btn-hint" data-testid="chase-hint-btn" onClick={handleHint}>
                  💡 给我提示 ({hintLevel}/3)
                </button>
                <button
                  type="button"
                  className="chase-action-btn chase-btn-undo"
                  data-testid="chase-undo-btn"
                  disabled={pathHist.length <= 1 || won}
                  onClick={undoStep}
                >
                  ⌫ 撤回一步
                </button>
              </div>
            </div>
          </div>

          {hintSuggestions.length > 0 && !won && (
            <div className="chase-hint-suggestion">
              {hintSuggestions.map((s) => (
                <span key={`${s.kind}-${s.r}-${s.c}`}>
                  {s.kind === 'box' ? '📦 纸箱' : '🧀 香奶酪'} → 第 {s.r + 1} 行第 {s.c + 1} 列
                </span>
              ))}
            </div>
          )}

          {won && (
            <div className="chase-win-banner" data-testid="chase-win-banner">
              <div>
                <h3>🎉 杰瑞安全回家啦！</h3>
                <p>
                  用了 {pathHist.length - 1} 步收齐 {cheeses.length} 块奶酪！已解锁本关 {solvedSigs.size} 种不同解法。
                </p>
              </div>
              <div className="chase-win-actions">
                <button type="button" className="chase-pill-btn" data-testid="chase-replay-btn" onClick={() => loadLevel(true)}>
                  🔁 换种方法再玩
                </button>
                {onNext && (
                  <button type="button" className="chase-action-btn chase-btn-next" onClick={onNext}>
                    {nextLabel || '下一关 →'}
                  </button>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>

      <details className="chase-parent-note">
        <summary>👨‍👧 家长观察小贴士（孩子玩完可以问她）</summary>
        <p>💬 玩完可以问她：{task.parentQ || '你刚才是用纸箱挡住了汤姆，还是用香奶酪把他引开的？这两种办法有什么不一样？'}</p>
        <p>
          本关当前步数：{pathHist.length - 1} 步 · 已发现不同解法：{solvedSigs.size} 种 · 累计使用提示：{hintLevel} 次
        </p>
      </details>

      {dragGhost &&
        createPortal(
          <div
            className="chase-drag-ghost"
            style={{ left: dragGhost.x, top: dragGhost.y }}
            aria-hidden="true"
          >
            {dragGhost.kind === 'jerry' ? <JerrySprite mood={jerryMood} /> : dragGhost.kind === 'box' ? <BoxSvg /> : <CheeseSvg bait />}
          </div>,
          document.body
        )}
    </div>
  );
};

export default ChaseMazeEngine;