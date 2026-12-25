import { useCallback, useEffect, useRef, useState } from 'react';
import { englishAudioManager } from '../../utils/englishIsland/englishAudio';

export function useEnglishAudio() {
  const [currentId, setCurrentId] = useState<string | null>(englishAudioManager.getCurrentId());
  const [failedId, setFailedId] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const unsubscribe = englishAudioManager.subscribe(() => {
      if (mountedRef.current) setCurrentId(englishAudioManager.getCurrentId());
    });
    return () => {
      mountedRef.current = false;
      unsubscribe();
    };
  }, []);

  const play = useCallback(async (audioId: string, options?: { rate?: number; silentError?: boolean }): Promise<boolean> => {
    setFailedId(null);
    const ok = await englishAudioManager.play(audioId, {
      rate: options?.rate,
      onError: () => {
        if (mountedRef.current && !options?.silentError) setFailedId(audioId);
      }
    });
    if (mountedRef.current && !ok && !options?.silentError) setFailedId(audioId);
    return ok;
  }, []);

  return {
    play,
    stop: () => englishAudioManager.stop(),
    currentId,
    playingId: currentId,
    failedId,
    isPlaying: (audioId?: string) => Boolean(currentId) && (!audioId || currentId === audioId)
  };
}