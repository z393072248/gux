import React, { useEffect, useRef, useState } from 'react';
import { ExpressionLevel, ThinkingLabNote, ThinkingLabTask } from '../../types/curriculum';
import { guessChildPattern, PatternGuessResult } from '../../utils/patternGuesser';
import { soundEngine } from '../../utils/sound';
import { speechEngine } from '../../utils/speech';
import { RichText } from '../common/RichText';
import { EmojiGlyph } from '../common/EmojiGlyph';
import { VoiceCaption } from '../common/VoiceCaption';
import { getLabEnglishVoice } from '../../utils/voiceScript';

interface ThinkingLabEngineProps {
  challenge: ThinkingLabTask;
  speechEnabled: boolean;
  /** 该挑战此前是否已保存过观察笔记（已领过 +2 星，本次不再重复发星） */
  hasExistingNote?: boolean;
  /** 点击进入实验室时已在用户手势内预播的英文音频路径（兼容 iOS Safari） */
  preplayedAudio?: string | null;
  onSaveNote: (note: ThinkingLabNote, awardStars: boolean) => void;
  onBack: () => void;
}

const LAB_EXPRESSION_OPTIONS: Array<{ id: ExpressionLevel; label: string; emoji: string }> = [
  { id: 'explained', label: '孩子能说出规律/思路', emoji: '🌟' },
  { id: 'demonstrated', label: '孩子能边操作边展示', emoji: '🖐️' },
  { id: 'guided', label: '孩子还需要一起引导', emoji: '🌱' }
];

