// 修正 rembg 去背的問題（D93），讀 docs/monster-cutout-before/ 的原始去背結果，寫到 assets/monsters/。
// 之後再跑 node scripts/convert-monsters.mjs 轉成 WebP。原始檔不會被改，所以可以重跑。
//
// 用法：node scripts/fix-monster-cutouts.mjs
//
// 兩種處理：
// - fillHoles：白色的身體被當成背景去掉（看得到後面的天空和草地）。從圖的邊界灌水找出「真的背景」，
//   被外框圍起來的透明或半透明部分補成不透明；原本的顏色和白色混合（rembg 把全透明像素的顏色清成 0，只能補白色）。
//   外框有小缺口時水會灌進身體，所以先把不透明的部分膨脹 gap 像素當作牆，找完背景再縮回來。
// - removeThinBelow：腳下的白色橢圓殘影。只在 y >= minY 的區域做「斷開」（先侵蝕再膨脹，細線會消失、腳這種粗的部分留著），
//   再刪掉整個落在這個區域裡的碎片。
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url))

/** 每隻要做的處理 */
const FIXES = {
  'monster-01': { fillHoles: { gap: 3 } },
  'monster-03': { fillHoles: { gap: 3 } },
  'monster-06': { fillHoles: { gap: 3 } },
  'monster-08': { removeThinBelow: { minY: 395, radius: 6 } },
  'monster-11': { fillHoles: { gap: 3 } },
}

/** 不透明的門檻（alpha 0～255） */
const SOLID = 128

function dilate(mask, W, H, r) {
  if (r <= 0) return mask.slice()
  const out = new Uint8Array(W * H)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!mask[y * W + x]) continue
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy > r * r) continue
          const X = x + dx, Y = y + dy
          if (X >= 0 && Y >= 0 && X < W && Y < H) out[Y * W + X] = 1
        }
      }
    }
  }
  return out
}

const invert = (mask) => mask.map((v) => (v ? 0 : 1))
const erode = (mask, W, H, r) => invert(dilate(invert(mask), W, H, r))

/** 從圖的邊界灌水，回傳碰得到邊界、而且不是牆的像素 */
function floodFromBorder(wall, W, H) {
  const seen = new Uint8Array(W * H)
  const stack = []
  const push = (p) => {
    if (!seen[p] && !wall[p]) {
      seen[p] = 1
      stack.push(p)
    }
  }
  for (let x = 0; x < W; x++) {
    push(x)
    push((H - 1) * W + x)
  }
  for (let y = 0; y < H; y++) {
    push(y * W)
    push(y * W + W - 1)
  }
  while (stack.length) {
    const p = stack.pop()
    const x = p % W, y = (p / W) | 0
    if (x > 0) push(p - 1)
    if (x < W - 1) push(p + 1)
    if (y > 0) push(p - W)
    if (y < H - 1) push(p + W)
  }
  return seen
}

function fillHoles(data, W, H, { gap }) {
  const N = W * H
  const solid = new Uint8Array(N)
  for (let p = 0; p < N; p++) solid[p] = data[p * 4 + 3] >= SOLID ? 1 : 0
  const background = dilate(floodFromBorder(dilate(solid, W, H, gap), W, H), W, H, gap)
  let changed = 0
  for (let p = 0; p < N; p++) {
    const i = p * 4
    if (background[p] || data[i + 3] >= 250) continue
    const a = data[i + 3] / 255
    for (let c = 0; c < 3; c++) data[i + c] = Math.round(data[i + c] * a + 255 * (1 - a))
    data[i + 3] = 255
    changed++
  }
  return changed
}

function removeThinBelow(data, W, H, { minY, radius }) {
  const N = W * H
  const solid = new Uint8Array(N)
  for (let p = 0; p < N; p++) solid[p] = data[p * 4 + 3] > 0 ? 1 : 0
  const opened = dilate(erode(solid, W, H, radius), W, H, radius)
  const keep = solid.slice()
  for (let p = minY * W; p < N; p++) if (!opened[p]) keep[p] = 0
  // 刪掉整個落在 minY 以下的碎片（8 連通）
  const label = new Int32Array(N)
  let next = 0
  for (let s = 0; s < N; s++) {
    if (!keep[s] || label[s]) continue
    next++
    const stack = [s], pixels = []
    label[s] = next
    let top = H
    while (stack.length) {
      const p = stack.pop()
      pixels.push(p)
      const x = p % W, y = (p / W) | 0
      top = Math.min(top, y)
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx, Y = y + dy
          if (X < 0 || Y < 0 || X >= W || Y >= H) continue
          const q = Y * W + X
          if (keep[q] && !label[q]) {
            label[q] = next
            stack.push(q)
          }
        }
      }
    }
    if (top >= minY) for (const p of pixels) keep[p] = 0
  }
  let changed = 0
  for (let p = 0; p < N; p++) {
    if (solid[p] && !keep[p]) {
      data[p * 4 + 3] = 0
      changed++
    }
  }
  return changed
}

for (const [id, fix] of Object.entries(FIXES)) {
  const src = root(`docs/monster-cutout-before/${id}.png`)
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const W = info.width, H = info.height
  const notes = []
  if (fix.fillHoles) notes.push(`補洞 ${fillHoles(data, W, H, fix.fillHoles)} px`)
  if (fix.removeThinBelow) notes.push(`去掉殘影 ${removeThinBelow(data, W, H, fix.removeThinBelow)} px`)
  await sharp(data, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toFile(root(`assets/monsters/${id}.png`))
  console.log(`${id}: ${notes.join('、')}`)
}
console.log('完成。接著執行 node scripts/convert-monsters.mjs')
