import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ShapePiece, ShapePuzzleTask } from '../../types/curriculum';
import { soundEngine } from '../../utils/sound';
import { speechEngine } from '../../utils/speech';
import { getSharedVoice } from '../../utils/voiceScript';
import { EmojiGlyph } from '../common/EmojiGlyph';

interface ShapePuzzleEngineProps {
  task: ShapePuzzleTask;
  solved: boolean;
  onAttemptWrong: (nudge?: string) => void;
  onComplete: () => void;
}

/** 拖动判定阈值（与 SortOrderEngine 一致：移动超过 7px 才进入拖动，轻点仍按点击处理） */
const DRAG_THRESHOLD = 7;

interface PieceDragState {
  pieceId: string;
  pointerX: number;
  pointerY: number;
  overSlotId: string | null;
  overSlotOk: boolean;
}

interface PieceDragMeta {
  pointerId: number;
  pieceId: string;
  startX: number;
  startY: number;
  active: boolean;
  overSlotId: string | null;
  overSlotOk: boolean;
}

function renderSvgShape(
  shape: ShapePiece['shape'],
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  stroke?: string,
  dashed?: boolean,
  rotation = 0
) {
  const strokeProps = stroke
    ? { stroke, strokeWidth: 2.5, strokeDasharray: dashed ? '6 4' : undefined }
    : {};
  const cx = x + w / 2;
  const cy = y + h / 2;
  const transform = rotation ? `rotate(${rotation} ${cx} ${cy})` : undefined;

  let el: React.ReactNode = null;
  switch (shape) {
    case 'triangle-up':
      el = <polygon points={`${x + w / 2},${y} ${x + w},${y + h} ${x},${y + h}`} fill={fill} {...strokeProps} />;
      break;
    case 'triangle-left':
      el = <polygon points={`${x + w},${y} ${x + w},${y + h} ${x},${y + h}`} fill={fill} {...strokeProps} />;
      break;
    case 'triangle-right':
      el = <polygon points={`${x},${y} ${x + w},${y + h} ${x},${y + h}`} fill={fill} {...strokeProps} />;
      break;
    case 'square':
    case 'rectangle':
      el = <rect x={x} y={y} width={w} height={h} rx={4} fill={fill} {...strokeProps} />;
      break;
    case 'circle':
      el = <ellipse cx={cx} cy={cy} rx={w / 2} ry={h / 2} fill={fill} {...strokeProps} />;
      break;
    case 'semicircle':
      el = (
        <path
          d={`M ${x} ${y} L ${x + w} ${y} A ${w / 2} ${h} 0 0 1 ${x} ${y} Z`}
          fill={fill}
          {...strokeProps}
        />
      );
      break;
    default:
      return null;
  }

  return transform ? <g transform={transform}>{el}</g> : el;
}

