import type { ReactNode } from 'react'
import type { Difficulty } from '../game/index.ts'
import styles from './Tag.module.css'

/** 小標籤，顏色跟著難度走（簡單綠、普通黃、困難粉）；mode 是戰績表的模式標籤（淡紫） */
export function Tag({ tone, children }: { tone: Difficulty | 'mode'; children: ReactNode }) {
  return <span className={`${styles.tag} ${styles[tone]}`}>{children}</span>
}
