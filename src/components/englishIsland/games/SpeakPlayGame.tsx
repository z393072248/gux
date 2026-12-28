import React, { useEffect, useRef, useState } from 'react';
import { SpeakPlayGame } from '../../../types/englishIsland';
import { phraseIdForAudio } from '../../../data/englishIsland';
import { EnglishGameFrame } from '../EnglishGameFrame';
import { EnglishAudioButton } from '../EnglishAudioButton';
import { EnglishCharacter } from '../EnglishCharacter';
import { useEnglishAudio } from '../useEnglishAudio';
import { useEnglishPhraseAudio } from '../useEnglishPhraseAudio';
import { useEnglishLearning } from '../EnglishLearningContext';
import { soundEngine } from '../../../utils/sound';

interface SpeakPlayGameProps {
  game: SpeakPlayGame;
  onComplete: () => void;
}

type RecordState = 'idle' | 'recording' | 'recorded' | 'denied' | 'unsupported';

export const SpeakPlayGameView: React.FC<SpeakPlayGameProps> = ({ game, onComplete }) => {
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [recordState, setRecordState] = useState<RecordState>('idle');
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const completedRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordedUrlRef = useRef<string | null>(null);
  const { play } = useEnglishAudio();
  const { playPhrase } = useEnglishPhraseAudio();
  const { recordPhrase } = useEnglishLearning();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void playPhrase(
        game.promptAudioId,
        game.promptPhraseId || phraseIdForAudio(game.promptAudioId, game.id),
        'heard',
        { silentError: true }
      );
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [game.promptAudioId, game.promptPhraseId, game.id, playPhrase]);

  useEffect(() => () => {
    try {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop();
    } catch {
      // 退出页面时录音器可能已失效，忽略
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    if (recordedUrlRef.current) URL.revokeObjectURL(recordedUrlRef.current);
  }, []);

  const choose = (choiceId: string, audioId: string) => {
    if (finished) return;
    const choice = game.choices.find((item) => item.id === choiceId);
    setSelectedChoiceId(choiceId);
    if (choice) {
      recordPhrase(
        phraseIdForAudio(choice.audioId, `${game.id}_${choice.id}`),
        'used',
        choice.label,
        choice.audioId
      );
    }
    soundEngine.playTap();
    void play(audioId);
  };

  const finish = () => {
    if (finished) return;
    setFinished(true);
    soundEngine.playCelebration();
    void play(game.successAudioId);
    if (!completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  };

  const startRecording = async () => {
    if (recordState === 'recording') {
      recorderRef.current?.stop();
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setRecordState('unsupported');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (recordedUrlRef.current) URL.revokeObjectURL(recordedUrlRef.current);
        const url = URL.createObjectURL(blob);
        recordedUrlRef.current = url;
        setRecordedUrl(url);
        setRecordState('recorded');
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      };
      recorder.start();
      setRecordState('recording');
    } catch {
      setRecordState('denied');
    }
  };

  const selected = game.choices.find((choice) => choice.id === selectedChoiceId);

  return (
    <EnglishGameFrame game={game} gameNumber={5} totalGames={6} hint="Listen, choose a reply, or try saying it. Speaking is always optional.">
      <div className="en-speak-panel">
        <div className="en-speak-hero">
          <EnglishCharacter id="mia" mood={selected ? 'happy' : 'idle'} size={142} speaking={recordState === 'recording'} />
          <div className="en-speech-bubble en-speech-bubble-large">{game.promptText}</div>
        </div>

        <div className="en-speak-copy">
          <EnglishAudioButton audioId={game.promptAudioId} label="Hear the question" testId={`english-prompt-${game.id}`} />
          <p className="en-small-note">You can answer with a name card. You do not have to use a microphone.</p>

          <div className="en-name-choices">
            {game.choices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                className={`en-name-card ${selectedChoiceId === choice.id ? 'is-selected' : ''}`}
                onClick={() => choose(choice.id, choice.audioId)}
                data-testid={`speak-choice-${choice.id}`}
              >
                <span className="en-name-emoji" aria-hidden="true">{choice.emoji}</span>
                <span>{choice.label}</span>
              </button>
            ))}
          </div>

          <div className="en-speak-actions">
            <button
              type="button"
              className="en-primary-btn"
              disabled={!selected || finished}
              onClick={finish}
              data-testid="speak-finish"
            >
              I said it! ✓
            </button>
            <button
              type="button"
              className={`en-secondary-btn ${recordState === 'recording' ? 'is-recording' : ''}`}
              onClick={() => void startRecording()}
              data-testid="speak-mic"
            >
              {recordState === 'recording' ? '⏹ Stop' : '🎤 Try saying it (optional)'}
            </button>
          </div>

          {recordState === 'unsupported' && (
            <p className="en-small-note">This browser does not support recording. You can still finish with a name card.</p>
          )}
          {recordState === 'denied' && (
            <p className="en-small-note">No microphone? That's okay. You can still finish with a name card.</p>
          )}
          {recordedUrl && (
            <div className="en-recording-playback">
              <span>Your voice:</span>
              <audio controls src={recordedUrl} preload="metadata" />
            </div>
          )}
          {finished && <p className="en-success-text">You did it! Let's keep playing.</p>}
        </div>
      </div>
    </EnglishGameFrame>
  );
};