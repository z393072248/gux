import React, { useMemo, useRef, useState } from 'react';
import { CharacterMood, FAMILY_WORLDS } from '../../data/familyWorlds';
import { ModuleId } from '../../types/curriculum';
import { FamilyCharacter } from '../common/FamilyCharacter';
import { getLocalDateString } from '../../utils/storage';
import {
  FAMILY_SKIN_STATES,
  FamilySkinState,
  exportFamilySkinPack,
  importFamilySkinPack,
  parseFamilySkinPack,
  removeFamilySkinImage,
  resetAllFamilySkins,
  resetFamilySkin,
  resizeImageFile,
  saveFamilySkinImage,
  useFamilySkin
} from '../../utils/familyAssets';

const WORLD_ORDER: ModuleId[] = ['number', 'pattern', 'logic', 'space', 'life', 'shanhai'];

const PREVIEW_MOODS: Array<{ id: CharacterMood; label: string }> = [
  { id: 'idle', label: '待机' },
  { id: 'happy', label: '开心' },
  { id: 'surprised', label: '惊讶' },
  { id: 'think', label: '思考' },
  { id: 'celebrate', label: '庆祝' }
];

/**
 * V2.3.2 家长面板 · 家庭角色工作室
 * - 从相册/拍照导入家庭照片，浏览器内压缩后存 IndexedDB；
 * - 可预览五种状态，缺哪个状态就用 portrait 兜底，再缺就用原创 SVG；
 * - 一键恢复默认、导出/导入角色包（换设备迁移）；
 * - 素材仅保存在本机，不会进入公开 GitHub Pages 构建。
 */
