import { calcAccuracy, calcWpm } from './stats.ts'
import { comboMultiplier, CRIT_MULTIPLIER, WEAK_BONUS, weakCharMask } from './combo.ts'
import { PLAYER_MAX_HP } from './constants.ts'
import { DIFFICULTIES } from './difficulty.ts'
import { previewWords } from './queue.ts'
import { currentMonster, type BattleState } from './battle.ts'

/** 蓄力超過這個百分比，蓄力條變紅 */
export const CHARGE_DANGER_PCT = 75

/** done：已打完；cur：目前要打的；todo：還沒打到 */
export type CharStatus = 'done' | 'cur' | 'todo'

export interface CharView {
  char: string
  status: CharStatus
  /** 這個字元剛打錯（只會出現在 cur） */
  error: boolean
  /** 是空白字元（畫面上用「·」提示） */
  space: boolean
  /** 是這隻怪物的弱點字母（畫面上標示，D92） */
  weak: boolean
}

/** 倍率標籤的顏色：normal ×1.0；hot 大於 ×1.0；fire 達到爆擊倍率 */
export type MultiplierTone = 'normal' | 'hot' | 'fire'

/** 戰鬥畫面要顯示的所有文字與比例，全部由 BattleState 算出來 */
export interface BattleHud {
  stageLabel: string
  timeText: string
  wpm: number
  accuracyText: string
  score: number
  playerHpText: string
  playerHpRatio: number
  monsterHpText: string
  monsterHpRatio: number
  chargeRatio: number
  chargeText: string
  chargeDanger: boolean
  combo: number
  multiplierText: string
  multiplierTone: MultiplierTone
  /** 目前這個字的每個字元 */
  chars: readonly CharView[]
  /** 預覽的後兩個字 */
  preview: readonly string[]
  /** 題目面板上的弱點提示，例如「弱點 K：含有這個字母的字傷害 ×1.5」；怪物沒有弱點時是 null */
  weakHint: string | null
}

/** 弱點提示文字（D92） */
export function weakHintText(weakKeys: readonly string[]): string | null {
  if (weakKeys.length === 0) return null
  const keys = weakKeys.map((k) => k.toUpperCase()).join('、')
  const which = weakKeys.length > 1 ? '任一個字母' : '這個字母'
  return `弱點 ${keys}：含有${which}的字傷害 ×${WEAK_BONUS}`
}

/** 目前這個字每個字元的狀態 */
export function wordChars(word: string, index: number, errorFlash: boolean, weakKeys: readonly string[] = []): CharView[] {
  const weak = weakCharMask(word, weakKeys)
  return [...word].map((char, i) => ({
    char,
    status: i < index ? 'done' : i === index ? 'cur' : 'todo',
    error: i === index && errorFlash,
    space: char === ' ',
    weak: weak[i],
  }))
}

export function battleHud(state: BattleState): BattleHud {
  const chargeRatio = Math.max(0, Math.min(1, state.charge))
  const chargePct = chargeRatio * 100
  const multiplier = comboMultiplier(state.combo)
  return {
    stageLabel: `第 ${state.stage + 1} / ${state.monsters.length} 關 ・ ${DIFFICULTIES[state.difficulty].label}`,
    timeText: `${(state.activeMs / 1000).toFixed(1)}s`,
    wpm: calcWpm(state.correct, state.activeMs),
    accuracyText: `${calcAccuracy(state.correct, state.typed)}%`,
    score: state.score,
    playerHpText: `${Math.max(0, Math.ceil(state.playerHp))}/${PLAYER_MAX_HP}`,
    playerHpRatio: state.playerHp / PLAYER_MAX_HP,
    monsterHpText: `${Math.max(0, state.monsterHp)}/${state.monsterMaxHp}`,
    monsterHpRatio: state.monsterHp / state.monsterMaxHp,
    chargeRatio,
    chargeText: `${Math.floor(chargePct)}%`,
    chargeDanger: chargePct > CHARGE_DANGER_PCT,
    combo: state.combo,
    multiplierText: `×${multiplier.toFixed(1)}`,
    multiplierTone: multiplier >= CRIT_MULTIPLIER ? 'fire' : multiplier > 1 ? 'hot' : 'normal',
    chars: wordChars(state.queue.current, state.index, state.errorFlash, currentMonster(state).weakKeys),
    preview: previewWords(state.queue),
    weakHint: weakHintText(currentMonster(state).weakKeys),
  }
}