export const ThinkingLabEngine: React.FC<ThinkingLabEngineProps> = ({
  challenge,
  speechEnabled,
  hasExistingNote = false,
  preplayedAudio = null,
  onSaveNote,
  onBack
}) => {
  const [savedMethods, setSavedMethods] = useState<string[]>([]);
  const [savedKeys, setSavedKeys] = useState<string[]>([]);
  const [labTip, setLabTip] = useState<string | null>(null);
  const [parentNote, setParentNote] = useState('');
  const [expressionLevel, setExpressionLevel] = useState<ExpressionLevel | undefined>(undefined);
  const [hasSavedOnce, setHasSavedOnce] = useState(hasExistingNote);
  const [savedBanner, setSavedBanner] = useState(false);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);
  const labVoice = getLabEnglishVoice(challenge.id);
  const consumedPreplayRef = useRef<string | null>(preplayedAudio);

  useEffect(() => {
    return () => {
      speechEngine.stop();
    };
  }, []);

  useEffect(() => {
    if (!speechEnabled || !labVoice) return;
    if (consumedPreplayRef.current === labVoice.prompt.audio) {
      consumedPreplayRef.current = null;
      return;
    }
    speechEngine.playEnglish(labVoice.prompt.audio, labVoice.prompt.text);
  }, [speechEnabled, labVoice]);

  // LAB01: split-items
  const splitBuckets = (challenge.config.buckets as Array<{ id: string; label: string; emoji: string }>) || [];
  const splitTotal = Number(challenge.config.total) || 9;
  const [splitCounts, setSplitCounts] = useState<Record<string, number>>(() => {
    const m: Record<string, number> = {};
    splitBuckets.forEach((b) => (m[b.id] = 0));
    return m;
  });
  const splitUsed = Object.values(splitCounts).reduce((a, b) => a + b, 0);

  // LAB02: free-maze
  const mazeStart = (challenge.config.start as { r: number; c: number }) || { r: 3, c: 0 };
  const mazeGoal = (challenge.config.goal as { r: number; c: number }) || { r: 0, c: 3 };
  const mazeRows = Number(challenge.config.rows) || 4;
  const mazeCols = Number(challenge.config.cols) || 4;
  const mazeObs = (challenge.config.obstacles as Array<{ r: number; c: number; emoji: string }>) || [];
  const [mazePath, setMazePath] = useState<Array<{ r: number; c: number }>>([mazeStart]);

  // LAB03: block-tower
  const towerPalette = (challenge.config.blocks as Array<{ id: string; label: string; width: number; color: string }>) || [];
  const [tower, setTower] = useState<Array<{ id: string; label: string; width: number; color: string }>>([]);

  // LAB04: move-one-block (STRICT single-move state enforcement!)
  const initBlocks = (challenge.config.initialBlocks as Array<[number, number]>) || [];
  const initialBlockKeys = initBlocks.map(([r, c]) => `${r}-${c}`);
  const initKey = [...initialBlockKeys].sort().join('|');
  const [blocks, setBlocks] = useState<string[]>(() => [...initialBlockKeys]);
  const [pickedBlock, setPickedBlock] = useState<string | null>(null);
  const [singleMoveRecord, setSingleMoveRecord] = useState<{ from: string; to: string } | null>(null);
  const moveCount = singleMoveRecord ? 1 : 0;

  // LAB05: secret-pattern
  const labTokens = (challenge.config.tokens as string[]) || ['🔴', '🔵', '🟡', '🟢'];
  const [secretSeq, setSecretSeq] = useState<string[]>([]);
  const [owlGuess, setOwlGuess] = useState<PatternGuessResult | null>(null);

  // LAB06 & LAB08: market-budget
  const budget = Number(challenge.config.budget) || 10;
  const marketItems = (challenge.config.items as Array<{ id: string; name: string; emoji: string; price: number }>) || [];
  const [cart, setCart] = useState<string[]>([]);
  const cartTotal = cart.reduce((s, id) => s + (marketItems.find((i) => i.id === id)?.price || 0), 0);

  // LAB07: free-tangram (rotatable blocks placed on a 4x4 creative art board)
  const tangramShapes = (challenge.config.shapes as Array<{ id: string; shape: 'triangle' | 'square' | 'semicircle'; color: string; label: string }>) || [
    { id: 't_red', shape: 'triangle', color: '#ef6f6c', label: '红三角' },
    { id: 't_blue', shape: 'triangle', color: '#557fe0', label: '蓝三角' },
    { id: 'sq_yel', shape: 'square', color: '#ffd166', label: '黄方块' },
    { id: 'semi_grn', shape: 'semicircle', color: '#5dbd8a', label: '绿半圆' }
  ];
  const [tangramTool, setTangramTool] = useState(tangramShapes[0]);
  const [tangramRot, setTangramRot] = useState<number>(0);
  const [tangramBoard, setTangramBoard] = useState<Record<string, { shape: string; color: string; rot: number; label: string }>>({});

  // LAB09: balance-lab (free interactive weight balancing!)
  const balanceItems = (challenge.config.items as Array<{ id: string; label: string; emoji: string; weight: number }>) || [];
  const [leftPan, setLeftPan] = useState<string[]>([]);
  const [rightPan, setRightPan] = useState<string[]>([]);
  const [activePan, setActivePan] = useState<'left' | 'right'>('left');
  const leftWeight = leftPan.reduce((sum, id) => sum + (balanceItems.find((i) => i.id === id)?.weight || 0), 0);
  const rightWeight = rightPan.reduce((sum, id) => sum + (balanceItems.find((i) => i.id === id)?.weight || 0), 0);

  // LAB10: free-sudoku (4x4 open color/shape Sudoku workshop)
  const sudokuTokens = (challenge.config.tokens as string[]) || ['🔴', '🔵', '🟡', '🟢'];
  const [activeSudokuTok, setActiveSudokuTok] = useState<string>(sudokuTokens[0] || '🔴');
  const [sudokuGrid, setSudokuGrid] = useState<Record<string, string>>(() => {
    const preset = (challenge.config.presets as Array<{ r: number; c: number; token: string }>) || [];
    const m: Record<string, string> = {};
    preset.forEach((p) => (m[`${p.r}-${p.c}`] = p.token));
    return m;
  });
  const presetKeys = new Set(
    ((challenge.config.presets as Array<{ r: number; c: number; token: string }>) || []).map((p) => `${p.r}-${p.c}`)
  );

  // LAB11: shape-cut (interactive straight-line cut exploration)
  const cutOptions = (challenge.config.cuts as Array<{ id: string; label: string; line: [number, number, number, number]; resultText: string }>) || [];
  const [activeCutId, setActiveCutId] = useState<string>(cutOptions[0]?.id || '');

  // LAB12: week-planner (4 time slots of the day)
  const planSlots = (challenge.config.slots as Array<{ id: string; label: string; emoji: string }>) || [];
  const planActivities = (challenge.config.activities as Array<{ id: string; label: string; emoji: string }>) || [];
  const [planMap, setPlanMap] = useState<Record<string, string>>({});
  const [activePlanSlot, setActivePlanSlot] = useState<string>(planSlots[0]?.id || '');

  const recordMethod = (desc: string, uniqueKey?: string) => {
    const key = uniqueKey || desc;
    if (savedKeys.includes(key)) {
      soundEngine.playGentleNudge();
      setLabTip('这个方法刚才已经收藏过啦！再试试看能不能变出不一样的新方法！');
      return;
    }
    soundEngine.playSuccess();
    setLabTip('✨ 收藏成功！好有创意的方法！');
    setSavedKeys((prev) => [...prev, key]);
    setSavedMethods((prev) => [...prev, desc]);
  };

  const handleSaveReflection = () => {
    soundEngine.playCelebration();
    const note: ThinkingLabNote = {
      id: `note_${Date.now()}`,
      challengeId: challenge.id,
      challengeTitle: challenge.title,
      createdAt: new Date().toISOString(),
      methodsTried: Math.max(1, savedMethods.length),
      childSummary: savedMethods.join('；') || '完成了自由探索实验',
      expressionLevel,
      parentNote: parentNote.trim()
    };
    onSaveNote(note, !hasSavedOnce);
    setHasSavedOnce(true);
    setSavedBanner(true);
  };

  const handleUndoSingleMove = () => {
    if (!singleMoveRecord) return;
    soundEngine.playTap();
    setBlocks((prev) =>
      prev.map((k) => (k === singleMoveRecord.to ? singleMoveRecord.from : k))
    );
    setSingleMoveRecord(null);
    setPickedBlock(null);
    setLabTip('已撤销刚刚那一步，可以重新挑选一块积木移动！');
  };

  const handleResetMoveOne = () => {
    soundEngine.playTap();
    setBlocks([...initialBlockKeys]);
    setPickedBlock(null);
    setSingleMoveRecord(null);
    setLabTip(null);
  };

  const playLabVoice = (audio: string, text: string, playbackRate = 1) => {
    setAudioNotice(null);
    speechEngine.playEnglish(
      audio,
      text,
      () => {
        setAudioNotice('未找到本地英文语音 MP3（请运行 python3 scripts/generate_voice_en.py 生成），可先自由动手探索。');
      },
      playbackRate
    );
  };

  return (
    <section className="lab-workspace">
      <div className="lab-ws-head">
        <div>
          <span className="lab-pill">🧪 思考实验室 · 开放思维挑战</span>
          {labVoice && (
            <div className="en-voice-badge">🎧 English Voice · 英文语音陪伴</div>
          )}
          <h2>{challenge.title}</h2>
          <p className="muted-text"><RichText text={challenge.prompt} /></p>
          {speechEnabled && (
            labVoice ? (
              <div className="speak-row" style={{ margin: '8px 0 0', justifyContent: 'flex-start' }}>
                <button
                  className="btn-speak"
                  onClick={() => playLabVoice(labVoice.prompt.audio, labVoice.prompt.text)}
                >
                  🔊 听题目
                </button>
                <button
                  className="btn-speak btn-slow"
                  onClick={() => playLabVoice(labVoice.prompt.audio, labVoice.prompt.text, 0.85)}
                  aria-label="慢速重听题目"
                  title="用 0.85 倍速慢慢再听一遍题目"
                >
                  🐢 慢一点
                </button>
                <button
                  className="btn-speak"
                  onClick={() => playLabVoice(labVoice.guide.audio, labVoice.guide.text)}
                >
                  🔊 听引导
                </button>
              </div>
            ) : (
              <button
                className="btn-speak"
                onClick={() => speechEngine.speak(`${challenge.title}。${challenge.prompt}`)}
              >
                🔊 听题目
              </button>
            )
          )}
          <VoiceCaption />
          {audioNotice && <p className="speech-notice">{audioNotice}</p>}
        </div>
        <button className="btn-secondary" onClick={() => { speechEngine.stop(); onBack(); }}>
          ← 返回地图
        </button>
      </div>

      {/* Interactive Sandbox Area */}
      <div className="lab-sandbox">
        {challenge.labMode === 'split-items' && (
          <div>
            <p className="interact-tip">
              还剩 <strong>{splitTotal - splitUsed}</strong> 个 <EmojiGlyph emoji={String(challenge.config.itemEmoji || '🍎')} /> 待分配
            </p>
            <div className="buckets-grid cols-3">
              {splitBuckets.map((b) => (
                <div key={b.id} className="bucket-box">
                  <div className="bucket-top">
                    <span><EmojiGlyph emoji={b.emoji} /> {b.label}</span>
                    <span className="bucket-count">{splitCounts[b.id] || 0}</span>
                  </div>
                  <div className="bucket-items">
                    {Array.from({ length: splitCounts[b.id] || 0 }).map((_, idx) => (
                      <span key={idx} className="manip-item"><EmojiGlyph emoji={String(challenge.config.itemEmoji || '🍎')} /></span>
                    ))}
                  </div>
                  <div className="bucket-mini-btns">
                    <button
                      className="mini-btn"
                      disabled={(splitCounts[b.id] || 0) <= 0}
                      onClick={() => {
                        soundEngine.playTap();
                        setSplitCounts((p) => ({ ...p, [b.id]: Math.max(0, (p[b.id] || 0) - 1) }));
                      }}
                    >
                      －1
                    </button>
                    <button
                      className="mini-btn mini-btn-add"
                      disabled={splitUsed >= splitTotal}
                      onClick={() => {
                        soundEngine.playPop();
                        setSplitCounts((p) => ({ ...p, [b.id]: (p[b.id] || 0) + 1 }));
                      }}
                    >
                      ＋1
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="engine-footer-actions">
              <button
                className="btn-primary"
                disabled={splitUsed !== splitTotal}
                onClick={() => {
                  const desc = splitBuckets.map((b) => `${b.label}${splitCounts[b.id]}个`).join('、');
                  recordMethod(desc);
                }}
              >
                ⭐ 收藏这种分法（已分完 {splitUsed}/{splitTotal}）
              </button>
            </div>
          </div>
        )}

        {challenge.labMode === 'free-maze' && (
          <div className="grid-play-layout">
            <div className="maze-grid" style={{ gridTemplateColumns: `repeat(${mazeCols}, 62px)` }}>
              {Array.from({ length: mazeRows }).map((_, r) =>
                Array.from({ length: mazeCols }).map((__, c) => {
                  const obs = mazeObs.find((o) => o.r === r && o.c === c);
                  const cur = mazePath[mazePath.length - 1];
                  const isCur = cur.r === r && cur.c === c;
                  const isGoal = mazeGoal.r === r && mazeGoal.c === c;
                  const visited = mazePath.some((p) => p.r === r && p.c === c);
                  const isAdj = Math.abs(r - cur.r) + Math.abs(c - cur.c) === 1 && !obs;
                  return (
                    <button
                      key={`${r}-${c}`}
                      className={`maze-cell ${visited ? 'maze-visited' : ''} ${isAdj ? 'maze-next' : ''} ${obs ? 'maze-obstacle' : ''} ${isGoal ? 'maze-goal' : ''}`}
                      onClick={() => {
                        if (obs || !isAdj) return;
                        soundEngine.playPop();
                        const next = [...mazePath, { r, c }];
                        setMazePath(next);
                        if (isGoal) {
                          const sig = next.map((p) => `${p.r}-${p.c}`).join('>');
                          recordMethod(`不同路线（共 ${next.length - 1} 步）`, sig);
                        }
                      }}
                    >
                      {isCur ? '🐰' : obs ? <EmojiGlyph emoji={obs.emoji} /> : isGoal ? '💎' : visited ? '🐾' : ''}
                    </button>
                  );
                })
              )}
            </div>
            <div className="dpad-panel">
              <p>当前步数：<strong>{mazePath.length - 1}</strong> 步</p>
              <div className="dpad-tools">
                <button
                  className="btn-secondary"
                  disabled={mazePath.length <= 1}
                  onClick={() => {
                    soundEngine.playTap();
                    setMazePath((p) => (p.length > 1 ? p.slice(0, -1) : p));
                  }}
                >
                  ⌫ 撤回一步
                </button>
                <button
                  className="btn-secondary"
                  onClick={() => {
                    soundEngine.playTap();
                    setMazePath([mazeStart]);
                  }}
                >
                  ↺ 重新出发探索新路线
                </button>
              </div>
            </div>
          </div>
        )}

        {challenge.labMode === 'block-tower' && (
          <div className="tower-lab">
            <div className="tower-stage">
              <div className="tower-stack">
                {tower.map((b, i) => {
                  const prev = i > 0 ? tower[i - 1] : null;
                  const wobbly = prev && b.width > prev.width;
                  return (
                    <div
                      key={i}
                      className={`tower-block ${wobbly ? 'tower-wobbly' : ''}`}
                      style={{ width: `${b.width}px`, backgroundColor: b.color }}
                    >
                      {b.label} {wobbly ? '⚠️ 摇晃' : ''}
                    </div>
                  );
                })}
              </div>
              <div className="tower-ground">草地地面（已搭 {tower.length} 层）</div>
            </div>
            <div className="token-tray">
              {towerPalette.map((b) => (
                <button
                  key={b.id}
                  className="tray-token"
                  disabled={tower.length >= 8}
                  onClick={() => {
                    soundEngine.playPop();
                    setTower((t) => [...t, b]);
                  }}
                >
                  <span style={{ color: b.color }}>▬</span>
                  <small>{b.label}</small>
                </button>
              ))}
            </div>
            <div className="engine-footer-actions">
              <button className="btn-secondary" onClick={() => setTower((t) => t.slice(0, -1))}>⌫ 拿走顶层</button>
              <button className="btn-secondary" onClick={() => setTower([])}>↺ 重搭</button>
              <button
                className="btn-primary"
                disabled={tower.length < 3}
                onClick={() => recordMethod(`搭了 ${tower.length} 层：${tower.map((x) => x.label).join('→')}`)}
              >
                ⭐ 记录这座积木塔
              </button>
            </div>
          </div>
        )}

        {challenge.labMode === 'move-one-block' && (
          <div>
            <div className="grid-meta-bar">
              <span>规则：<strong>每次最多只能移动 1 块积木</strong></span>
              <span>本次已移动：<strong>{moveCount} / 1</strong> 步</span>
            </div>
            <p className="interact-tip">
              {singleMoveRecord
                ? '✅ 已经完成 1 次移动！可以收藏这个新图形，或者点“撤销这次移动 / 恢复原图”重新尝试另一种变法。'
                : pickedBlock
                ? '第二步：点一个白色空格子，把积木放下去！'
                : '第一步：点一块黄色积木拿起来！'}
            </p>
            <div className="maze-grid" style={{ gridTemplateColumns: `repeat(${Number(challenge.config.cols) || 5}, 58px)`, margin: '0 auto', width: 'fit-content' }}>
              {Array.from({ length: Number(challenge.config.rows) || 4 }).map((_, r) =>
                Array.from({ length: Number(challenge.config.cols) || 5 }).map((__, c) => {
                  const k = `${r}-${c}`;
                  const hasBlock = blocks.includes(k);
                  const isPicked = pickedBlock === k;
                  const isMovedDest = singleMoveRecord?.to === k;
                  return (
                    <button
                      key={k}
                      className={`maze-cell ${hasBlock ? 'lab-block-cell' : ''} ${isPicked ? 'cell-active' : ''} ${isMovedDest ? 'opt-correct' : ''}`}
                      onClick={() => {
                        if (singleMoveRecord !== null) {
                          soundEngine.playGentleNudge();
                          setLabTip('每次挑战只能移动 1 块积木哦！先收藏这个新图形，或点“撤销这次移动 / 恢复原图”再试新变法！');
                          return;
                        }
                        if (hasBlock) {
                          soundEngine.playTap();
                          setPickedBlock(isPicked ? null : k);
                          setLabTip(null);
                        } else if (pickedBlock) {
                          soundEngine.playPop();
                          setBlocks((prev) => prev.map((x) => (x === pickedBlock ? k : x)));
                          setSingleMoveRecord({ from: pickedBlock, to: k });
                          setPickedBlock(null);
                          setLabTip('好棒的 1 步变化！快给这个新图形起个名字，并点“收藏”吧！');
                        }
                      }}
                    >
                      {hasBlock ? '🟨' : ''}
                    </button>
                  );
                })
              )}
            </div>
            <div className="engine-footer-actions">
              <button className="btn-secondary" disabled={!singleMoveRecord} onClick={handleUndoSingleMove}>
                ↩ 撤销这次移动
              </button>
              <button className="btn-secondary" onClick={handleResetMoveOne}>
                ↺ 恢复原图再试一种
              </button>
              <button
                className="btn-primary"
                disabled={moveCount !== 1 || [...blocks].sort().join('|') === initKey}
                onClick={() => {
                  if (moveCount !== 1) return;
                  const sig = [...blocks].sort().join('|');
                  recordMethod(`单步变身 #${savedMethods.length + 1}（移 ${singleMoveRecord?.from}→${singleMoveRecord?.to}）`, sig);
                }}
              >
                ⭐ 收藏这个新图形！
              </button>
            </div>
          </div>
        )}

        {challenge.labMode === 'secret-pattern' && (
          <div>
            <div className="creator-strip">
              {secretSeq.length === 0 ? (
                <span className="empty-hint">点下方图案，自由编造秘密规律！</span>
              ) : (
                secretSeq.map((s, i) => <span key={i} className="creator-bead">{s}</span>)
              )}
            </div>
            <div className="token-tray">
              {labTokens.map((sym) => (
                <button
                  key={sym}
                  className="tray-token"
                  disabled={secretSeq.length >= 12}
                  onClick={() => {
                    soundEngine.playPop();
                    setSecretSeq((p) => [...p, sym]);
                    setOwlGuess(null);
                  }}
                >
                  <span>{sym}</span>
                </button>
              ))}
            </div>
            <div className="engine-footer-actions">
              <button className="btn-secondary" onClick={() => { setSecretSeq([]); setOwlGuess(null); }}>↺ 清空</button>
              <button
                className="btn-primary"
                disabled={secretSeq.length < 4}
                onClick={() => {
                  const res = guessChildPattern(secretSeq);
                  setOwlGuess(res);
                  recordMethod(`秘密规律：${secretSeq.join('')}`);
                }}
              >
                🦉 请小猫头鹰猜一猜
              </button>
            </div>
            {owlGuess && <div className="owl-guess-box"><strong>🦉 小猫头鹰：</strong>{owlGuess.message}</div>}
          </div>
        )}

        {challenge.labMode === 'market-budget' && (
          <div>
            <div className="grid-meta-bar">
              <span>预算：<strong>{budget} 元</strong></span>
              <span>已选：<strong>{cartTotal} 元</strong></span>
              <span>还剩：<strong>{budget - cartTotal} 元</strong></span>
            </div>
            <div className="shop-grid">
              {marketItems.map((it) => {
                const countInCart = cart.filter((x) => x === it.id).length;
                const canAfford = cartTotal + it.price <= budget;
                return (
                  <div key={it.id} className="shop-card">
                    <span className="shop-emoji"><EmojiGlyph emoji={it.emoji} /></span>
                    <strong>{it.name}</strong>
                    <span className="price-tag"><EmojiGlyph emoji="🪙" /> {it.price} 元</span>
                    <div className="bucket-mini-btns">
                      <button
                        className="mini-btn"
                        disabled={countInCart === 0}
                        onClick={() => {
                          soundEngine.playTap();
                          const idx = cart.indexOf(it.id);
                          if (idx >= 0) setCart((c) => [...c.slice(0, idx), ...c.slice(idx + 1)]);
                        }}
                      >
                        －
                      </button>
                      <span>{countInCart}</span>
                      <button
                        className="mini-btn mini-btn-add"
                        disabled={!canAfford}
                        onClick={() => {
                          soundEngine.playPop();
                          setCart((c) => [...c, it.id]);
                        }}
                      >
                        ＋
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="engine-footer-actions">
              <button className="btn-secondary" onClick={() => setCart([])}>↺ 清空篮子</button>
              <button
                className="btn-primary"
                disabled={cart.length === 0}
                onClick={() => {
                  const sortedSig = [...cart].sort().join(',');
                  const names = cart.map((id) => marketItems.find((i) => i.id === id)?.name).join('+');
                  recordMethod(`${names}（共${cartTotal}元，剩${budget - cartTotal}元）`, sortedSig);
                }}
              >
                ⭐ 收藏这个购物方案
              </button>
            </div>
          </div>
        )}

        {/* LAB07: Free Rotatable Tangram Art Board */}
        {challenge.labMode === 'free-tangram' && (
          <div>
            <p className="interact-tip">🧩 选一块彩色图形，点「↻ 旋转 90°」调方向，再点上方画板格子自由拼出小鱼、房子、火箭！（再点一次可擦除）</p>
            <div className="maze-grid" style={{ gridTemplateColumns: 'repeat(4, 64px)', margin: '0 auto 14px', width: 'fit-content' }}>
              {Array.from({ length: 4 }).map((_, r) =>
                Array.from({ length: 4 }).map((__, c) => {
                  const key = `${r}-${c}`;
                  const cell = tangramBoard[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      className="maze-cell"
                      onClick={() => {
                        soundEngine.playPop();
                        setTangramBoard((prev) => {
                          const next = { ...prev };
                          if (next[key]) delete next[key];
                          else next[key] = { shape: tangramTool.shape, color: tangramTool.color, rot: tangramRot, label: tangramTool.label };
                          return next;
                        });
                      }}
                    >
                      {cell && (
                        <svg viewBox="0 0 60 60" width="52" height="52">
                          <g transform={`rotate(${cell.rot} 30 30)`}>
                            {cell.shape === 'triangle' && <polygon points="30,6 54,54 6,54" fill={cell.color} />}
                            {cell.shape === 'square' && <rect x="8" y="8" width="44" height="44" rx="4" fill={cell.color} />}
                            {cell.shape === 'semicircle' && <path d="M 6 30 L 54 30 A 24 24 0 0 1 6 30 Z" fill={cell.color} />}
                          </g>
                        </svg>
                      )}
                    </button>
                  );
                })
              )}
            </div>
            <div className="rotate-toolbar">
              <button
                type="button"
                className="btn-rotate"
                onClick={() => {
                  soundEngine.playTap();
                  setTangramRot((r) => (r + 90) % 360);
                }}
              >
                ↻ 旋转 90°（当前 {tangramRot}°）
              </button>
            </div>
            <div className="piece-tray">
              {tangramShapes.map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  className={`piece-btn ${tangramTool.id === sh.id ? 'piece-selected' : ''}`}
                  onClick={() => {
                    soundEngine.playTap();
                    setTangramTool(sh);
                  }}
                >
                  <svg viewBox="0 0 60 60" width="44" height="44">
                    <g transform={`rotate(${tangramTool.id === sh.id ? tangramRot : 0} 30 30)`}>
                      {sh.shape === 'triangle' && <polygon points="30,6 54,54 6,54" fill={sh.color} />}
                      {sh.shape === 'square' && <rect x="8" y="8" width="44" height="44" rx="4" fill={sh.color} />}
                      {sh.shape === 'semicircle' && <path d="M 6 30 L 54 30 A 24 24 0 0 1 6 30 Z" fill={sh.color} />}
                    </g>
                  </svg>
                  <small>{sh.label}</small>
                </button>
              ))}
            </div>
            <div className="engine-footer-actions">
              <button className="btn-secondary" onClick={() => setTangramBoard({})}>↺ 清空画板</button>
              <button
                className="btn-primary"
                disabled={Object.keys(tangramBoard).length < 3}
                onClick={() => {
                  const sig = Object.entries(tangramBoard).sort().map(([k, v]) => `${k}:${v.shape}:${v.rot}`).join('|');
                  recordMethod(`七巧板作品 #${savedMethods.length + 1}（用了 ${Object.keys(tangramBoard).length} 块）`, sig);
                }}
              >
                ⭐ 收藏我的拼图作品！
              </button>
            </div>
          </div>
        )}

        {/* LAB09: Free Balance Scale Lab */}
        {challenge.labMode === 'balance-lab' && (
          <div>
            <div className="visual-card">
              <svg viewBox="0 0 360 175" className="svg-fit">
                <polygon points="180,95 148,158 212,158" fill="#a7b7d6" />
                <rect x="120" y="154" width="120" height="12" rx="6" fill="#7c91b8" />
                <g transform={`rotate(${leftWeight > rightWeight ? -11 : rightWeight > leftWeight ? 11 : 0} 180 95)`}>
                  <rect x="52" y="88" width="256" height="12" rx="6" fill="#557fe0" />
                  <path d="M38 82 Q78 94 118 82 L112 88 L44 88 Z" fill="#ffd166" />
                  <text x="78" y="74" textAnchor="middle" fontSize="20">
                    {leftPan.map((id) => balanceItems.find((x) => x.id === id)?.emoji).join('') || '空'}
                  </text>
                  <text x="78" y="118" textAnchor="middle" fontSize="12" fontWeight="700" fill="#2b3d59">
                    左盘（重 {leftWeight}）
                  </text>
                  <path d="M242 82 Q282 94 322 82 L316 88 L248 88 Z" fill="#ffd166" />
                  <text x="282" y="74" textAnchor="middle" fontSize="20">
                    {rightPan.map((id) => balanceItems.find((x) => x.id === id)?.emoji).join('') || '空'}
                  </text>
                  <text x="282" y="118" textAnchor="middle" fontSize="12" fontWeight="700" fill="#2b3d59">
                    右盘（重 {rightWeight}）
                  </text>
                </g>
                <circle cx="180" cy="95" r="9" fill="#ffd166" stroke="#557fe0" strokeWidth="3" />
              </svg>
            </div>
            <div className="engine-footer-actions" style={{ marginBottom: 12 }}>
              <button className={activePan === 'left' ? 'btn-primary' : 'btn-secondary'} onClick={() => setActivePan('left')}>
                ⚖️ 放入左盘（重 {leftWeight}）
              </button>
              <button className={activePan === 'right' ? 'btn-primary' : 'btn-secondary'} onClick={() => setActivePan('right')}>
                ⚖️ 放入右盘（重 {rightWeight}）
              </button>
            </div>
            <div className="token-tray">
              {balanceItems.map((it) => (
                <button
                  key={it.id}
                  className="tray-token"
                  disabled={(activePan === 'left' ? leftPan.length : rightPan.length) >= 6}
                  onClick={() => {
                    soundEngine.playPop();
                    if (activePan === 'left') setLeftPan((p) => [...p, it.id]);
                    else setRightPan((p) => [...p, it.id]);
                  }}
                >
                  <span><EmojiGlyph emoji={it.emoji} /></span>
                  <small>{it.label}(重{it.weight})</small>
                </button>
              ))}
            </div>
            <div className="engine-footer-actions">
              <button className="btn-secondary" onClick={() => { setLeftPan([]); setRightPan([]); }}>↺ 清空天平</button>
              <button
                className="btn-primary"
                disabled={leftWeight === 0 || leftWeight !== rightWeight}
                onClick={() => {
                  const lStr = leftPan.map((id) => balanceItems.find((x) => x.id === id)?.emoji).join('');
                  const rStr = rightPan.map((id) => balanceItems.find((x) => x.id === id)?.emoji).join('');
                  const sig = `${[...leftPan].sort().join('+')}=${[...rightPan].sort().join('+')}`;
                  recordMethod(`平衡配平：${lStr} = ${rStr}（各重 ${leftWeight}）`, sig);
                }}
              >
                {leftWeight > 0 && leftWeight === rightWeight ? '⚖️ 平衡啦！收藏这组配平' : '⚖️ 让两边一样重才能收藏'}
              </button>
            </div>
          </div>
        )}

        {/* LAB10: Free 4x4 Sudoku Workshop */}
        {challenge.labMode === 'free-sudoku' && (() => {
          const allFilled = Array.from({ length: 4 }).every((_, r) =>
            Array.from({ length: 4 }).every((__, c) => Boolean(sudokuGrid[`${r}-${c}`]))
          );
          const isValidSudoku = (() => {
            if (!allFilled) return false;
            for (let r = 0; r < 4; r++) {
              const row = new Set([0, 1, 2, 3].map((c) => sudokuGrid[`${r}-${c}`]));
              if (row.size !== 4) return false;
            }
            for (let c = 0; c < 4; c++) {
              const col = new Set([0, 1, 2, 3].map((r) => sudokuGrid[`${r}-${c}`]));
              if (col.size !== 4) return false;
            }
            return true;
          })();
          return (
            <div>
              <p className="interact-tip">选下面一种颜色图案，填入 4×4 棋盘：让每一横排、每一竖排都没有重复图案！</p>
              <div className="maze-grid" style={{ gridTemplateColumns: 'repeat(4, 62px)', margin: '0 auto 14px', width: 'fit-content' }}>
                {Array.from({ length: 4 }).map((_, r) =>
                  Array.from({ length: 4 }).map((__, c) => {
                    const k = `${r}-${c}`;
                    const isFixed = presetKeys.has(k);
                    return (
                      <button
                        key={k}
                        type="button"
                        disabled={isFixed}
                        className={`maze-cell ${isFixed ? 'cell-fixed' : ''} ${isValidSudoku ? 'opt-correct' : ''}`}
                        onClick={() => {
                          soundEngine.playPop();
                          setSudokuGrid((prev) => ({
                            ...prev,
                            [k]: prev[k] === activeSudokuTok ? '' : activeSudokuTok
                          }));
                        }}
                      >
                        {sudokuGrid[k] || '❓'}
                      </button>
                    );
                  })
                )}
              </div>
              <div className="token-tray">
                {sudokuTokens.map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    className={`tray-token ${activeSudokuTok === sym ? 'cell-active' : ''}`}
                    onClick={() => {
                      soundEngine.playTap();
                      setActiveSudokuTok(sym);
                    }}
                  >
                    <span>{sym}</span>
                  </button>
                ))}
              </div>
              <div className="engine-footer-actions">
                <button
                  className="btn-secondary"
                  onClick={() => {
                    const m: Record<string, string> = {};
                    ((challenge.config.presets as Array<{ r: number; c: number; token: string }>) || []).forEach(
                      (p) => (m[`${p.r}-${p.c}`] = p.token)
                    );
                    setSudokuGrid(m);
                  }}
                >
                  ↺ 清空重填
                </button>
                <button
                  className="btn-primary"
                  disabled={!isValidSudoku}
                  onClick={() => {
                    const sig = Array.from({ length: 4 }, (_, r) =>
                      Array.from({ length: 4 }, (__, c) => sudokuGrid[`${r}-${c}`]).join('')
                    ).join('/');
                    recordMethod(`4×4 彩色数独方案 #${savedMethods.length + 1}`, sig);
                  }}
                >
                  {isValidSudoku ? '🌟 完美无重复！收藏这组数独' : '每行每列都填满且不重复即可收藏'}
                </button>
              </div>
            </div>
          );
        })()}

        {/* LAB11: Interactive Shape Cut Lab */}
        {challenge.labMode === 'shape-cut' && (() => {
          const activeCut = cutOptions.find((c) => c.id === activeCutId) || cutOptions[0];
          return (
            <div>
              <div className="visual-card">
                <svg viewBox="0 0 260 200" className="svg-fit" style={{ maxWidth: 280 }}>
                  <rect x="55" y="25" width="150" height="150" rx="6" fill="#ffd97d" stroke="#d48817" strokeWidth="3" />
                  {activeCut && (
                    <line
                      x1={activeCut.line[0]}
                      y1={activeCut.line[1]}
                      x2={activeCut.line[2]}
                      y2={activeCut.line[3]}
                      stroke="#ef476f"
                      strokeWidth="4"
                      strokeDasharray="8 5"
                      strokeLinecap="round"
                    />
                  )}
                </svg>
              </div>
              {activeCut && <p className="interact-tip"><strong>✂️ 切开后变成了：</strong>{activeCut.resultText}</p>}
              <div className="token-tray">
                {cutOptions.map((c) => (
                  <button
                    key={c.id}
                    className={`tray-token ${activeCutId === c.id ? 'cell-active' : ''}`}
                    onClick={() => {
                      soundEngine.playPop();
                      setActiveCutId(c.id);
                    }}
                  >
                    <span>✂️</span>
                    <small>{c.label}</small>
                  </button>
                ))}
              </div>
              <div className="engine-footer-actions">
                <button
                  className="btn-primary"
                  disabled={!activeCut}
                  onClick={() => activeCut && recordMethod(`${activeCut.label} → ${activeCut.resultText}`, activeCut.id)}
                >
                  ⭐ 收藏这种切法发现
                </button>
              </div>
            </div>
          );
        })()}

        {/* LAB12: Weekend Schedule Planner */}
        {challenge.labMode === 'week-planner' && (
          <div>
            <p className="interact-tip">点选一个时间段，再点下面想安排的活动，设计小熊开心的一天计划表！</p>
            <div className="buckets-grid cols-2">
              {planSlots.map((slot) => {
                const actObj = planActivities.find((a) => a.id === planMap[slot.id]);
                const isAct = activePlanSlot === slot.id;
                return (
                  <div
                    key={slot.id}
                    className={`bucket-box ${isAct ? 'bucket-active' : ''}`}
                    onClick={() => {
                      soundEngine.playTap();
                      setActivePlanSlot(slot.id);
                    }}
                  >
                    <div className="bucket-top">
                      <span><EmojiGlyph emoji={slot.emoji} /> {slot.label}</span>
                    </div>
                    <div className="bucket-items" style={{ justifyContent: 'center', minHeight: 54 }}>
                      {actObj ? (
                        <span className="disc-chip"><EmojiGlyph emoji={actObj.emoji} /> {actObj.label}</span>
                      ) : (
                        <span className="empty-hint">点这里安排活动</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="token-tray" style={{ marginTop: 14 }}>
              {planActivities.map((act) => (
                <button
                  key={act.id}
                  className="tray-token"
                  onClick={() => {
                    if (!activePlanSlot) return;
                    soundEngine.playPop();
                    const next = { ...planMap, [activePlanSlot]: act.id };
                    setPlanMap(next);
                    const nxtEmpty = planSlots.find((s) => s.id !== activePlanSlot && !next[s.id]);
                    if (nxtEmpty) setActivePlanSlot(nxtEmpty.id);
                  }}
                >
                  <span><EmojiGlyph emoji={act.emoji} /></span>
                  <small>{act.label}</small>
                </button>
              ))}
            </div>
            <div className="engine-footer-actions">
              <button className="btn-secondary" onClick={() => setPlanMap({})}>↺ 重新安排</button>
              <button
                className="btn-primary"
                disabled={planSlots.some((s) => !planMap[s.id])}
                onClick={() => {
                  const desc = planSlots
                    .map((s) => `${s.label}:${planActivities.find((a) => a.id === planMap[s.id])?.label}`)
                    .join(' → ');
                  recordMethod(desc);
                }}
              >
                ⭐ 收藏这份探险计划表
              </button>
            </div>
          </div>
        )}

        {labTip && <div className="multi-answer-note">{labTip}</div>}
      </div>

      {/* Saved Methods + Guiding Questions + Parent Expression Observation */}
      {savedMethods.length > 0 && (
        <div className="discovered-bar">
          <strong>🌟 你探索出的好方法：</strong>
          <div className="discovered-chips">
            {savedMethods.map((m, idx) => (
              <span key={idx} className="disc-chip">{m}</span>
            ))}
          </div>
        </div>
      )}

      <div className="lab-reflection-card">
        <h3>💬 你能告诉爸爸妈妈，你是怎么想的吗？</h3>
        <ul>
          {challenge.guidingQuestions.map((q, idx) => (
            <li key={idx}>{q}</li>
          ))}
        </ul>

        <div className="expr-section">
          <span className="expr-title">👨‍👧 家长观察孩子表达情况（选填，不做测评打分）：</span>
          <div className="expr-chips">
            {LAB_EXPRESSION_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`expr-chip ${expressionLevel === opt.id ? 'expr-chip-active' : ''}`}
                onClick={() => {
                  soundEngine.playTap();
                  setExpressionLevel(opt.id);
                }}
              >
                <EmojiGlyph emoji={opt.emoji} /> {opt.label}
              </button>
            ))}
          </div>
        </div>

        <label className="parent-note-label">
          <span>家长可选记录：孩子是怎么解释自己想法的？（会保存到家长面板）</span>
          <textarea
            value={parentNote}
            onChange={(e) => setParentNote(e.target.value)}
            placeholder="例如：孩子先试了平均分，又想到大熊饭量大可以多给 1 个……"
            rows={2}
          />
        </label>
        <div className="engine-footer-actions">
          <button className="btn-primary" onClick={handleSaveReflection}>
            {hasSavedOnce ? '💾 更新观察笔记（本次星星已领取）' : '💾 保存这次思维探索（奖励 +2 ⭐）'}
          </button>
        </div>
        {savedBanner && <p className="import-notice">✨ 已保存到家长面板！感谢记录孩子的精彩想法！</p>}
      </div>
    </section>
  );
};