export const ShapePuzzleEngine: React.FC<ShapePuzzleEngineProps> = ({
  task,
  solved,
  onAttemptWrong,
  onComplete
}) => {
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(
    task.pieces?.[0]?.id || null
  );
  const [rotations, setRotations] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    (task.pieces || []).forEach((p) => {
      init[p.id] = p.initialRotation ?? 0;
    });
    return init;
  });
  const [placedSlots, setPlacedSlots] = useState<Record<string, { piece: ShapePiece; rotation: number }>>({});

  // Mirror-symmetry mode state
  const [activeColor, setActiveColor] = useState<string>(task.palette?.[0] || '#557fe0');
  const [rightPainted, setRightPainted] = useState<Record<string, string>>({});

  // V2.1 Pointer Events 触控拖拽（compose 模式：按住积木拖到上方虚线槽位松手拼接）
  const [dragState, setDragState] = useState<PieceDragState | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragMetaRef = useRef<PieceDragMeta | null>(null);
  const suppressClickRef = useRef(false);

  // --- Mode 1: Compose (Tangram / Geometric Shapes, optional 90° rotation) ---
  if (task.mode === 'compose') {
    const pieces = task.pieces || [];
    const slots = task.slots || [];
    const usedIds = new Set(Object.values(placedSlots).map((entry) => entry.piece.id));
    const hasRotatable = pieces.some((p) => p.rotatable);
    const selectedPiece = pieces.find((p) => p.id === selectedPieceId) || null;
    const boardW = task.boardWidth || 320;
    const boardH = task.boardHeight || 260;

    const normalizedRot = (pieceId: string): number => ((rotations[pieceId] ?? 0) % 360 + 360) % 360;

    const handleRotateSelected = () => {
      if (solved || !selectedPiece || !selectedPiece.rotatable) return;
      soundEngine.playTap();
      setRotations((prev) => ({
        ...prev,
        [selectedPiece.id]: ((prev[selectedPiece.id] ?? 0) + 90) % 360
      }));
      // 盘活 shared 短句：仅在当前没有主语音（题干 / 反馈）播放时轻触提示，绝不打断题干朗读
      if (!speechEngine.isEnglishPlaying()) {
        const line = getSharedVoice('turn_it_around');
        if (line) speechEngine.playEnglish(line.audio, line.text);
      }
    };

    /** 校验某块积木能否放进某个槽位（形状 + 当前旋转角度） */
    const evaluateSlot = (pieceId: string, slotId: string): { ok: boolean; reason: 'ok' | 'shape' | 'rotation' } => {
      const piece = pieces.find((p) => p.id === pieceId);
      const slot = slots.find((s) => s.id === slotId);
      if (!piece || !slot) return { ok: false, reason: 'shape' };
      if (!slot.acceptsShapes.includes(piece.shape)) return { ok: false, reason: 'shape' };
      const curRot = normalizedRot(piece.id);
      if (slot.acceptedRotations && slot.acceptedRotations.length > 0) {
        const normalizedAccepted = slot.acceptedRotations.map((r) => ((r % 360) + 360) % 360);
        if (!normalizedAccepted.includes(curRot)) return { ok: false, reason: 'rotation' };
      }
      return { ok: true, reason: 'ok' };
    };

    /** 把屏幕坐标换算成 SVG viewBox 坐标，找出指针命中的空槽位（宽容 8 个 viewBox 单位） */
    const findSlotAt = (clientX: number, clientY: number): string | null => {
      const svg = svgRef.current;
      if (!svg) return null;
      const rect = svg.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const x = ((clientX - rect.left) / rect.width) * boardW;
      const y = ((clientY - rect.top) / rect.height) * boardH;
      const pad = 8;
      let best: string | null = null;
      let bestArea = Infinity;
      for (const slot of slots) {
        if (placedSlots[slot.id]) continue;
        if (x >= slot.x - pad && x <= slot.x + slot.w + pad && y >= slot.y - pad && y <= slot.y + slot.h + pad) {
          const area = slot.w * slot.h;
          if (area < bestArea) {
            bestArea = area;
            best = slot.id;
          }
        }
      }
      return best;
    };

    /** 尝试把积木放进槽位（点击与拖拽共用）：不匹配只温和提示，绝不判错惩罚 */
    const attemptPlacePiece = (pieceId: string, slotId: string, fromDrag = false) => {
      if (solved) return;
      const slot = slots.find((s) => s.id === slotId);
      if (!slot) return;
      if (placedSlots[slotId]) {
        if (fromDrag) {
          soundEngine.playGentleNudge();
          onAttemptWrong('这个虚线框里已经有图形啦，换一个空的虚线框试试看！');
        }
        return;
      }
      const piece = pieces.find((p) => p.id === pieceId);
      if (!piece) return;

      const verdict = evaluateSlot(pieceId, slotId);
      if (!verdict.ok) {
        soundEngine.playGentleNudge();
        if (verdict.reason === 'shape') {
          onAttemptWrong(`这块“${piece.label}”和这个虚线框的形状不太一样哦，试试放到别的虚线框，或者换一块图形！`);
        } else {
          onAttemptWrong(`形状对啦，不过方向还差一点点！先点「↻ 转一下」把“${piece.label}”转到和虚线框一样的方向再放进去！`);
        }
        return;
      }

      const curRot = normalizedRot(piece.id);
      soundEngine.playPop();
      const nextPlaced = { ...placedSlots, [slotId]: { piece, rotation: curRot } };
      setPlacedSlots(nextPlaced);

      const nextPiece = pieces.find((p) => p.id !== piece.id && !usedIds.has(p.id));
      setSelectedPieceId(nextPiece?.id || null);

      if (Object.keys(nextPlaced).length === slots.length) {
        soundEngine.playSuccess();
        onComplete();
      }
    };

    const handleSlotClick = (slotId: string) => {
      if (solved) return;
      const slot = slots.find((s) => s.id === slotId);
      if (!slot) return;

      if (placedSlots[slotId]) {
        soundEngine.playTap();
        const removed = placedSlots[slotId].piece;
        const next = { ...placedSlots };
        delete next[slotId];
        setPlacedSlots(next);
        if (!selectedPieceId) setSelectedPieceId(removed.id);
        return;
      }

      if (!selectedPieceId) {
        onAttemptWrong('先点一下下面的一块图形积木，再点上面虚线框放进去哦！');
        return;
      }

      attemptPlacePiece(selectedPieceId, slotId, false);
    };

    // ---------- V2.1 Pointer Events 拖拽：按住积木拖到 SVG 虚线槽位松手 ----------
    const handlePiecePointerDown = (piece: ShapePiece, e: React.PointerEvent<HTMLButtonElement>) => {
      if (solved || usedIds.has(piece.id)) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragMetaRef.current = {
        pointerId: e.pointerId,
        pieceId: piece.id,
        startX: e.clientX,
        startY: e.clientY,
        active: false,
        overSlotId: null,
        overSlotOk: false
      };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on older WebKit
      }
    };

    const handlePiecePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
      const meta = dragMetaRef.current;
      if (!meta || meta.pointerId !== e.pointerId || solved) return;
      if (!meta.active) {
        const dx = e.clientX - meta.startX;
        const dy = e.clientY - meta.startY;
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
        meta.active = true;
        soundEngine.playTap();
        setSelectedPieceId(meta.pieceId);
        // 轻触操作提示（不打断正在播放的题干语音）
        if (!speechEngine.isEnglishPlaying()) {
          const line = getSharedVoice('put_it_here');
          if (line) speechEngine.playEnglish(line.audio, line.text);
        }
      }
      if (e.cancelable) e.preventDefault();
      // V2.1.1 浮空积木视觉中心约在 clientY - 52：优先按视觉中心判命中，未命中再回退到指针原坐标
      // （兼顾 6 岁孩子盯着积木对齐槽位，以及鼠标指针直接对准槽位的两种习惯）
      const slotId = findSlotAt(e.clientX, e.clientY - 52) ?? findSlotAt(e.clientX, e.clientY);
      const ok = slotId ? evaluateSlot(meta.pieceId, slotId).ok : false;
      meta.overSlotId = slotId;
      meta.overSlotOk = ok;
      setDragState({
        pieceId: meta.pieceId,
        pointerX: e.clientX,
        pointerY: e.clientY,
        overSlotId: slotId,
        overSlotOk: ok
      });
    };

    const finishPieceDrag = (e: React.PointerEvent<HTMLButtonElement>, cancelled: boolean) => {
      const meta = dragMetaRef.current;
      if (!meta || meta.pointerId !== e.pointerId) return;
      dragMetaRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release errors
      }
      if (!meta.active) {
        setDragState(null);
        return;
      }
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 80);
      const slotId = cancelled ? null : meta.overSlotId;
      setDragState(null);
      if (!slotId) return; // 没命中槽位 / 被系统手势打断：弹回积木盘，不打扰
      attemptPlacePiece(meta.pieceId, slotId, true);
    };

    const ghostPiece = dragState ? pieces.find((p) => p.id === dragState.pieceId) || null : null;

    return (
      <div className="engine-stage shape-stage">
        <p className="interact-tip">
          {hasRotatable
            ? '🧩 按住积木拖到上方虚线框松手，或先点积木再点虚线框；方向不对点「↻ 转一下」'
            : '🧩 按住积木拖到上方虚线框松手，或者先点下面图形再点虚线位置（点已放图形可取下）'}
        </p>
        <div className="shape-board-wrap">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${boardW} ${boardH}`}
            className="shape-board-svg"
          >
            <rect
              x="4"
              y="4"
              width={boardW - 8}
              height={boardH - 8}
              rx="20"
              fill="#f7faff"
              stroke="#dbe6fa"
              strokeWidth="2"
            />
            {slots.map((slot) => {
              const placed = placedSlots[slot.id];
              const shapeType = placed ? placed.piece.shape : slot.acceptsShapes[0];
              const slotRot = placed ? placed.rotation : (slot.acceptedRotations?.[0] ?? 0);
              const isHovered = !placed && dragState?.overSlotId === slot.id;
              return (
                <g
                  key={slot.id}
                  className={`shape-slot-group ${isHovered ? (dragState?.overSlotOk ? 'shape-slot-drop-ok' : 'shape-slot-drop-warn') : ''}`}
                  onClick={() => handleSlotClick(slot.id)}
                >
                  {renderSvgShape(
                    shapeType,
                    slot.x,
                    slot.y,
                    slot.w,
                    slot.h,
                    placed ? placed.piece.color : '#eef3fc',
                    placed ? '#ffffff' : '#8aa5d6',
                    !placed,
                    slotRot
                  )}
                  {!placed && slot.hintLabel && (
                    <text
                      x={slot.x + slot.w / 2}
                      y={slot.y + slot.h / 2 + 5}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="700"
                      fill="#7b8fae"
                      pointerEvents="none"
                    >
                      {slot.hintLabel}
                    </text>
                  )}
                  {isHovered && (
                    <rect
                      className="shape-slot-hover-ring"
                      x={slot.x - 4}
                      y={slot.y - 4}
                      width={slot.w + 8}
                      height={slot.h + 8}
                      rx="12"
                      fill="none"
                      stroke={dragState?.overSlotOk ? '#53b584' : '#f3b74c'}
                      strokeWidth="4"
                      strokeDasharray={dragState?.overSlotOk ? undefined : '8 5'}
                      pointerEvents="none"
                    />
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {dragState && (
          <p className="drag-tip">
            ✋ 把积木拖到虚线框里松手就拼好啦！{dragState.overSlotId ? (dragState.overSlotOk ? '✅ 这个位置刚刚好！' : '再看看方向和形状哦～') : ''}
          </p>
        )}

        {!solved && hasRotatable && (
          <div className="rotate-toolbar">
            <button
              type="button"
              className="btn-rotate"
              disabled={!selectedPiece || !selectedPiece.rotatable || usedIds.has(selectedPiece.id)}
              onClick={handleRotateSelected}
            >
              ↻ 转一下（旋转 90°）
            </button>
            {selectedPiece?.rotatable && !usedIds.has(selectedPiece.id) && (
              <span className="muted-small">
                当前方向：{rotations[selectedPiece.id] ?? 0}°
              </span>
            )}
          </div>
        )}

        {!solved && (
          <div className="piece-tray">
            {pieces.map((p) => {
              const isUsed = usedIds.has(p.id);
              const isSelected = selectedPieceId === p.id && !isUsed;
              const curRot = rotations[p.id] ?? 0;
              const isDraggingOrigin = dragState?.pieceId === p.id;
              return (
                <button
                  key={p.id}
                  disabled={isUsed}
                  onClick={() => {
                    if (suppressClickRef.current) return;
                    soundEngine.playTap();
                    setSelectedPieceId(p.id);
                  }}
                  onPointerDown={(e) => handlePiecePointerDown(p, e)}
                  onPointerMove={handlePiecePointerMove}
                  onPointerUp={(e) => finishPieceDrag(e, false)}
                  onPointerCancel={(e) => finishPieceDrag(e, true)}
                  className={`piece-btn ${isSelected ? 'piece-selected' : ''} ${isUsed ? 'piece-used' : ''} ${isDraggingOrigin ? 'piece-placeholder' : ''}`}
                  title="点一下选中，或按住拖到上方虚线框"
                >
                  <svg viewBox="0 0 60 60" width="48" height="48">
                    {renderSvgShape(p.shape, 10, 10, 40, 40, p.color, undefined, false, curRot)}
                  </svg>
                  <small>{p.label}</small>
                </button>
              );
            })}
          </div>
        )}

        {/* 浮空幽灵积木：保持当前旋转角度，浮在手指上方 */}
        {dragState &&
          ghostPiece &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              className="shape-ghost"
              aria-hidden="true"
              style={{ left: dragState.pointerX, top: dragState.pointerY }}
            >
              <svg viewBox="0 0 60 60" width="66" height="66">
                {renderSvgShape(
                  ghostPiece.shape,
                  10,
                  10,
                  40,
                  40,
                  ghostPiece.color,
                  undefined,
                  false,
                  rotations[ghostPiece.id] ?? 0
                )}
              </svg>
            </div>,
            document.body
          )}
      </div>
    );
  }

  // --- Mode 2: Mirror Symmetry Painting ---
  const rows = task.gridRows || 3;
  const cols = task.gridCols || 2;
  const leftMap = new Map<string, string>();
  (task.leftPattern || []).forEach((cell) => {
    leftMap.set(`${cell.r}-${cell.c}`, cell.color);
  });

  const toggleRightCell = (r: number, c: number) => {
    if (solved) return;
    soundEngine.playPop();
    const key = `${r}-${c}`;
    setRightPainted((prev) => {
      const next = { ...prev };
      if (next[key] === activeColor) {
        delete next[key];
      } else {
        next[key] = activeColor;
      }
      return next;
    });
  };

  const handleCheckSymmetry = () => {
    if (solved) return;
    let allMatch = true;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const expected = leftMap.get(`${r}-${cols - 1 - c}`) || null;
        const actual = rightPainted[`${r}-${c}`] || null;
        if (expected !== actual) {
          allMatch = false;
          break;
        }
      }
    }
    if (allMatch) {
      soundEngine.playSuccess();
      onComplete();
    } else {
      soundEngine.playGentleNudge();
      onAttemptWrong('再照着中间镜子线一行一行对比一下：离镜子线近的在右边也近，颜色也要一样哦！');
    }
  };

  return (
    <div className="engine-stage symmetry-stage">
      {(task.palette?.length || 0) > 1 && !solved && (
        <div className="palette-bar">
          <span>选择画笔颜色：</span>
          {task.palette?.map((col) => (
            <button
              key={col}
              className={`color-swatch ${activeColor === col ? 'swatch-active' : ''}`}
              style={{ backgroundColor: col }}
              onClick={() => {
                soundEngine.playTap();
                setActiveColor(col);
              }}
              aria-label={`选择颜色 ${col}`}
            />
          ))}
        </div>
      )}

      <div className="mirror-board">
        <div className="mirror-half">
          <div className="half-title">左边图案</div>
          <div className="sym-grid" style={{ gridTemplateColumns: `repeat(${cols}, 54px)` }}>
            {Array.from({ length: rows }).map((_, r) =>
              Array.from({ length: cols }).map((__, c) => {
                const col = leftMap.get(`${r}-${c}`);
                return (
                  <div
                    key={`L-${r}-${c}`}
                    className="sym-cell sym-ref"
                    style={{ backgroundColor: col || '#f4f7fc' }}
                  />
                );
              })
            )}
          </div>
        </div>

        <div className="mirror-axis" aria-label="对称镜子线">
          <EmojiGlyph emoji="🪞" />
        </div>

        <div className="mirror-half">
          <div className="half-title">右边画一画</div>
          <div className="sym-grid" style={{ gridTemplateColumns: `repeat(${cols}, 54px)` }}>
            {Array.from({ length: rows }).map((_, r) =>
              Array.from({ length: cols }).map((__, c) => {
                const col = rightPainted[`${r}-${c}`];
                return (
                  <button
                    key={`R-${r}-${c}`}
                    type="button"
                    disabled={solved}
                    onClick={() => toggleRightCell(r, c)}
                    className="sym-cell sym-paintable"
                    style={{ backgroundColor: col || '#ffffff' }}
                    aria-label={`右边第${r + 1}行第${c + 1}列`}
                  />
                );
              })
            )}
          </div>
        </div>
      </div>

      {!solved && (
        <div className="engine-footer-actions">
          <button
            className="btn-secondary"
            onClick={() => {
              soundEngine.playTap();
              setRightPainted({});
            }}
          >
            ↺ 擦掉重画
          </button>
          <button className="btn-primary btn-check" onClick={handleCheckSymmetry}>
            ✅ 画好了，照镜子检查
          </button>
        </div>
      )}
    </div>
  );
};