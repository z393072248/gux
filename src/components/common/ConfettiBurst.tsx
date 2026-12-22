import React from 'react';

export const ConfettiBurst: React.FC<{ active: boolean }> = ({ active }) => {
  if (!active) return null;
  const pieces = ['⭐', '✨', '🌟', '🎈', '🎉', '💫', '🌈', '🍀'];
  return (
    <div className="confetti-layer" aria-hidden="true">
      {pieces.map((p, idx) => (
        <span
          key={idx}
          className="confetti-item"
          style={{
            left: `${10 + idx * 11}%`,
            animationDelay: `${(idx % 4) * 0.12}s`
          }}
        >
          {p}
        </span>
      ))}
    </div>
  );
};
