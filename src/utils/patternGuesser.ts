export interface PatternGuessResult {
  found: boolean;
  patternType: 'repeating' | 'growing' | 'symmetric' | 'creative';
  period?: number;
  unit?: string[];
  nextPredictions: string[];
  message: string;
}

export function guessChildPattern(sequence: string[]): PatternGuessResult {
  if (sequence.length < 4) {
    return {
      found: false,
      patternType: 'creative',
      nextPredictions: [],
      message: '再多放几个积木（至少 4 个），小猫头鹰就能更清楚地观察你的规律啦！'
    };
  }

  const maxPeriod = Math.floor(sequence.length / 2);
  for (let p = 1; p <= maxPeriod; p++) {
    let matches = true;
    for (let i = p; i < sequence.length; i++) {
      if (sequence[i] !== sequence[i % p]) {
        matches = false;
        break;
      }
    }
    if (matches) {
      const unit = sequence.slice(0, p);
      const next1 = unit[sequence.length % p];
      const next2 = unit[(sequence.length + 1) % p];
      const unitDesc = p === 1
        ? `全部都是 ${unit[0]}`
        : `每 ${p} 个一组重复出现：${unit.join(' ')}`;
      return {
        found: true,
        patternType: 'repeating',
        period: p,
        unit,
        nextPredictions: [next1, next2],
        message: `小猫头鹰猜到了！你的规律是不是：${unitDesc}？我猜接下来的两个是：${next1} 和 ${next2}！（小猫头鹰只会猜几种常见规律，快告诉爸爸妈妈你心里的真正规则吧！）`
      };
    }
  }

  const isSymmetric = sequence.every((val, idx) => val === sequence[sequence.length - 1 - idx]);
  if (isSymmetric && sequence.length >= 4) {
    return {
      found: true,
      patternType: 'symmetric',
      nextPredictions: [sequence[0], sequence[1]],
      message: `哇！这看起来像一个左右照镜子的对称密码！从左往右看和从右往左看一模一样！快讲讲你是不是这样设计的？`
    };
  }

  const unique = Array.from(new Set(sequence));
  if (unique.length === 2) {
    const [a, b] = unique;
    const runs: Array<{ sym: string; count: number }> = [];
    for (const s of sequence) {
      if (runs.length && runs[runs.length - 1].sym === s) {
        runs[runs.length - 1].count += 1;
      } else {
        runs.push({ sym: s, count: 1 });
      }
    }
    const bRuns = runs.filter((r) => r.sym === b).map((r) => r.count);
    const aRuns = runs.filter((r) => r.sym === a).map((r) => r.count);
    if (
      bRuns.length >= 2 &&
      bRuns.every((c, i) => i === 0 || c === bRuns[i - 1] + 1) &&
      aRuns.every((c) => c === aRuns[0])
    ) {
      const nextCount = bRuns[bRuns.length - 1] + 1;
      return {
        found: true,
        patternType: 'growing',
        nextPredictions: [a, b],
        message: `好厉害的递增密码！${a} 的数量不变，${b} 每次都在多 1 个，下一次可能会有 ${nextCount} 个 ${b} 哦！`
      };
    }
  }

  return {
    found: false,
    patternType: 'creative',
    nextPredictions: [sequence[0], sequence[1]],
    message: `哈哈，你把小猫头鹰难住啦！小猫头鹰只会猜重复、对称和简单递增这几种规律，快给爸爸妈妈讲讲你的秘密规则吧！`
  };
}
