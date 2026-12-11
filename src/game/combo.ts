import { DAMAGE_PER_CHAR } from './constants.ts'

/** 每累積幾下 Combo 提升一次倍率 */
export const COMBO_STEP = 10
/** 每次提升的倍率 */
export const COMBO_BONUS = 0.5
/** 倍率上限 */
export const MAX_MULTIPLIER = 3
/** 倍率達到這個值算爆擊（畫面顯示 CRIT!） */
export const CRIT_MULTIPLIER = 2

/** Combo 傷害倍率：每 10 Combo +0.5，上限 ×3 */
export function comboMultiplier(combo: number): number {
  return Math.min(MAX_MULTIPLIER, 1 + Math.floor(Math.max(0, combo) / COMBO_STEP) * COMBO_BONUS)
}

/** 題目含怪物弱點字母時的傷害加成（ROADMAP 6.6，D92） */
export const WEAK_BONUS = 1.5

/** 這個字有沒有打中怪物的弱點：含任何一個弱點字母（不分大小寫）就算，出現幾次都只加成一次 */
export function hitsWeakness(word: string, weakKeys: readonly string[]): boolean {
  const lower = word.toLowerCase()
  return weakKeys.some((k) => k.length > 0 && lower.includes(k.toLowerCase()))
}

/** 打完一個字造成的傷害：字長 × 3 × Combo 倍率（打中弱點再 × 1.5），四捨五入 */
export function wordDamage(wordLength: number, combo: number, weak = false): number {
  return Math.round(wordLength * DAMAGE_PER_CHAR * comboMultiplier(combo) * (weak ? WEAK_BONUS : 1))
}

/** 字串裡每個字元是不是弱點字母（給題目面板標示用） */
export function weakCharMask(word: string, weakKeys: readonly string[]): boolean[] {
  const keys = new Set(weakKeys.map((k) => k.toLowerCase()))
  return [...word].map((c) => keys.has(c.toLowerCase()))
}

export function isCrit(combo: number): boolean {
  return comboMultiplier(combo) >= CRIT_MULTIPLIER
}
