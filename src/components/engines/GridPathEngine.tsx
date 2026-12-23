import React, { useMemo, useState } from 'react';
import { EmojiGlyph } from '../common/EmojiGlyph';
import { GridCoord, GridPathTask } from '../../types/curriculum';
import { soundEngine } from '../../utils/sound';

interface GridPathEngineProps {
  task: GridPathTask;
  solved: boolean;
  onAttemptWrong: (nudge?: string) => void;
  onMilestone: (msg: string) => void;
  onComplete: () => void;
}

function keyOf(pt: GridCoord): string {
  return `${pt.r}-${pt.c}`;
}

/**
 * Exact BFS shortest distance calculator (supports optional mustCollect waypoints).
 * Guarantees ANY mathematically shortest path is accepted!
 */
function computeShortestDistance(task: GridPathTask): number {
  const blocked = new Set(task.obstacles.map((o) => keyOf(o)));
  const collectList = task.mustCollect || [];
  const fullMask = (1 << collectList.length) - 1;
  const collectIdx = new Map(collectList.map((pt, i) => [keyOf(pt), i]));

  const startMask = collectIdx.has(keyOf(task.start))
    ? 1 << (collectIdx.get(keyOf(task.start)) as number)
    : 0;

  const queue: Array<{ r: number; c: number; mask: number; dist: number }> = [
    { r: task.start.r, c: task.start.c, mask: startMask, dist: 0 }
  ];
  const visited = new Set<string>([`${task.start.r}-${task.start.c}-${startMask}`]);
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1]
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.r === task.goal.r && cur.c === task.goal.c && cur.mask === fullMask) {
      return cur.dist;
    }
    for (const [dr, dc] of dirs) {
      const nr = cur.r + dr;
      const nc = cur.c + dc;
      if (nr < 0 || nr >= task.rows || nc < 0 || nc >= task.cols) continue;
      if (blocked.has(`${nr}-${nc}`)) continue;
      let nextMask = cur.mask;
      const cIdx = collectIdx.get(`${nr}-${nc}`);
      if (cIdx !== undefined) nextMask |= 1 << cIdx;
      const stateKey = `${nr}-${nc}-${nextMask}`;
      if (!visited.has(stateKey)) {
        visited.add(stateKey);
        queue.push({ r: nr, c: nc, mask: nextMask, dist: cur.dist + 1 });
      }
    }
  }
  return Infinity;
}

