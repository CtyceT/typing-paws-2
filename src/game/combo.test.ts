import { describe, expect, it } from 'vitest'
import { comboMultiplier, hitsWeakness, isCrit, WEAK_BONUS, weakCharMask, wordDamage } from './combo.ts'

describe('comboMultiplier', () => {
  it('每 10 Combo +0.5', () => {
    expect(comboMultiplier(0)).toBe(1)
    expect(comboMultiplier(9)).toBe(1)
    expect(comboMultiplier(10)).toBe(1.5)
    expect(comboMultiplier(19)).toBe(1.5)
    expect(comboMultiplier(20)).toBe(2)
    expect(comboMultiplier(30)).toBe(2.5)
    expect(comboMultiplier(39)).toBe(2.5)
  })

  it('上限 ×3', () => {
    expect(comboMultiplier(40)).toBe(3)
    expect(comboMultiplier(50)).toBe(3)
    expect(comboMultiplier(9999)).toBe(3)
  })

  it('負數當成 0', () => {
    expect(comboMultiplier(-5)).toBe(1)
  })
})

describe('wordDamage', () => {
  it('字長 × 3 × 倍率', () => {
    expect(wordDamage(3, 0)).toBe(9)
    expect(wordDamage(6, 10)).toBe(27)
    expect(wordDamage(6, 20)).toBe(36)
    expect(wordDamage(13, 40)).toBe(117)
  })

  it('結果四捨五入', () => {
    expect(wordDamage(3, 10)).toBe(14) // 13.5 → 14
    expect(wordDamage(5, 30)).toBe(38) // 37.5 → 38
  })
})

describe('isCrit', () => {
  it('倍率 ×2 以上才是爆擊', () => {
    expect(isCrit(19)).toBe(false)
    expect(isCrit(20)).toBe(true)
  })
})

describe('怪物弱點（ROADMAP 6.6，D92）', () => {
  it('加成是 ×1.5，和 Combo 倍率相乘後才四捨五入', () => {
    expect(WEAK_BONUS).toBe(1.5)
    expect(wordDamage(4, 0, true)).toBe(18)
    expect(wordDamage(3, 0, true)).toBe(14) // 13.5 → 14
    expect(wordDamage(10, 10, true)).toBe(68) // 67.5 → 68
    expect(wordDamage(10, 40, true)).toBe(135) // ×3 上限再 ×1.5
    expect(wordDamage(4, 0, false)).toBe(wordDamage(4, 0))
  })

  it('含任一個弱點字母就算，不分大小寫', () => {
    expect(hitsWeakness('kite', ['k'])).toBe(true)
    expect(hitsWeakness('Kite', ['k'])).toBe(true)
    expect(hitsWeakness('dog', ['b', 'g'])).toBe(true)
    expect(hitsWeakness('cat', ['b', 'g'])).toBe(false)
    expect(hitsWeakness('cat', [])).toBe(false)
    expect(hitsWeakness('', ['k'])).toBe(false)
  })

  it('weakCharMask 標出每個弱點字母的位置', () => {
    expect(weakCharMask('Kick', ['k'])).toEqual([true, false, false, true])
    expect(weakCharMask('dn d', ['d', 'n'])).toEqual([true, true, false, true])
    expect(weakCharMask('cat', [])).toEqual([false, false, false])
  })
})
