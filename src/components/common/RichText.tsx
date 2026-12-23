import React from 'react';
import { renderEmojiText } from './EmojiGlyph';

interface RichTextProps {
  text: string;
}

/**
 * Safely renders inline **emphasis** markers from curriculum JSON as highlighted <strong> spans
 * without dangerouslySetInnerHTML.
 */
export const RichText: React.FC<RichTextProps> = ({ text }) => {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={idx} className="rich-highlight">
              {renderEmojiText(part.slice(2, -2))}
            </strong>
          );
        }
        return <React.Fragment key={idx}>{renderEmojiText(part)}</React.Fragment>;
      })}
    </>
  );
};
