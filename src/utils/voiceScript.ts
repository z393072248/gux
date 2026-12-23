import enVoice from '../data/voice/enVoice.json';

/**
 * V2.3 台词读取：72 节原有正式课 + 12 项思考实验室 + 公共短句（972 条既有英文 MP3 保持不变）。
 * V2.3 新增的 48 节「20 以内成长世界」课程不新增逐题 MP3，中文读题并复用 shared 既有英文鼓励短句。
 * 台词与音频路径统一维护在 src/data/voice/enVoice.json；
 * 音频由 scripts/generate_voice_en.py 批量生成到 public/audio/en/。
 */

export interface VoiceLine {
  text: string;
  audio: string;
}

export interface TaskVoice {
  prompt: VoiceLine;
  hint: VoiceLine;
  success: VoiceLine;
}

export interface LessonVoice {
  story: VoiceLine;
  reflect: VoiceLine;
  tasks: Record<string, TaskVoice>;
}

export interface LabVoice {
  prompt: VoiceLine;
  guide: VoiceLine;
}

interface VoiceData {
  voice: { name: string; shortName: string; engine: string; params: Record<string, string> };
  shared: Record<string, VoiceLine>;
  lessons: Record<string, LessonVoice>;
  labs: Record<string, LabVoice>;
}

const VOICE_DATA = enVoice as unknown as VoiceData;

export function getLessonEnglishVoice(lessonId: string): LessonVoice | null {
  return VOICE_DATA.lessons[lessonId] ?? null;
}

export function getLabEnglishVoice(labId: string): LabVoice | null {
  return VOICE_DATA.labs?.[labId] ?? null;
}

export function getSharedVoice(key: string): VoiceLine | null {
  return VOICE_DATA.shared[key] ?? null;
}

export function getAllEnglishAudioUrls(): string[] {
  const urls = new Set<string>();
  Object.values(VOICE_DATA.shared).forEach((line) => urls.add(line.audio));
  Object.values(VOICE_DATA.lessons).forEach((lv) => {
    urls.add(lv.story.audio);
    urls.add(lv.reflect.audio);
    Object.values(lv.tasks).forEach((tv) => {
      urls.add(tv.prompt.audio);
      urls.add(tv.hint.audio);
      urls.add(tv.success.audio);
    });
  });
  Object.values(VOICE_DATA.labs ?? {}).forEach((lb) => {
    urls.add(lb.prompt.audio);
    urls.add(lb.guide.audio);
  });
  return Array.from(urls);
}

export const ENGLISH_VOICE_LESSON_IDS = Object.keys(VOICE_DATA.lessons);
export const ENGLISH_VOICE_LAB_IDS = Object.keys(VOICE_DATA.labs ?? {});
export const ENGLISH_VOICE_META = VOICE_DATA.voice;
