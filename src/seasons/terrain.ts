import { clamp, type Blend } from './calendar'

export const W = 1812,
  H = 941,
  shore = 513
export type Pen = CanvasRenderingContext2D
export function surface(w: number, h: number, read = false) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d', { willReadFrequently: read })!
}

// The three paintings share one silhouette. The two negative spaces between
// the legs and the space under the worktop remain part of the river.
let silhouette: Path2D | undefined
export function figure() {
  return (silhouette ??= new Path2D(`
M 1236 139 Q 1236 111 1269 98 Q 1312 63 1352 82 Q 1399 92 1392 146
L 1378 204 Q 1384 227 1398 236 Q 1411 240 1424 248 Q 1477 260 1480 330
L1485 375 C1517 346 1582 325 1576 353 C1509 481 1544 585 1480 613
C1445 624 1398 627 1404 675 C1407 732 1534 743 1546 782 Q1550 793 1527 794
L1359 800 Q1285 800 1283 792 Q1276 663 1244 620 L1199 750 L1193 748
L1190 759 Q1204 766 1204 814 Q1128 826 1052 818 L1050 808
Q955 813 949 803 Q946 788 957 784 L989 773 L1039 733 L1045 734 L1052 719 L1026 706
L1085 507 Q1094 466 1126 465 C973 465 833 480 858 606 C861 656 945 750 860 801
Q825 805 596 805 Q569 801 591 771 C623 716 822 765 794 653
C771 585 683 457 817 431 L977 430 L921 310 Q920 305 926 305 L982 298
L1035 421 L1062 422 Q1060 403 1084 392 L1116 383 L1164 396 L1178 396
Q1184 383 1204 390 L1207 398 L1237 394 L1259 368 L1270 348
Q1284 285 1330 268 L1318 238 Q1284 250 1279 221 L1276 211 L1269 206 L1273 184
L1261 171 L1259 161 Q1237 157 1236 139 Z
M1041 427 L1063 427 L1062 424 L1040 425 Z
M1293 406 L1313 406 L1309 391 Z
M1136 465 Q1172 467 1209 475 Q1225 467 1321 483 L1324 474 L1337 471 L1331 459
L1257 443 Q1257 464 1136 465 Z
M1152 559 L1168 562 L1128 724 L1146 733 L1140 744 L1133 744 L1105 769
L1098 748 L1095 747 L1098 736 L1149 582 Z`))
}

export function landscapeClip() {
  const outer = new Path2D()
  outer.rect(0, 0, W, H)
  outer.addPath(figure())
  return outer
}

export function paintBase(p: Pen, img: HTMLImageElement) {
  p.drawImage(img, 0, 0, 1672, H)
  // Extend the distant shore behind the new tree, keeping every original pixel
  // of the laptop, chair and figure at its original aspect ratio.
  p.save()
  p.translate(W, 0)
  p.scale(-1, 1)
  p.drawImage(img, 1580, 0, 92, H, 0, 0, W - 1672, H)
  p.restore()
}
function sunlight(p: Pen, s: number, a: number) {
  p.save()
  const x = 865,
    y = 189
  const glow = p.createRadialGradient(x, y, 5, x, y, 225)
  glow.addColorStop(0, '#fffff9')
  glow.addColorStop(0.15, '#fff8d5ec')
  glow.addColorStop(0.5, '#ffdc8855')
  glow.addColorStop(1, '#ffe9bd00')
  p.globalAlpha = clamp(s + a * 0.76)
  p.fillStyle = glow
  p.fillRect(x - 230, y - 230, 460, 460)
  p.fillStyle = '#fffff3'
  p.beginPath()
  p.arc(x, y, 17, 0, Math.PI * 2)
  p.fill()
  p.restore()
}