export const FamilyCharacterStudio: React.FC = () => {
  const [worldId, setWorldId] = useState<ModuleId>('number');
  const [characterId, setCharacterId] = useState<string>('pig-dad');
  const [previewMood, setPreviewMood] = useState<CharacterMood>('idle');
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<FamilySkinState | null>(null);
  const packInputRef = useRef<HTMLInputElement | null>(null);

  const world = FAMILY_WORLDS[worldId];
  const character = useMemo(
    () => world.characters.find((c) => c.id === characterId) || world.characters[0],
    [world, characterId]
  );
  const skin = useFamilySkin(character.id);
  const hasAnySkin = Boolean(skin && Object.keys(skin.images).length > 0);

  const handlePickWorld = (id: ModuleId) => {
    setWorldId(id);
    const first = FAMILY_WORLDS[id].characters[0];
    setCharacterId(first.id);
    setNotice(null);
  };

  const handleFile = async (state: FamilySkinState, file: File | undefined) => {
    if (!file) return;
    setBusy(state);
    setNotice(null);
    try {
      const dataUrl = await resizeImageFile(file);
      await saveFamilySkinImage(character.id, worldId, state, dataUrl);
      setNotice(`已保存「${character.name}」的${FAMILY_SKIN_STATES.find((s) => s.id === state)?.label}图片（仅存在本机）。`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : '导入失败，请重试。');
    } finally {
      setBusy(null);
    }
  };

  const handleRemove = async (state: FamilySkinState) => {
    try {
      await removeFamilySkinImage(character.id, worldId, state);
      setNotice(`已移除「${character.name}」的${FAMILY_SKIN_STATES.find((s) => s.id === state)?.label}图片。`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : '移除失败，请重试。');
    }
  };

  const handleResetCharacter = async () => {
    try {
      await resetFamilySkin(character.id);
      setNotice(`已恢复「${character.name}」的原创角色。`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : '恢复默认角色失败，请重试。');
    }
  };

  const handleExport = async () => {
    const pack = await exportFamilySkinPack();
    if (pack.skins.length === 0) {
      setNotice('还没有家庭角色素材可导出。');
      return;
    }
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `数学探险岛-家庭角色包-${getLocalDateString()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    setNotice(`已导出 ${pack.skins.length} 个角色的家庭素材，可在新设备导入。`);
  };

  const handleImportPack = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const res = parseFamilySkinPack(text);
      if (!res.ok) {
        setNotice(res.error);
        return;
      }
      const count = await importFamilySkinPack(res.pack);
      setNotice(`已导入 ${count} 个角色的家庭素材（仅存在本机）。`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : '读取角色包失败，请重试。');
    }
  };

  return (
    <section className="family-studio" data-testid="family-studio">
      <div className="family-studio-head">
        <div>
          <h3>👨‍👩‍👧 家庭角色工作室（仅本机）</h3>
          <p className="muted-small">
            把孩子喜欢的家庭照片换成探险岛角色：从相册选图即可，自动缩放到 512px 以内。
            素材只保存在这台设备的浏览器 IndexedDB 里，<strong>不会上传，也不会进入公开的 GitHub Pages 构建</strong>；
            换设备时用下方「导出角色包 / 导入角色包」迁移。缺失某个状态会自动用头像兜底，头像也没有就用原创角色。
          </p>
        </div>
        <span className="family-studio-local-badge">🔒 本地存储 · 不上传</span>
      </div>

      <div className="family-studio-worlds">
        {WORLD_ORDER.map((id) => (
          <button
            key={id}
            type="button"
            className={`family-studio-world ${worldId === id ? 'is-active' : ''}`}
            onClick={() => handlePickWorld(id)}
            data-testid={`family-studio-world-${id}`}
          >
            {FAMILY_WORLDS[id].themeName}
          </button>
        ))}
      </div>

      <div className="family-studio-body">
        <div className="family-studio-characters">
          {world.characters.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`family-studio-char ${character.id === c.id ? 'is-active' : ''}`}
              onClick={() => {
                setCharacterId(c.id);
                setNotice(null);
              }}
              data-testid={`family-studio-char-${c.id}`}
            >
              <FamilyCharacter character={c} mood="idle" size={44} />
              <span>{c.name}</span>
            </button>
          ))}
        </div>

        <div className="family-studio-preview">
          <div className="family-studio-preview-stage">
            <FamilyCharacter character={character} mood={previewMood} size={150} animated />
          </div>
          <div className="family-studio-mood-row">
            {PREVIEW_MOODS.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`family-studio-mood ${previewMood === m.id ? 'is-active' : ''}`}
                onClick={() => setPreviewMood(m.id)}
                data-testid={`family-studio-preview-${m.id}`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="muted-small">
            当前角色：<strong>{character.name}</strong> · {character.role}
            {hasAnySkin ? ' · 已使用家庭素材' : ' · 正在使用原创 SVG 角色'}
          </p>
          <div className="family-studio-preview-actions">
            <button type="button" className="btn-secondary" onClick={handleResetCharacter} data-testid="family-studio-reset-character">
              ↺ 恢复这个角色的默认形象
            </button>
            <button
              type="button"
              className="btn-secondary"
              data-testid="family-studio-reset-all"
              onClick={async () => {
                try {
                  await resetAllFamilySkins();
                  setNotice('已恢复全部原创角色。');
                } catch (err) {
                  setNotice(err instanceof Error ? err.message : '恢复全部角色失败，请重试。');
                }
              }}
            >
              🧹 恢复全部默认角色
            </button>
          </div>
        </div>
      </div>

      <div className="family-studio-slots">
        {FAMILY_SKIN_STATES.map((s) => {
          const src = skin?.images[s.id];
          const fallback = !src && s.id !== 'portrait' ? skin?.images.portrait : null;
          return (
            <div className="family-studio-slot" key={s.id} data-testid={`family-studio-slot-${s.id}`}>
              <div className="family-studio-slot-head">
                <strong>{s.emoji} {s.label}</strong>
                {src ? <span className="slot-state slot-state-set">已设置</span> : <span className="slot-state">未设置</span>}
              </div>
              <div className="family-studio-slot-preview">
                {src ? (
                  <img src={src} alt={`${character.name}-${s.label}`} data-testid={`family-studio-img-${s.id}`} />
                ) : fallback ? (
                  <img src={fallback} alt={`${character.name}-头像兜底`} data-testid={`family-studio-fallback-${s.id}`} />
                ) : (
                  <span className="muted-small">将使用原创角色</span>
                )}
              </div>
              <div className="family-studio-slot-actions">
                <label className="btn-secondary family-studio-upload">
                  {busy === s.id ? '处理中…' : '选图片'}
                  <input
                    type="file"
                    accept="image/*"
                    data-testid={`family-studio-input-${s.id}`}
                    onChange={(e) => {
                      void handleFile(s.id, e.target.files?.[0]);
                      e.currentTarget.value = '';
                    }}
                  />
                </label>
                {src && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => void handleRemove(s.id)}
                    data-testid={`family-studio-remove-${s.id}`}
                  >
                    移除
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="family-studio-pack">
        <button type="button" className="btn-secondary" onClick={() => void handleExport()} data-testid="family-studio-export">
          ⬇️ 导出家庭角色包
        </button>
        <label className="btn-secondary family-studio-upload">
          ⬆️ 导入家庭角色包
          <input
            ref={packInputRef}
            type="file"
            accept="application/json,.json"
            data-testid="family-studio-import-pack"
            onChange={(e) => {
              void handleImportPack(e.target.files?.[0]);
              e.currentTarget.value = '';
            }}
          />
        </label>
        <span className="muted-small">角色包含图片数据，请只在自己家庭内部保存与迁移。</span>
      </div>

      {notice && (
        <p className="family-studio-notice" role="status" data-testid="family-studio-notice">
          {notice}
        </p>
      )}
    </section>
  );
};