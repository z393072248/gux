import React, { useEffect, useRef, useState } from 'react';
import { EnglishCharacterId, EnglishOption, MiniRolePlayGame } from '../../../types/englishIsland';
import { phraseIdForAudio } from '../../../data/englishIsland';
import { EnglishGameFrame } from '../EnglishGameFrame';
import { EnglishOptionCard } from '../EnglishOptionCard';
import { EnglishAudioButton } from '../EnglishAudioButton';
import { EnglishCharacter } from '../EnglishCharacter';
import { useEnglishAudio } from '../useEnglishAudio';
import { useEnglishPhraseAudio } from '../useEnglishPhraseAudio';
import { useEnglishLearning } from '../EnglishLearningContext';
import { soundEngine } from '../../../utils/sound';

interface MiniRolePlayGameProps {
  game: MiniRolePlayGame;
  onComplete: () => void;
}

interface TranscriptLine {
  id: string;
  speaker: EnglishCharacterId;
  text: string;
}

const DEFAULT_SPEAKER_NAMES: Record<EnglishCharacterId, string> = {
  ollie: 'Ollie',
  mia: 'Mia',
  pip: 'Pip',
  robo: 'Robo'
};

export const MiniRolePlayGameView: React.FC<MiniRolePlayGameProps> = ({ game, onComplete }) => {
  const [turnIndex, setTurnIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [locked, setLocked] = useState(false);
  const [finished, setFinished] = useState(false);
  const [mood, setMood] = useState<'idle' | 'happy' | 'surprised' | 'think'>('idle');
  const [gentleNote, setGentleNote] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const completedRef = useRef(false);
  const { play } = useEnglishAudio();
  const { playPhrase } = useEnglishPhraseAudio();
  const { recordPhrase } = useEnglishLearning();
  const turn = game.turns[turnIndex];
  const speakerName = (id: EnglishCharacterId) => game.cast?.[id]?.name ?? DEFAULT_SPEAKER_NAMES[id];
  const castTag = (id: EnglishCharacterId) => {
    const role = game.cast?.[id];
    if (!role) return '';
    return [role.badge, role.name].filter(Boolean).join(' ');
  };
  const npcSpeaker: EnglishCharacterId = turn?.speakerId === 'mia' ? 'mia' : (turn?.speakerId ?? 'ollie');

  useEffect(() => {
    setSelectedId(null);
    setWrongIds([]);
    setLocked(false);
    setMood('idle');
    setGentleNote(null);
    if (!turn) return undefined;
    const timer = window.setTimeout(() => {
      void playPhrase(turn.audioId, phraseIdForAudio(turn.audioId, turn.id), 'heard', { silentError: true });
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [turn?.id, turn?.audioId, playPhrase]);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  if (!turn) return null;

  const choose = (option: EnglishOption) => {
    if (locked || finished) return;
    setSelectedId(option.id);
    if (option.isCorrect) {
      setLocked(true);
      setMood('happy');
      setGentleNote(null);
      recordPhrase(
        option.phraseId || phraseIdForAudio(option.audioId, `${turn.id}_${option.id}`),
        'used',
        option.label,
        option.audioId
      );
      setTranscript((lines) => [
        ...lines,
        { id: `${turn.id}-npc`, speaker: npcSpeaker, text: turn.text },
        { id: `${turn.id}-child`, speaker: 'mia', text: option.label ?? '…' }
      ]);
      soundEngine.playSuccess();
      void play(option.audioId ?? game.successAudioId);
      timerRef.current = window.setTimeout(() => {
        if (turnIndex >= game.turns.length - 1) {
          setFinished(true);
          void play(game.successAudioId);
          if (!completedRef.current) {
            completedRef.current = true;
            onComplete();
          }
        } else {
          setTurnIndex((index) => index + 1);
        }
      }, 1000);
      return;
    }
    setMood('surprised');
    setWrongIds((ids) => (ids.includes(option.id) ? ids : [...ids, option.id]));
    setGentleNote(option.gentleFeedback || "It's okay. Think about the safest kind thing to say.");
    soundEngine.playGentleNudge();
    void play(game.retryAudioId);
    setSelectedId(null);
  };

  return (
    <EnglishGameFrame
      game={game}
      gameNumber={6}
      totalGames={6}
      hint={game.safetyNote ? 'Help Mia stay safe. Listen to the helper, then choose what to say.' : 'Help the friends act out a little story. Choose what to say next.'}
    >
      <div className="en-role-panel">
        <div className="en-role-stage">
          <div className="en-role-actor">
            <EnglishCharacter id="ollie" mood={turn.speakerId === 'ollie' ? mood : 'idle'} size={120} speaking={turn.speakerId === 'ollie' && !locked} />
            {castTag('ollie') && (
              <span className="en-role-cast-tag" data-testid="english-role-cast-ollie">{castTag('ollie')}</span>
            )}
          </div>
          <div className="en-speech-bubble en-speech-bubble-large">{turn.text}</div>
          <div className="en-role-actor">
            <EnglishCharacter id="mia" mood={turn.speakerId === 'mia' ? mood : 'happy'} size={120} speaking={turn.speakerId === 'mia' && !locked} />
            {castTag('mia') && (
              <span className="en-role-cast-tag" data-testid="english-role-cast-mia">{castTag('mia')}</span>
            )}
          </div>
        </div>

        <div className="en-role-transcript" aria-live="polite">
          {transcript.slice(-4).map((line) => (
            <div key={line.id} className={`en-transcript-line is-${line.speaker}`}>
              <strong>{speakerName(line.speaker)}:</strong> {line.text}
            </div>
          ))}
        </div>

        <div className="en-role-audio-row">
          <EnglishAudioButton audioId={turn.audioId} label="Hear again" testId={`english-prompt-${game.id}`} />
          <span className="en-small-note">Turn {turnIndex + 1} of {game.turns.length}</span>
        </div>

        {(game.safetyNote || (game.safetyPhrases && game.safetyPhrases.length > 0)) && (
          <div className="en-safety-panel" data-testid="english-safety-panel">
            {game.safetyNote && <p className="en-safety-note">🛟 {game.safetyNote}</p>}
            {game.safetyPhrases && game.safetyPhrases.length > 0 && (
              <div className="en-safety-phrases">
                <span className="en-small-note">Safety words:</span>
                {game.safetyPhrases.map((phrase) => (
                  <span key={phrase.audioId} className="en-safety-phrase">
                    <EnglishAudioButton audioId={phrase.audioId} phraseId={phrase.phraseId} label={phrase.text} compact />
                  </span>
                ))}
              </div>
            )}
            <p className="en-small-note">
              家长提示：游戏只练习表达。现实生活中请和孩子约定走散后的固定集合点，并明确向穿制服的警察、商场或车站工作人员求助；不要跟陌生人离开。
            </p>
          </div>
        )}

        <div className="en-options-grid en-options-grid-reply" data-testid="english-role-options">
          {turn.options.map((option) => (
            <EnglishOptionCard
              key={option.id}
              option={option}
              selected={selectedId === option.id}
              correct={selectedId === option.id && Boolean(option.isCorrect)}
              wrong={wrongIds.includes(option.id)}
              disabled={locked || finished}
              onSelect={choose}
              onPreview={(item) => {
                if (item.audioId) void play(item.audioId);
              }}
              testId={`role-option-${turn.id}-${option.id}`}
            />
          ))}
        </div>

        {gentleNote && (
          <p className="en-gentle-note" role="status" data-testid="english-role-gentle-note">
            {gentleNote}
          </p>
        )}

        {finished && (
          <p className="en-success-text" data-testid="english-role-complete">
            {game.safetyNote ? 'Great job! You asked for help and stayed safe. 🌟' : 'What a lovely hello! 🌻'}
          </p>
        )}
      </div>
    </EnglishGameFrame>
  );
};