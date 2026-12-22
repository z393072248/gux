import React, { useMemo, useState } from 'react';

interface ParentGateProps {
  onPass: () => void;
  onCancel: () => void;
}

export const ParentGate: React.FC<ParentGateProps> = ({ onPass, onCancel }) => {
  const challenge = useMemo(() => {
    const pairs = [
      { a: 6, b: 7 },
      { a: 7, b: 8 },
      { a: 8, b: 9 },
      { a: 6, b: 9 }
    ];
    return pairs[Math.floor(Math.random() * pairs.length)];
  }, []);

  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(input.trim()) === challenge.a * challenge.b) {
      onPass();
    } else {
      setError('答案不对哦，请家长再算一次。');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal-sheet gate-sheet" onClick={(e) => e.stopPropagation()}>
        <h2>👨‍👧 家长入口验证</h2>
        <p className="muted-text">为了避免小朋友误触修改设置或记录，请家长回答下面的小问题：</p>
        <form onSubmit={handleSubmit} className="gate-form">
          <div className="gate-question">
            {challenge.a} × {challenge.b} = ?
          </div>
          <input
            type="number"
            inputMode="numeric"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setError('');
            }}
            placeholder="请输入数字"
            className="gate-input"
            autoFocus
          />
          {error && <p className="gate-error">{error}</p>}
          <div className="gate-actions">
            <button type="button" className="btn-secondary" onClick={onCancel}>取消</button>
            <button type="submit" className="btn-primary">进入家长面板</button>
          </div>
        </form>
      </div>
    </div>
  );
};