export const GridPathEngine: React.FC<GridPathEngineProps> = ({
  task,
  solved,
  onAttemptWrong,
  onMilestone,
  onComplete
}) => {
  const [path, setPath] = useState<GridCoord[]>([task.start]);
  const [savedPaths, setSavedPaths] = useState<string[]>([]);

  const shortestLen = useMemo(() => computeShortestDistance(task), [task]);
  const obstacleMap = useMemo(
    () => new Map(task.obstacles.map((o) => [keyOf(o), o.emoji])),
    [task.obstacles]
  );
  const collectMap = useMemo(
    () => new Map((task.mustCollect || []).map((c) => [keyOf(c), c.emoji])),
    [task.mustCollect]
  );

  const currentPos = path[path.length - 1];
  const stepsTaken = path.length - 1;
  const visitedKeys = new Set(path.map(keyOf));

  const tryMove = (nr: number, nc: number) => {
    if (solved) return;
    if (nr < 0 || nr >= task.rows || nc < 0 || nc >= task.cols) return;
    const dist = Math.abs(nr - currentPos.r) + Math.abs(nc - currentPos.c);
    if (dist !== 1) return;

    if (obstacleMap.has(`${nr}-${nc}`)) {
      soundEngine.playGentleNudge();
      onAttemptWrong('前面有障碍物挡住啦，我们换个方向绕过去吧！');
      return;
    }

    soundEngine.playPop();
    const nextPath = [...path, { r: nr, c: nc }];
    setPath(nextPath);

    // Check goal reached
    if (nr === task.goal.r && nc === task.goal.c) {
      const nextVisited = new Set(nextPath.map(keyOf));
      const collectedAll = (task.mustCollect || []).every((c) => nextVisited.has(keyOf(c)));
      if (!collectedAll) {
        soundEngine.playGentleNudge();
        onAttemptWrong('差一点点！别忘了先顺路拿到路上的物品再来到终点哦，点“撤回”或“重新走”试试！');
        return;
      }

      const nextSteps = nextPath.length - 1;
      if (task.requireShortest && nextSteps > shortestLen) {
        soundEngine.playGentleNudge();
        onAttemptWrong(`你已经顺利到达啦！走了 ${nextSteps} 步，不过还有更近的路只要 ${shortestLen} 步哦，点“重新走”试试找最短路！`);
        return;
      }

      const sig = nextPath.map(keyOf).join('>');
      const needDistinct = task.requireDistinctPaths ?? 1;
      if (needDistinct > 1) {
        if (savedPaths.includes(sig)) {
          soundEngine.playGentleNudge();
          onAttemptWrong('这条路线刚才已经走过啦！点“重新走”试试走一条拐弯不一样的路线吧！');
          return;
        }
        const nextSaved = [...savedPaths, sig];
        setSavedPaths(nextSaved);
        if (nextSaved.length >= needDistinct) {
          soundEngine.playSuccess();
          onComplete();
        } else {
          soundEngine.playPop();
          setPath([task.start]);
          onMilestone(`✨ 太棒了！已经走出 ${nextSaved.length}/${needDistinct} 条最短路！小兔回到起点啦，试试换一条不一样的路线吧！`);
        }
        return;
      }

      soundEngine.playSuccess();
      onComplete();
    }
  };

  return (
    <div className="engine-stage grid-stage">
      <div className="grid-meta-bar">
        <span>已走步数：<strong>{stepsTaken}</strong> 步</span>
        {task.requireShortest && <span>最短目标：<strong>{shortestLen}</strong> 步</span>}
        {(task.requireDistinctPaths ?? 1) > 1 && (
          <span>已发现路线：<strong>{savedPaths.length}/{task.requireDistinctPaths}</strong></span>
        )}
      </div>

      <div className="grid-play-layout">
        <div
          className="maze-grid"
          style={{ gridTemplateColumns: `repeat(${task.cols}, minmax(56px, 72px))` }}
        >
          {Array.from({ length: task.rows }).map((_, r) =>
            Array.from({ length: task.cols }).map((__, c) => {
              const k = `${r}-${c}`;
              const isCurrent = currentPos.r === r && currentPos.c === c;
              const isGoal = task.goal.r === r && task.goal.c === c;
              const isStart = task.start.r === r && task.start.c === c;
              const obs = obstacleMap.get(k);
              const colItem = collectMap.get(k);
              const isVisited = visitedKeys.has(k);
              const isAdjacent = Math.abs(r - currentPos.r) + Math.abs(c - currentPos.c) === 1 && !obs;

              return (
                <button
                  key={k}
                  type="button"
                  disabled={solved}
                  onClick={() => tryMove(r, c)}
                  className={`maze-cell ${isVisited ? 'maze-visited' : ''} ${isAdjacent && !solved ? 'maze-next' : ''} ${obs ? 'maze-obstacle' : ''} ${isGoal ? 'maze-goal' : ''}`}
                >
                  {isCurrent ? (
                    <span className="maze-mover"><EmojiGlyph emoji={task.moverEmoji} /></span>
                  ) : obs ? (
                    <EmojiGlyph emoji={obs} />
                  ) : isGoal ? (
                    <EmojiGlyph emoji={task.goalEmoji} />
                  ) : colItem && !isVisited ? (
                    <EmojiGlyph emoji={colItem} />
                  ) : isVisited ? (
                    <span className="footprint">{isStart ? '🚩' : '🐾'}</span>
                  ) : null}
                </button>
              );
            })
          )}
        </div>

        {/* Big Touch Direction Pad */}
        {!solved && (
          <div className="dpad-panel">
            <div className="dpad-grid">
              <div />
              <button className="dpad-btn" onClick={() => tryMove(currentPos.r - 1, currentPos.c)} aria-label="向上走">⬆️<span>上</span></button>
              <div />
              <button className="dpad-btn" onClick={() => tryMove(currentPos.r, currentPos.c - 1)} aria-label="向左走">⬅️<span>左</span></button>
              <button className="dpad-btn" onClick={() => tryMove(currentPos.r + 1, currentPos.c)} aria-label="向下走">⬇️<span>下</span></button>
              <button className="dpad-btn" onClick={() => tryMove(currentPos.r, currentPos.c + 1)} aria-label="向右走">➡️<span>右</span></button>
            </div>
            <div className="dpad-tools">
              <button
                className="btn-secondary"
                disabled={path.length <= 1}
                onClick={() => {
                  soundEngine.playTap();
                  setPath((p) => (p.length > 1 ? p.slice(0, -1) : p));
                }}
              >
                ⌫ 撤回一步
              </button>
              <button
                className="btn-secondary"
                disabled={path.length <= 1}
                onClick={() => {
                  soundEngine.playTap();
                  setPath([task.start]);
                }}
              >
                ↺ 重新走
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
