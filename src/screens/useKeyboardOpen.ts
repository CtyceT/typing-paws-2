// 手機鍵盤打開時切換成精簡排版（test-plan 問題 #1）。判斷規則在 src/game/viewport.ts。
// 模組一載入就開始記可見高度：App 一開始就匯入這個檔案，那時在主選單、鍵盤是收起來的，基準才會準。
import { useSyncExternalStore } from 'react'
import { isKeyboardOpen, updateBaseline, type ViewportBaseline } from '../game/index.ts'

let baseline: ViewportBaseline | null = null
let open = false
const listeners = new Set<() => void>()

const isTouch = () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches

function measure() {
  if (typeof window === 'undefined') return
  const vv = window.visualViewport
  const width = vv?.width ?? window.innerWidth
  const height = vv?.height ?? window.innerHeight
  // 基準只記最高的高度，所以鍵盤打開時變矮的高度不會蓋掉它
  baseline = updateBaseline(baseline, width, height)
  const next = isKeyboardOpen(baseline, height, isTouch())
  if (next !== open) {
    open = next
    listeners.forEach((l) => l())
  }
}

if (typeof window !== 'undefined') {
  measure()
  const target = window.visualViewport ?? window
  target.addEventListener('resize', measure)
  window.addEventListener('orientationchange', measure)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** 手機鍵盤是不是打開的（電腦上永遠是 false） */
export function useKeyboardOpen(): boolean {
  return useSyncExternalStore(subscribe, () => open, () => false)
}
