import React from 'react';
import { AppProgressData, Lesson, ModuleId, ModuleMeta, ThinkingLabTask } from '../../types/curriculum';
import { LEVEL_LABELS, RecommendationResult } from '../../utils/adaptive';
import { soundEngine } from '../../utils/sound';

interface IslandMapProps {
  modules: ModuleMeta[];
  allLessons: Lesson[];
  labChallenges: ThinkingLabTask[];
  progress: AppProgressData;
  recommendation: RecommendationResult;
  onStartLesson: (lesson: Lesson) => void;
  onSelectIsland: (moduleId: ModuleId) => void;
  onOpenLab: (challenge: ThinkingLabTask) => void;
}

interface Point {
  x: number;
  y: number;
}

/** 每座岛屿的手绘轮廓参数：8 个方向上的半径系数，让每座岛形状各不相同 */
const ISLAND_SHAPES: Record<ModuleId, { rx: number; ry: number; factors: number[] }> = {
  number: { rx: 62, ry: 51, factors: [1.02, 0.94, 1.05, 0.96, 1.03, 0.92, 1.04, 0.97] },
  pattern: { rx: 60, ry: 50, factors: [0.96, 1.05, 0.94, 1.02, 1.0, 0.93, 1.06, 0.96] },
  logic: { rx: 62, ry: 50, factors: [1.04, 0.96, 1.02, 0.93, 1.05, 0.97, 0.95, 1.03] },
  space: { rx: 61, ry: 50, factors: [0.97, 1.03, 0.95, 1.06, 0.96, 1.02, 0.94, 1.04] },
  life: { rx: 64, ry: 51, factors: [1.03, 0.95, 1.04, 0.97, 1.0, 0.94, 1.05, 0.96] }
};

/** 装饰徽章在岛缘的 6 个摆放位置（按 rx / ry 的比例系数），右上角留给阶段标签 */
const DECO_SLOTS: Array<[number, number]> = [
  [0.99, 0.12],
  [0.86, 0.84],
  [0.04, 1.26],
  [-0.86, 0.84],
  [-0.99, 0.16],
  [-0.62, -0.66]
];

/** 把 modules.json 中的百分比坐标映射到 640×540 的海图区域 */
function islandCenter(mod: ModuleMeta): Point {
  return {
    x: 58 + (mod.position.x / 100) * 524,
    y: 58 + (mod.position.y / 100) * 410
  };
}

function blobPoints(cx: number, cy: number, rx: number, ry: number, factors: number[]): Point[] {
  const n = factors.length;
  return factors.map((f, i) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    return { x: cx + Math.cos(angle) * rx * f, y: cy + Math.sin(angle) * ry * f };
  });
}

function smoothClosedPath(pts: Point[]): string {
  const n = pts.length;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return `${d} Z`;
}

