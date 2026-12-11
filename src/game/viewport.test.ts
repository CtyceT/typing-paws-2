import { describe, expect, it } from 'vitest'
import { isKeyboardOpen, updateBaseline } from './viewport.ts'

describe('updateBaseline', () => {
  it('同一個寬度只記最高的高度', () => {
    let b = updateBaseline(null, 390, 740)
    b = updateBaseline(b, 390, 420)
    b = updateBaseline(b, 390, 760)
    expect(b).toEqual({ width: 390, maxHeight: 760 })
  })

  it('寬度改變（轉向）時重新記', () => {
    const b = updateBaseline({ width: 390, maxHeight: 760 }, 760, 340)
    expect(b).toEqual({ width: 760, maxHeight: 340 })
  })
})

describe('isKeyboardOpen', () => {
  const base = { width: 390, maxHeight: 740 }

  it('手機鍵盤佔掉下半個螢幕：打開', () => {
    expect(isKeyboardOpen(base, 420, true)).toBe(true)
  })

  it('網址列收起或展開（差 50～100 px）：不算', () => {
    expect(isKeyboardOpen(base, 680, true)).toBe(false)
    expect(isKeyboardOpen(base, 650, true)).toBe(false)
  })

  it('門檻是 120 px 和 20% 取大的', () => {
    expect(isKeyboardOpen(base, 740 - 148, true)).toBe(true) // 20% = 148
    expect(isKeyboardOpen(base, 740 - 147, true)).toBe(false)
    const short = { width: 390, maxHeight: 500 } // 20% = 100 < 120
    expect(isKeyboardOpen(short, 381, true)).toBe(false)
    expect(isKeyboardOpen(short, 380, true)).toBe(true)
  })

  it('不是觸控裝置、還沒有基準：一律不算', () => {
    expect(isKeyboardOpen(base, 300, false)).toBe(false)
    expect(isKeyboardOpen(null, 300, true)).toBe(false)
  })
})
