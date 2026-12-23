import React from 'react';
import { VisualSpec } from '../../types/curriculum';
import { EmojiGlyph, renderEmojiText } from './EmojiGlyph';

interface SvgVisualProps {
  visual?: VisualSpec;
}

export const SvgVisual: React.FC<SvgVisualProps> = ({ visual }) => {
  if (!visual) return null;
  const { kind, data } = visual;

  if (kind === 'emoji-row') {
    const items = (data.items as string[]) || [];
    const groupBy = Number(data.groupBy) || 5;
    return (
      <div className="visual-card">
        <div
          className="emoji-grid"
          style={{ gridTemplateColumns: `repeat(${Math.min(items.length, groupBy)}, minmax(44px, auto))` }}
        >
          {items.map((item, idx) => (
            <span key={idx} className="emoji-token">
              <EmojiGlyph emoji={item} />
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (kind === 'apple-groups') {
    const left = Number(data.left) || 0;
    const right = Number(data.right) || 0;
    const leftEmoji = (data.emoji as string) || '🍎';
    const rightEmoji = (data.rightEmoji as string) || leftEmoji;
    return (
      <div className="visual-card apple-groups">
        <div className="group-box">
          <div className="group-emojis">
            {Array.from({ length: left }).map((_, i) => (
              <span key={i}><EmojiGlyph emoji={leftEmoji} /></span>
            ))}
          </div>
          <span className="group-badge">{left} 个</span>
        </div>
        <div className="group-plus">+</div>
        <div className="group-box">
          <div className="group-emojis">
            {Array.from({ length: right }).map((_, i) => (
              <span key={i}><EmojiGlyph emoji={rightEmoji} /></span>
            ))}
          </div>
          <span className="group-badge">{right} 个</span>
        </div>
      </div>
    );
  }

  if (kind === 'compare-bars') {
    const mode = String(data.mode || 'blocks');

    if (mode === 'blocks') {
      const items = (data.items as Array<{ label: string; count: number; color: string }>) || [];
      return (
        <div className="visual-card compare-bars">
          {items.map((row, idx) => (
            <div key={idx} className="compare-row">
              <span className="compare-label">{row.label}</span>
              <div className="block-strip">
                {Array.from({ length: row.count }).map((_, i) => (
                  <span
                    key={i}
                    className="unit-block"
                    style={{ backgroundColor: row.color }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (mode === 'spaced') {
      const top = data.top as { emoji: string; count: number; gap: number; label: string };
      const bottom = data.bottom as { emoji: string; count: number; gap: number; label: string };
      return (
        <div className="visual-card spaced-compare">
          <div className="spaced-row">
            <span className="compare-label">{top.label}</span>
            <div className="spaced-items" style={{ gap: `${top.gap}px` }}>
              {Array.from({ length: top.count }).map((_, i) => (
                <span key={i} className="spaced-gem"><EmojiGlyph emoji={top.emoji} /></span>
              ))}
            </div>
          </div>
          <div className="spaced-row">
            <span className="compare-label">{bottom.label}</span>
            <div className="spaced-items" style={{ gap: `${bottom.gap}px` }}>
              {Array.from({ length: bottom.count }).map((_, i) => (
                <span key={i} className="spaced-gem"><EmojiGlyph emoji={bottom.emoji} /></span>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (mode === 'stairs') {
      const counts = (data.counts as number[]) || [];
      const maxVal = Math.max(...counts, 5);
      return (
        <div className="visual-card stairs-visual">
          <svg viewBox="0 0 360 155" className="svg-fit">
            {counts.map((c, idx) => {
              const barH = (c / maxVal) * 95 + 14;
              const x = 25 + idx * 62;
              const y = 125 - barH;
              return (
                <g key={idx}>
                  <rect x={x} y={y} width={44} height={barH} rx={10} fill="#6c9df5" opacity={0.85} />
                  <text x={x + 22} y={y - 6} textAnchor="middle" fontSize="15" fontWeight="700" fill="#2b3d59">
                    {c}
                  </text>
                  <text x={x + 22} y={144} textAnchor="middle" fontSize="12" fill="#6b7b94">
                    第{idx + 1}级
                  </text>
                </g>
              );
            })}
            {Boolean(data.showNextQuestion) && (
              <g>
                <rect
                  x={25 + counts.length * 62}
                  y={52}
                  width={44}
                  height={73}
                  rx={10}
                  fill="#eef4ff"
                  stroke="#557fe0"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                />
                <text x={25 + counts.length * 62 + 22} y={96} textAnchor="middle" fontSize="24" fontWeight="800" fill="#557fe0">
                  ?
                </text>
              </g>
            )}
          </svg>
        </div>
      );
    }

    if (mode === 'pencils' || mode === 'offset-ruler') {
      const items = (data.items as Array<{ label: string; length: number; start?: number; color: string }>) || [];
      const unitW = 28;
      const startX = 76;
      return (
        <div className="visual-card">
          <svg viewBox="0 0 390 150" className="svg-fit">
            {/* Ruler grid background */}
            {Array.from({ length: 11 }).map((_, tick) => {
              const x = startX + tick * unitW;
              return (
                <g key={tick}>
                  <line x1={x} y1={16} x2={x} y2={122} stroke="#dce5f5" strokeWidth={tick === 0 ? 2.5 : 1} />
                  <text x={x} y={140} textAnchor="middle" fontSize="12" fill="#6b7b94" fontWeight="600">
                    {tick}
                  </text>
                </g>
              );
            })}
            <line x1={startX} y1={122} x2={startX + 10 * unitW} y2={122} stroke="#9fb3d6" strokeWidth="2" />
            {items.map((it, idx) => {
              const x = startX + (it.start || 0) * unitW;
              const w = it.length * unitW;
              const y = 30 + idx * 46;
              return (
                <g key={idx}>
                  <text x={8} y={y + 18} fontSize="13" fontWeight="700" fill="#2b3d59">
                    {it.label}
                  </text>
                  {mode === 'pencils' ? (
                    <>
                      <rect x={x} y={y} width={w - 10} height={24} rx={6} fill={it.color} />
                      <polygon points={`${x + w - 12},${y} ${x + w},${y + 12} ${x + w - 12},${y + 24}`} fill="#f6d1a7" />
                      <polygon points={`${x + w - 4},${y + 8} ${x + w},${y + 12} ${x + w - 4},${y + 16}`} fill="#3b475c" />
                    </>
                  ) : (
                    <>
                      <rect x={x} y={y + 2} width={w} height={20} rx={5} fill={it.color} />
                      <line x1={x} y1={y - 2} x2={x} y2={y + 26} stroke={it.color} strokeWidth="2.5" strokeDasharray="3 2" />
                      <line x1={x + w} y1={y - 2} x2={x + w} y2={y + 26} stroke={it.color} strokeWidth="2.5" strokeDasharray="3 2" />
                    </>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      );
    }
  }

  if (kind === 'balance-scale') {
    const leftEmoji = String(data.leftEmoji || '🍉');
    const rightEmoji = String(data.rightEmoji || '🍎');
    const leftLabel = String(data.leftLabel || '');
    const rightLabel = String(data.rightLabel || '');
    const tilt = String(data.tilt || 'level');
    const angle = tilt === 'left' ? -11 : tilt === 'right' ? 11 : 0;

    return (
      <div className="visual-card">
        <svg viewBox="0 0 360 175" className="svg-fit">
          {/* Base triangle */}
          <polygon points="180,95 148,158 212,158" fill="#a7b7d6" />
          <rect x="120" y="154" width="120" height="12" rx="6" fill="#7c91b8" />
          {/* Tilting beam */}
          <g transform={`rotate(${angle} 180 95)`}>
            <rect x="52" y="88" width="256" height="12" rx="6" fill="#557fe0" />
            {/* Left tray sitting cleanly on beam */}
            <path d="M38 82 Q78 94 118 82 L112 88 L44 88 Z" fill="#ffd166" />
            <text x="78" y="75" textAnchor="middle" fontSize="30">{leftEmoji}</text>
            <text x="78" y="118" textAnchor="middle" fontSize="12" fontWeight="700" fill="#2b3d59">{leftLabel}</text>
            {/* Right tray sitting cleanly on beam */}
            <path d="M242 82 Q282 94 322 82 L316 88 L248 88 Z" fill="#ffd166" />
            <text x="282" y="75" textAnchor="middle" fontSize={rightEmoji.length > 2 ? '20' : '30'}>{rightEmoji}</text>
            <text x="282" y="118" textAnchor="middle" fontSize="12" fontWeight="700" fill="#2b3d59">{rightLabel}</text>
          </g>
          <circle cx="180" cy="95" r="9" fill="#ffd166" stroke="#557fe0" strokeWidth="3" />
        </svg>
      </div>
    );
  }

  if (kind === 'number-line') {
    const min = Number(data.min) || 1;
    const max = Number(data.max) || 10;
    const highlight = typeof data.highlight === 'number' ? data.highlight : null;
    const blanks = (data.blanks as number[]) || [];
    const hops = (data.hops as number[]) || [];
    const jumpFrom = typeof data.jumpFrom === 'number' ? data.jumpFrom : null;
    const jumpSteps = typeof data.jumpSteps === 'number' ? data.jumpSteps : 0;
    const nums = Array.from({ length: max - min + 1 }, (_, i) => min + i);
    const width = 380;
    const pad = 28;
    const step = (width - pad * 2) / Math.max(1, nums.length - 1);
    const xOf = (n: number) => pad + (n - min) * step;

    return (
      <div className="visual-card">
        <svg viewBox="0 0 380 112" className="svg-fit">
          <line x1={pad - 8} y1="70" x2={width - pad + 10} y2="70" stroke="#7d95be" strokeWidth="4" strokeLinecap="round" />
          {/* Hops */}
          {hops.length > 1 &&
            hops.slice(0, -1).map((n, i) => {
              const x1 = xOf(n);
              const x2 = xOf(hops[i + 1]);
              const mid = (x1 + x2) / 2;
              return (
                <path
                  key={i}
                  d={`M ${x1} 58 Q ${mid} 18 ${x2} 58`}
                  fill="none"
                  stroke="#5dbd8a"
                  strokeWidth="3"
                  strokeDasharray="5 3"
                />
              );
            })}
          {hops.length > 1 && Boolean(data.hideTarget) && (() => {
            const diff = hops[1] - hops[0];
            const last = hops[hops.length - 1];
            const x1 = xOf(last);
            const x2 = xOf(last + diff);
            const mid = (x1 + x2) / 2;
            return (
              <path
                d={`M ${x1} 58 Q ${mid} 18 ${x2} 58`}
                fill="none"
                stroke="#f3a655"
                strokeWidth="3"
                strokeDasharray="5 3"
              />
            );
          })()}
          {jumpFrom !== null &&
            Array.from({ length: jumpSteps }).map((_, i) => {
              const x1 = xOf(jumpFrom + i);
              const x2 = xOf(jumpFrom + i + 1);
              const mid = (x1 + x2) / 2;
              return (
                <path
                  key={i}
                  d={`M ${x1} 56 Q ${mid} 22 ${x2} 56`}
                  fill="none"
                  stroke="#ef6f6c"
                  strokeWidth="3"
                />
              );
            })}
          {nums.map((n) => {
            const x = xOf(n);
            const isBlank = blanks.includes(n) || (Boolean(data.hideTarget) && jumpFrom !== null && n === jumpFrom + jumpSteps);
            const isHopTarget = Boolean(data.hideTarget) && hops.length > 1 && n === hops[hops.length - 1] + (hops[1] - hops[0]);
            const isHl = highlight === n || hops.includes(n);
            return (
              <g key={n}>
                <circle
                  cx={x}
                  cy="70"
                  r={isHl ? 14 : 11}
                  fill={isBlank || isHopTarget ? '#fff4d6' : isHl ? '#557fe0' : '#ffffff'}
                  stroke={isBlank || isHopTarget ? '#e08d3c' : '#557fe0'}
                  strokeWidth="2.5"
                />
                <text
                  x={x}
                  y="75"
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="800"
                  fill={isBlank || isHopTarget ? '#d4741c' : isHl ? '#ffffff' : '#2b3d59'}
                >
                  {isBlank || isHopTarget ? '?' : n}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  if (kind === 'train-pattern') {
    const items = (data.items as string[]) || [];
    return (
      <div className="visual-card train-visual">
        <span className="train-head" aria-hidden="true">🚂</span>
        {items.map((item, idx) => (
          <div key={idx} className={`train-car ${item === '❓' ? 'train-car-blank' : ''}`}>
            <span><EmojiGlyph emoji={item} /></span>
          </div>
        ))}
      </div>
    );
  }

  if (kind === 'animal-line') {
    const items = (data.items as string[]) || [];
    return (
      <div className="visual-card animal-line">
        {items.map((item, idx) => (
          <div key={idx} className="animal-slot">
            <span className="animal-big"><EmojiGlyph emoji={item} /></span>
            <span className="animal-idx">第 {idx + 1}</span>
          </div>
        ))}
      </div>
    );
  }

  if (kind === 'clock') {
    const hour = Number(data.hour) || 12;
    const minute = Number(data.minute) || 0;
    const hourAngle = ((hour % 12) + minute / 60) * 30;
    const minAngle = minute * 6;
    return (
      <div className="visual-card">
        <svg viewBox="0 0 180 180" className="clock-svg">
          <circle cx="90" cy="90" r="78" fill="#fffdf6" stroke="#557fe0" strokeWidth="8" />
          {Array.from({ length: 12 }, (_, i) => {
            const rad = ((i * 30 - 90) * Math.PI) / 180;
            return (
              <line
                key={`tick-${i}`}
                x1={90 + Math.cos(rad) * 68}
                y1={90 + Math.sin(rad) * 68}
                x2={90 + Math.cos(rad) * 74}
                y2={90 + Math.sin(rad) * 74}
                stroke="#9fb3d6"
                strokeWidth={i % 3 === 0 ? 3 : 1.8}
                strokeLinecap="round"
              />
            );
          })}
          {Array.from({ length: 12 }, (_, i) => i + 1).map((num) => {
            const rad = ((num * 30 - 90) * Math.PI) / 180;
            const tx = 90 + Math.cos(rad) * 58;
            const ty = 90 + Math.sin(rad) * 58 + 5;
            return (
              <text key={num} x={tx} y={ty} textAnchor="middle" fontSize="14" fontWeight="800" fill="#2b3d59">
                {num}
              </text>
            );
          })}
          {/* Minute hand */}
          <line
            x1="90"
            y1="90"
            x2="90"
            y2="34"
            stroke="#6c9df5"
            strokeWidth="5"
            strokeLinecap="round"
            transform={`rotate(${minAngle} 90 90)`}
          />
          {/* Hour hand */}
          <line
            x1="90"
            y1="90"
            x2="90"
            y2="48"
            stroke="#ef6f6c"
            strokeWidth="7"
            strokeLinecap="round"
            transform={`rotate(${hourAngle} 90 90)`}
          />
          <circle cx="90" cy="90" r="6" fill="#2b3d59" />
        </svg>
      </div>
    );
  }

  if (kind === 'shapes-gallery') {
    const shapes = (data.shapes as string[]) || [];
    return (
      <div className="visual-card shapes-gallery">
        {shapes.map((s, idx) => (
          <svg key={idx} viewBox="0 0 80 80" className="shape-thumb">
            {s === 'triangle' && <polygon points="40,12 70,66 10,66" fill="#ef6f6c" />}
            {s === 'square' && <rect x="14" y="14" width="52" height="52" rx="4" fill="#557fe0" />}
            {s === 'rectangle' && <rect x="8" y="20" width="64" height="40" rx="4" fill="#5dbd8a" />}
            {s === 'circle' && <circle cx="40" cy="40" r="28" fill="#f3b74c" />}
          </svg>
        ))}
      </div>
    );
  }

  if (kind === 'coin-shop') {
    const items = (data.items as Array<{ emoji: string; name: string; price: number }>) || [];
    return (
      <div className="visual-card shop-grid">
        {items.map((it, idx) => (
          <div key={idx} className="shop-card">
            <span className="shop-emoji"><EmojiGlyph emoji={it.emoji} /></span>
            <strong>{it.name}</strong>
            <span className="price-tag"><EmojiGlyph emoji="🪙" /> {it.price} 元</span>
          </div>
        ))}
      </div>
    );
  }

  if (kind === 'clue-cards') {
    const clues = (data.clues as string[]) || [];
    return (
      <div className="visual-card clue-stack">
        {clues.map((clue, idx) => (
          <div key={idx} className="clue-pill">
            <span className="clue-num">线索 {idx + 1}</span>
            <span>{renderEmojiText(clue)}</span>
          </div>
        ))}
      </div>
    );
  }

  if (kind === 'ten-frame') {
    const mode = String(data.mode || 'dots');
    if (mode === 'bundles') {
      const tens = Number(data.tens) || 0;
      const ones = Number(data.ones) || 0;
      return (
        <div className="visual-card ten-frame-bundles">
          <div className="bundle-group">
            <span className="bundle-label">十位（每捆 10 根）</span>
            <div className="bundle-items">
              {Array.from({ length: tens }).map((_, i) => (
                <div key={i} className="ten-bundle-icon" title="1 捆 = 10 根">
                  <div className="bundle-sticks">
                    {Array.from({ length: 5 }).map((__, s) => (
                      <i key={s} />
                    ))}
                  </div>
                  <span>10</span>
                </div>
              ))}
              {tens === 0 && <span className="muted-small">0 捆</span>}
            </div>
          </div>
          <div className="group-plus">+</div>
          <div className="bundle-group">
            <span className="bundle-label">个位（单根小棒）</span>
            <div className="ones-sticks">
              {Array.from({ length: ones }).map((_, i) => (
                <span key={i} className="one-stick" />
              ))}
              {ones === 0 && <span className="muted-small">0 根</span>}
            </div>
            <span className="group-badge">{ones} 根</span>
          </div>
        </div>
      );
    }

    const first = Number(data.first) || 0;
    const second = Number(data.second) || 0;
    const frames = Number(data.frames) || (first + second > 10 ? 2 : 1);
    const firstColor = String(data.firstColor || '#ef6f6c');
    const secondColor = String(data.secondColor || '#4e7ae6');
    const totalDots = first + second;
    const renderFrame = (frameIdx: number) => {
      const base = frameIdx * 10;
      return (
        <div key={frameIdx} className="ten-frame-box">
          {Array.from({ length: 10 }).map((_, cellIdx) => {
            const globalIdx = base + cellIdx;
            let dotColor: string | null = null;
            if (globalIdx < first) dotColor = firstColor;
            else if (globalIdx < totalDots) dotColor = secondColor;
            return (
              <div key={cellIdx} className="ten-frame-cell">
                {dotColor && <span className="ten-frame-dot" style={{ backgroundColor: dotColor }} />}
              </div>
            );
          })}
        </div>
      );
    };
    return (
      <div className="visual-card ten-frame-wrap">
        {Array.from({ length: frames }).map((_, fi) => renderFrame(fi))}
      </div>
    );
  }

  if (kind === 'matrix-grid') {
    const rows = (data.rows as string[][]) || [];
    const cols = rows[0]?.length || 3;
    return (
      <div className="visual-card">
        <div
          className="visual-matrix"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(54px, 68px))` }}
        >
          {rows.flatMap((row, r) =>
            row.map((cell, c) => (
              <div
                key={`${r}-${c}`}
                className={`visual-matrix-cell ${cell === '❓' || cell === '?' ? 'visual-matrix-blank' : ''}`}
              >
                {cell}
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (kind === 'cube-stack') {
    // Isometric 3D cube stack from coordinates [x, y, z] (x=right-down, y=left-down, z=up)
    const cubes = (data.cubes as Array<[number, number, number]>) || [];
    const size = 28;
    const dx = size * 0.866;
    const dy = size * 0.5;
    // Painter's algorithm: draw back-to-front, bottom-to-top
    const sorted = [...cubes].sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[2] - b[2]);
    const pts = sorted.map(([x, y, z]) => ({
      sx: 180 + (x - y) * dx,
      sy: 128 + (x + y) * dy - z * size
    }));
    const minY = pts.length ? Math.min(...pts.map((p) => p.sy - size)) : 20;
    const maxY = pts.length ? Math.max(...pts.map((p) => p.sy + size)) : 160;
    const viewH = Math.max(150, Math.ceil(maxY - minY + 34));
    const offsetY = 18 - minY;

    return (
      <div className="visual-card">
        <svg viewBox={`0 0 360 ${viewH}`} className="svg-fit" aria-label="立体方块堆叠图">
          {pts.map((p, idx) => {
            const cx = p.sx;
            const cy = p.sy + offsetY;
            const topPts = `${cx},${cy - size} ${cx + dx},${cy - dy} ${cx},${cy} ${cx - dx},${cy - dy}`;
            const leftPts = `${cx - dx},${cy - dy} ${cx},${cy} ${cx},${cy + size} ${cx - dx},${cy + dy}`;
            const rightPts = `${cx + dx},${cy - dy} ${cx + dx},${cy + dy} ${cx},${cy + size} ${cx},${cy}`;
            return (
              <g key={idx}>
                <polygon points={topPts} fill="#ffd97d" stroke="#2f4569" strokeWidth="1.8" strokeLinejoin="round" />
                <polygon points={leftPts} fill="#f3b74c" stroke="#2f4569" strokeWidth="1.8" strokeLinejoin="round" />
                <polygon points={rightPts} fill="#de9433" stroke="#2f4569" strokeWidth="1.8" strokeLinejoin="round" />
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  if (kind === 'bar-chart') {
    const items = (data.items as Array<{ label: string; emoji: string; count: number; color: string }>) || [];
    const maxC = Math.max(...items.map((i) => i.count), 5);
    return (
      <div className="visual-card bar-chart-card">
        <div className="pictograph-grid">
          {items.map((item, idx) => (
            <div key={idx} className="pictograph-col">
              <div className="pictograph-stack" style={{ minHeight: `${maxC * 28 + 14}px` }}>
                {Array.from({ length: item.count }).map((_, k) => (
                  <span key={k} className="pictograph-dot" style={{ backgroundColor: `${item.color}26`, borderColor: item.color }}>
                    <EmojiGlyph emoji={item.emoji} />
                  </span>
                ))}
              </div>
              <strong className="pictograph-label">{item.label}</strong>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (kind === 'venn-diagram') {
    const leftTitle = String(data.leftTitle || '左边');
    const rightTitle = String(data.rightTitle || '右边');
    const leftItems = (data.leftItems as string[]) || [];
    const bothItems = (data.bothItems as string[]) || [];
    const rightItems = (data.rightItems as string[]) || [];
    return (
      <div className="visual-card">
        <svg viewBox="0 0 380 185" className="svg-fit">
          <circle cx="135" cy="100" r="74" fill="#6c9df5" fillOpacity="0.22" stroke="#557fe0" strokeWidth="2.5" />
          <circle cx="245" cy="100" r="74" fill="#f3b74c" fillOpacity="0.25" stroke="#e08d3c" strokeWidth="2.5" />
          <text x="95" y="20" textAnchor="middle" fontSize="13" fontWeight="800" fill="#365ec2">{leftTitle}</text>
          <text x="285" y="20" textAnchor="middle" fontSize="13" fontWeight="800" fill="#c07015">{rightTitle}</text>
          <text x="190" y="20" textAnchor="middle" fontSize="12" fontWeight="800" fill="#2c7a52">两边都满足</text>
          <text x="102" y="106" textAnchor="middle" fontSize="24">{leftItems.join(' ')}</text>
          <text x="190" y="106" textAnchor="middle" fontSize="24">{bothItems.join(' ')}</text>
          <text x="278" y="106" textAnchor="middle" fontSize="24">{rightItems.join(' ')}</text>
        </svg>
      </div>
    );
  }

  if (kind === 'part-whole') {
    const whole = String(data.whole ?? '?');
    const left = String(data.left ?? '?');
    const right = String(data.right ?? '?');
    const title = String(data.title || '');
    const isBlank = (v: string) => v === '?' || v === '？' || v === '❓';
    return (
      <div className="visual-card part-whole-card">
        <svg viewBox="0 0 360 210" className="svg-fit" role="img" aria-label={title || `分合图：${whole} 分成 ${left} 和 ${right}`}>
          {title && (
            <text x="180" y="18" textAnchor="middle" fontSize="13" fontWeight="800" fill="#4b5d78">
              {title}
            </text>
          )}
          {/* 连接线：整体分出两个部分 */}
          <path d="M 180 96 C 148 120 122 122 108 138" fill="none" stroke="#9fb3d6" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 180 96 C 212 120 238 122 252 138" fill="none" stroke="#9fb3d6" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="180" cy="70" r="42" fill="#fff4d6" stroke="#e08d3c" strokeWidth="3.5" />
          <text x="180" y="80" textAnchor="middle" fontSize="30" fontWeight="900" fill="#b46510">
            {whole}
          </text>
          <circle
            cx="104"
            cy="160"
            r="38"
            fill={isBlank(left) ? '#fff4d6' : '#e8f1ff'}
            stroke={isBlank(left) ? '#e08d3c' : '#557fe0'}
            strokeWidth="3.5"
            strokeDasharray={isBlank(left) ? '7 5' : undefined}
          />
          <text x="104" y="170" textAnchor="middle" fontSize="28" fontWeight="900" fill={isBlank(left) ? '#d4741c' : '#365ec2'}>
            {left}
          </text>
          <circle
            cx="256"
            cy="160"
            r="38"
            fill={isBlank(right) ? '#fff4d6' : '#e9f8ef'}
            stroke={isBlank(right) ? '#e08d3c' : '#3e9d6c'}
            strokeWidth="3.5"
            strokeDasharray={isBlank(right) ? '7 5' : undefined}
          />
          <text x="256" y="170" textAnchor="middle" fontSize="28" fontWeight="900" fill={isBlank(right) ? '#d4741c' : '#237a4d'}>
            {right}
          </text>
          <text x="180" y="202" textAnchor="middle" fontSize="11" fontWeight="700" fill="#7a8ca8">
            整体 = 部分 + 部分
          </text>
        </svg>
      </div>
    );
  }

  return null;
};