function smoothOpenPath(pts: Point[]): string {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export const IslandMap: React.FC<IslandMapProps> = ({
  modules,
  allLessons,
  labChallenges,
  progress,
  recommendation,
  onStartLesson,
  onSelectIsland,
  onOpenLab
}) => {
  const unlockedDecos = allLessons
    .filter((l) => progress.unlockedDecorations.includes(l.rewardDecoration.id))
    .map((l) => l.rewardDecoration);

  const routePath = smoothOpenPath(modules.map((m) => islandCenter(m)));

  return (
    <main className="home-layout">
      {/* Left/Top: Today's Expedition Hero + Thinking Lab Spotlight */}
      <section className="hero-panel">
        <div className="hero-card">
          <div className="hero-badge">今日推荐探险 · {recommendation.lesson.code}</div>
          <h2>{recommendation.lesson.title}</h2>
          <p className="hero-story">{recommendation.reason}</p>
          <div className="hero-actions">
            <button
              className="btn-primary btn-large"
              onClick={() => {
                soundEngine.playPop();
                onStartLesson(recommendation.lesson);
              }}
            >
              🚀 开始今日探险
            </button>
          </div>
          <div className="hero-mascot" aria-hidden="true">
            {recommendation.lesson.mascot}
          </div>
        </div>

        <div className="lab-banner">
          <div className="lab-banner-head">
            <span className="lab-icon">🧪</span>
            <div>
              <h3>思考实验室（共 {labChallenges.length} 项开放挑战）</h3>
              <p>没有唯一标准答案！试试不同方法，讲讲你的想法</p>
            </div>
          </div>
          <div className="lab-chips">
            {labChallenges.map((ch) => (
              <button
                key={ch.id}
                className="lab-chip"
                onClick={() => {
                  soundEngine.playTap();
                  onOpenLab(ch);
                }}
              >
                ✨ {ch.title}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Right/Bottom: Hand-drawn SVG Five-Island Sea Map with placed decorations */}
      <section className="map-panel" aria-label="五大主题海岛地图">
        <div className="map-header">
          <h3>🗺️ 选择一座岛屿去探险</h3>
          <span>点亮岛屿，收集装饰品摆满小岛</span>
        </div>

        <div className="sea-canvas sea-canvas-svg">
          <svg
            className="island-map-svg"
            viewBox="0 0 640 540"
            role="group"
            aria-label="五大主题海岛分布图"
          >
            <defs>
              <linearGradient id="seaGradient" x1="0" y1="0" x2="0.6" y2="1">
                <stop offset="0%" stopColor="#d6f1ff" />
                <stop offset="55%" stopColor="#c2e8ff" />
                <stop offset="100%" stopColor="#a9dcfb" />
              </linearGradient>
              <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fff3b8" />
                <stop offset="70%" stopColor="#ffe27a" />
                <stop offset="100%" stopColor="#ffe27a" stopOpacity="0" />
              </radialGradient>
              <filter id="islandShadow" x="-30%" y="-30%" width="160%" height="170%">
                <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#2f6a9c" floodOpacity="0.2" />
              </filter>
              <filter id="badgeShadow" x="-40%" y="-40%" width="180%" height="180%">
                <feDropShadow dx="0" dy="2" stdDeviation="1.6" floodColor="#7a5a16" floodOpacity="0.28" />
              </filter>
            </defs>

            {/* Sea background */}
            <rect x="0" y="0" width="640" height="540" rx="26" fill="url(#seaGradient)" />

            {/* Sun & clouds */}
            <circle cx="56" cy="50" r="34" fill="url(#sunGlow)" />
            <circle cx="56" cy="50" r="17" fill="#ffe27a" />
            <g className="sea-cloud" opacity="0.85" fill="#ffffff">
              <ellipse cx="298" cy="44" rx="34" ry="13" />
              <ellipse cx="276" cy="49" rx="20" ry="10" />
              <ellipse cx="322" cy="50" rx="22" ry="9" />
              <ellipse cx="556" cy="96" rx="30" ry="11" />
              <ellipse cx="538" cy="100" rx="17" ry="8" />
              <ellipse cx="574" cy="101" rx="18" ry="8" />
            </g>

            {/* Soft wave strokes */}
            <g fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round">
              <path className="sea-wave wave-a" d="M 36 132 q 16 -8 32 0 t 32 0" />
              <path className="sea-wave wave-b" d="M 190 436 q 16 -8 32 0 t 32 0" />
              <path className="sea-wave wave-c" d="M 520 428 q 16 -8 32 0 t 32 0" />
              <path className="sea-wave wave-a" d="M 40 452 q 16 -8 32 0 t 32 0" />
              <path className="sea-wave wave-b" d="M 560 180 q 16 -8 32 0 t 32 0" />
            </g>

            {/* Dashed boat route through the five islands */}
            <path
              d={routePath}
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.75"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="1 12"
            />

            {/* Compass rose */}
            <g transform="translate(596 492)" opacity="0.85">
              <circle r="22" fill="#ffffff" fillOpacity="0.55" stroke="#6ea7d6" strokeOpacity="0.45" strokeWidth="1.5" />
              <polygon points="0,-16 4,-3 0,0 -4,-3" fill="#ef6f6c" />
              <polygon points="0,16 4,3 0,0 -4,3" fill="#5b86c9" />
              <text x="0" y="-25" textAnchor="middle" fontSize="9" fontWeight="800" fill="#4b7fb0">北</text>
            </g>

            {/* Sailboat & little sea friends */}
            <g transform="translate(474 442)">
              <g className="sea-boat">
                <path d="M -22 6 L 22 6 L 15 18 L -15 18 Z" fill="#e9a45b" />
                <rect x="-2" y="-24" width="3" height="30" fill="#8b6b4a" />
                <path d="M 2 -23 L 20 2 L 2 2 Z" fill="#ffffff" />
                <path d="M -4 -17 L -17 2 L -4 2 Z" fill="#ffd166" />
              </g>
            </g>
            <text x="78" y="494" fontSize="22" opacity="0.8" aria-hidden="true">🐳</text>
            <text x="200" y="504" fontSize="17" opacity="0.75" aria-hidden="true">🐠</text>
            <text x="404" y="508" fontSize="16" opacity="0.7" aria-hidden="true">🐚</text>

            {/* Five interactive islands */}
            {modules.map((mod) => {
              const center = islandCenter(mod);
              const shape = ISLAND_SHAPES[mod.id];
              const { rx, ry } = shape;
              const state = progress.moduleStates[mod.id];
              const modLessons = allLessons.filter((l) => l.moduleId === mod.id);
              const doneCount = state.completedLessonIds.filter((id) =>
                modLessons.some((l) => l.id === id)
              ).length;
              const total = modLessons.length;
              const pct = total ? Math.round((doneCount / total) * 100) : 0;
              const blob = smoothClosedPath(blobPoints(center.x, center.y, rx, ry, shape.factors));
              const highlight = smoothClosedPath(
                blobPoints(center.x - rx * 0.16, center.y - ry * 0.2, rx * 0.52, ry * 0.4, [1, 0.95, 1.04, 0.94, 1.02, 0.96, 1.03, 0.95])
              );
              const modDecos = allLessons
                .filter((l) => l.moduleId === mod.id && progress.unlockedDecorations.includes(l.rewardDecoration.id))
                .map((l) => l.rewardDecoration);
              const extraDecos = modDecos.length - DECO_SLOTS.length;
              const levelName = LEVEL_LABELS[state.level].name;
              const decoNames = modDecos.map((d) => d.name).join('、');

              return (
                <g
                  key={mod.id}
                  className={`island-node island-node-${mod.id}`}
                  data-island={mod.id}
                  data-testid={`island-${mod.id}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${mod.name}：已完成 ${doneCount}/${total} 关，当前 ${levelName}${decoNames ? `，岛上已摆放装饰：${decoNames}` : ''}。点击查看课程`}
                  onClick={() => {
                    soundEngine.playPop();
                    onSelectIsland(mod.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      soundEngine.playPop();
                      onSelectIsland(mod.id);
                    }
                  }}
                >
                  <title>{`${mod.name} · ${mod.tagline}`}</title>

                  {/* sandy beach ring + hand-drawn island body */}
                  <ellipse cx={center.x} cy={center.y + 7} rx={rx + 9} ry={ry + 8} fill="#f9e6b8" opacity="0.95" />
                  <path
                    className="island-blob"
                    d={blob}
                    fill={mod.color}
                    stroke={mod.accent}
                    strokeWidth="2.6"
                    filter="url(#islandShadow)"
                  />
                  <path d={highlight} fill="#ffffff" opacity="0.3" />

                  {/* small grass tufts */}
                  <path
                    d={`M ${center.x - rx * 0.62} ${center.y + ry * 0.42} q 3 -9 7 0 q 3 -8 6 0`}
                    fill="none"
                    stroke={mod.accent}
                    strokeWidth="2"
                    strokeLinecap="round"
                    opacity="0.55"
                  />
                  <path
                    d={`M ${center.x + rx * 0.5} ${center.y - ry * 0.28} q 3 -8 6 0 q 3 -7 5 0`}
                    fill="none"
                    stroke={mod.accent}
                    strokeWidth="2"
                    strokeLinecap="round"
                    opacity="0.5"
                  />

                  {/* module emoji + name + progress */}
                  <text
                    x={center.x}
                    y={center.y - 18}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="28"
                    aria-hidden="true"
                  >
                    {mod.emoji}
                  </text>
                  <text
                    x={center.x}
                    y={center.y + 13}
                    textAnchor="middle"
                    fontSize="16"
                    fontWeight="800"
                    fill="#22324d"
                    style={{ fontFamily: 'inherit' }}
                  >
                    {mod.name}
                  </text>
                  <rect x={center.x - 37} y={center.y + 22} width="74" height="8" rx="4" fill="#ffffff" fillOpacity="0.88" />
                  <rect
                    x={center.x - 37}
                    y={center.y + 22}
                    width={Math.max(0, (74 * pct) / 100)}
                    height="8"
                    rx="4"
                    fill={mod.accent}
                  />
                  <text
                    x={center.x}
                    y={center.y + 43}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="700"
                    fill="#4b5d78"
                  >
                    {doneCount} / {total} 关
                  </text>

                  {/* level pill on the top-right rim */}
                  <g transform={`translate(${center.x + rx * 0.56} ${center.y - ry * 0.92})`}>
                    <rect x="-30" y="-10" width="60" height="20" rx="10" fill="#ffffff" stroke={mod.accent} strokeOpacity="0.45" strokeWidth="1.4" />
                    <text x="0" y="0.5" textAnchor="middle" dominantBaseline="central" fontSize="10" fontWeight="800" fill={mod.accent}>
                      {levelName}
                    </text>
                  </g>

                  {/* unlocked decorations actually placed on this island */}
                  {modDecos.slice(0, DECO_SLOTS.length).map((deco, i) => {
                    const [ox, oy] = DECO_SLOTS[i];
                    const dx = center.x + rx * ox;
                    const dy = center.y + ry * oy;
                    return (
                      <g key={deco.id} className="island-deco" transform={`translate(${dx.toFixed(1)} ${dy.toFixed(1)})`}>
                        <title>{`已解锁装饰：${deco.name}`}</title>
                        <circle r="14" fill="#ffffff" stroke="#f3b74c" strokeWidth="2.2" filter="url(#badgeShadow)" />
                        <text x="0" y="0.5" textAnchor="middle" dominantBaseline="central" fontSize="15" aria-hidden="true">
                          {deco.emoji}
                        </text>
                      </g>
                    );
                  })}
                  {extraDecos > 0 && (
                    <g
                      transform={`translate(${(center.x + rx * 0.72).toFixed(1)} ${(center.y + ry * 0.73).toFixed(1)})`}
                    >
                      <circle r="13" fill="#fff6dc" stroke="#f3b74c" strokeWidth="2" />
                      <text x="0" y="0.5" textAnchor="middle" dominantBaseline="central" fontSize="10" fontWeight="800" fill="#9a6308">
                        +{extraDecos}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Island Decorations Shelf */}
        <div className="deco-shelf map-deco-shelf">
          <div className="deco-shelf-title">
            <strong>🏝️ 我的海岛收藏馆</strong>
            <span>已点亮 {unlockedDecos.length} / {allLessons.length} 件装饰 · 已摆放到岛屿上</span>
          </div>
          {unlockedDecos.length > 0 ? (
            <div className="deco-items">
              {unlockedDecos.map((d) => (
                <span key={d.id} className="deco-badge" title={d.name}>
                  {d.emoji} {d.name}
                </span>
              ))}
            </div>
          ) : (
            <p className="deco-empty">完成任意一节探险课，就能为对应的小岛解锁并摆放第一件可爱装饰哦！</p>
          )}
        </div>
      </section>
    </main>
  );
};