function colors(p: Pen, blend: Blend, night: number) {
  const { summer: s, spring: b } = blend
  const a = blend.autumn + blend.crimson
  const wash = (strength: number, hues: string[]) => {
    if (strength <= 0) return
    const gradient = p.createLinearGradient(0, 0, 0, H)
    const heights = [0.13, 0.24, 0.52, 0.549, 0.81, 1]
    gradient.addColorStop(0, hues[0].slice(0, 7) + '00')
    hues.forEach((color, i) => gradient.addColorStop(heights[i], color))
    p.globalAlpha = clamp(strength * weight)
    p.fillStyle = gradient
    p.fillRect(0, 0, W, H)
  }
  let weight = night
  if (night) {
    wash(b, ['#89385a20', '#ad67952a', '#e98c8936', '#c382a938', '#a373b214', '#4d4d8b10'])
    wash(s, ['#00465614', '#06496e26', '#1586842c', '#27989529', '#0c837e22', '#22919813'])
    wash(a, ['#31244724', '#78494135', '#ee813147', '#f69c4238', '#c6632428', '#cc622116'])
  }
  weight = 1 - night
  if (weight) {
    wash(b, ['#f6cdda5a', '#ffedf52e', '#ffa09626', '#a4daca40', '#f9aaa821', '#ffcbcc34'])
    wash(s, ['#87cbf693', '#aae2fc28', '#9bb96435', '#5ea6ab60', '#6fbfba48', '#b2d9cd36'])
    wash(a, ['#f5c48092', '#ffbb6048', '#ee7b1b66', '#ec95314a', '#ffbd6240', '#e9893326'])
    p.globalAlpha = 1
    sunlight(p, s * weight, a * weight)
  }
  p.globalAlpha = 1
}

// A feathered snow line retreats uphill. Ice breaks up from the far bank
// towards the foreground. Using one mask allows smooth mid-transition reversal.
function melt(p: Pen, amount: number, y: number, height: number, ice: boolean) {
  if (amount >= 1) return
  if (amount <= 0) {
    p.clearRect(0, y, W, height)
    return
  }
  const edge = y + (ice ? 1 - amount : amount) * (height + 220) - 110
  if (!ice) {
    const sky = p.createLinearGradient(0, 115, 0, 385)
    sky.addColorStop(0, 'rgba(0,0,0,' + (1 - amount) + ')')
    sky.addColorStop(1, '#0000')
    p.fillStyle = sky
    p.fillRect(0, 0, W, 385)
  }
  const top = ice ? '#000' : '#0000'
  const bottom = ice ? '#0000' : '#000'
  for (let x = 0; x < W; x += 5) {
    const dy = Math.sin(x * 0.012) * 14 + Math.sin(x * 0.037 + 1.7) * 7 + Math.sin(x * 0.28) * 2
    const g = p.createLinearGradient(0, edge + dy - 85, 0, edge + dy + 85)
    g.addColorStop(0, top)
    g.addColorStop(1, bottom)
    p.fillStyle = g
    p.fillRect(x, y, 5, height)
  }
}
export function createTerrain(p: Pen, frames: HTMLImageElement[]) {
  const clip = landscapeClip()
  const plates = frames.slice(2)
  const winter = surface(W, H)
  function draw(blend: Blend, dark: number) {
    p.clearRect(0, 0, W, H)
    p.save()
    const day = frames[0],
      night = frames[1]
    if (dark < 1) paintBase(p, day)
    if (dark > 0) {
      p.globalAlpha = dark
      paintBase(p, night)
      p.globalAlpha = 1
    }
    p.clip(clip, 'evenodd')
    colors(p, blend, dark)
    if (blend.snow > 0 || blend.ice > 0) {
      const plate = (i: number) => plates[i]
      winter.globalCompositeOperation = 'source-over'
      if (dark < 1) winter.drawImage(plate(0), 0, 0)
      if (dark > 0) {
        winter.globalAlpha = dark
        winter.drawImage(plate(1), 0, 0)
        winter.globalAlpha = 1
      }
      winter.globalCompositeOperation = 'destination-out'
      melt(winter, blend.snow, 0, shore, false)
      melt(winter, blend.ice, shore, H - shore, true)
      p.drawImage(winter.canvas, 0, 0)
    }
    p.restore()
  }
  return draw
}
