import { EnglishCharacterId, EnglishCharacterMeta } from '../../types/englishIsland';

/**
 * 英语岛原创陪伴角色。
 *
 * 与数学岛六世界角色分开管理：不改 FAMILY_WORLDS、不改数学岛角色库，
 * 因此英语岛新增角色不会影响数学岛的完成度、装饰或家庭素材绑定。
 */
export const ENGLISH_CHARACTERS: Record<EnglishCharacterId, EnglishCharacterMeta> = {
  ollie: {
    id: 'ollie',
    name: 'Ollie',
    role: '小探险家',
    color: '#f2a35d',
    secondary: '#3d7f74',
    accent: '#ffe0a8'
  },
  mia: {
    id: 'mia',
    name: 'Mia',
    role: '爱交朋友的小伙伴',
    color: '#f4b6c8',
    secondary: '#7d67c7',
    accent: '#fff1b8'
  },
  pip: {
    id: 'pip',
    name: 'Pip',
    role: '小动物伙伴',
    color: '#77c9e8',
    secondary: '#3d8fb0',
    accent: '#fff3c4'
  },
  robo: {
    id: 'robo',
    name: 'Robo',
    role: '重播小机器人',
    color: '#a8b9e8',
    secondary: '#56658f',
    accent: '#d9fbff'
  }
};

export const ENGLISH_CHARACTER_LIST = Object.values(ENGLISH_CHARACTERS);