// 手機鍵盤偵測（test-plan 問題 #1）：鍵盤打開時，看得到的高度（visualViewport.height）會變矮。
// 記下「同一個寬度下看過最高的高度」當基準（主選單時鍵盤一定是收起來的），變矮超過門檻就當作鍵盤打開。
// 寬度改變（轉向）時重新記基準。只在觸控裝置上判斷，電腦把視窗拉矮不算。

/** 至少變矮這麼多 px 才算鍵盤打開（網址列收起、展開只差 50～100 px） */
export const KEYBOARD_MIN_PX = 120
/** 或是至少變矮這個比例 */
export const KEYBOARD_MIN_RATIO = 0.2

export interface ViewportBaseline {
  width: number
  /** 這個寬度下看過最高的可見高度 */
  maxHeight: number
}

/** 讀到新的可見尺寸後更新基準 */
export function updateBaseline(prev: ViewportBaseline | null, width: number, height: number): ViewportBaseline {
  if (!prev || Math.abs(prev.width - width) > 1) return { width, maxHeight: height }
  return { width, maxHeight: Math.max(prev.maxHeight, height) }
}

/** 鍵盤是不是打開了 */
export function isKeyboardOpen(baseline: ViewportBaseline | null, height: number, touch: boolean): boolean {
  if (!touch || !baseline || baseline.maxHeight <= 0) return false
  const shrink = baseline.maxHeight - height
  return shrink >= Math.max(KEYBOARD_MIN_PX, baseline.maxHeight * KEYBOARD_MIN_RATIO)
}
