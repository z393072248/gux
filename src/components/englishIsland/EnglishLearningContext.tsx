import React, { createContext, useContext } from 'react';
import { EnglishPhraseBehavior } from '../../types/englishIsland';

export interface EnglishLearningContextValue {
  levelId: string;
  gameId: string;
  captionMode: boolean;
  /** 只由真实播放完成、真实选择或真实使用触发；渲染/预取不得调用。 */
  recordPhrase: (
    phraseId: string,
    behavior: EnglishPhraseBehavior,
    text?: string,
    audioId?: string
  ) => void;
}

const EMPTY_CONTEXT: EnglishLearningContextValue = {
  levelId: '',
  gameId: '',
  captionMode: false,
  recordPhrase: () => undefined
};

export const EnglishLearningContext = createContext<EnglishLearningContextValue>(EMPTY_CONTEXT);

export function useEnglishLearning(): EnglishLearningContextValue {
  return useContext(EnglishLearningContext);
}

export const EnglishLearningProvider = EnglishLearningContext.Provider;