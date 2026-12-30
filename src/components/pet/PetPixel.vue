<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { PetPomoMode } from '../../composables/usePagePet'

const props = defineProps<{
  sleeping: boolean
  happy: boolean
  hungry: boolean
  blinking: boolean
  licking: boolean
  dragging: boolean
  pomoMode: PetPomoMode
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const tick = ref(0)
let timer: number | undefined

const SIZE = 32

const C = {
  outline: '#2b2d38',
  furHi: '#9aa8ba',
  fur: '#7d8ca0',
  furMid: '#68778c',
  furSh: '#546175',
  stripe: '#4b5668',
  cream: '#faf7f2',
  creamSh: '#e6dfd5',
  ear: '#edb5c0',
  earSh: '#d48d9c',
  blush: '#ff9db2',
  nose: '#e57e92',
  tongue: '#ff7d97',
  eye: '#242933',
  eyeIris: '#d9a441',
  white: '#ffffff',
  collar: '#3f7a67',
  collarHi: '#5a9c86',
  bell: '#f4c553',
  bellSh: '#c9972c',
  glass: '#4a90e2',
  glassFill: 'rgba(120, 180, 255, 0.25)',
  mug: '#fff6e8',
  mugSh: '#e2d1bc',
  tea: '#8c5e3c',
  steam: '#c9d3df',
  heart: '#ff6f91',
  heartHi: '#ffb3c6',
  spark: '#ffd166',
  shadow: 'rgba(30, 36, 48, 0.22)',
} as const

function createPainter(ctx: CanvasRenderingContext2D) {
  ctx.clearRect(0, 0, SIZE, SIZE)
  const px = (x: number, y: number, color: string) => {
    const ix = Math.round(x)
    const iy = Math.round(y)
    if (ix < 0 || ix >= SIZE || iy < 0 || iy >= SIZE) return
    ctx.fillStyle = color
    ctx.fillRect(ix, iy, 1, 1)
  }
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  const row = (y: number, x0: number, x1: number, color: string) => {
    if (x1 < x0) return
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x0), Math.round(y), Math.round(x1 - x0 + 1), 1)
  }
  const oval = (cx: number, cy: number, rx: number, ry: number, fill: string, stroke?: string) => {
    const minY = Math.floor(cy - ry - 1)
    const maxY = Math.ceil(cy + ry + 1)
    const minX = Math.floor(cx - rx - 1)
    const maxX = Math.ceil(cx + rx + 1)
    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const dx = (x - cx) / rx
        const dy = (y - cy) / ry
        const d = dx * dx + dy * dy
        if (d <= 1.0) {
          px(x, y, fill)
        } else if (stroke && d <= 1.0 + 1.1 / Math.max(rx, ry)) {
          // Only stroke orthogonal neighbors of interior
          const n =
            ((x - 1 - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 ||
            ((x + 1 - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 ||
            ((x - cx) / rx) ** 2 + ((y - 1 - cy) / ry) ** 2 <= 1 ||
            ((x - cx) / rx) ** 2 + ((y + 1 - cy) / ry) ** 2 <= 1
          if (n) px(x, y, stroke)
        }
      }
    }
  }
  return { px, rect, row, oval }
}

function drawHeart(px: (x: number, y: number, c: string) => void, x: number, y: number) {
  px(x, y + 1, C.heart)
  px(x + 1, y, C.heartHi)
  px(x + 2, y + 1, C.heart)
  px(x + 3, y, C.heart)
  px(x + 4, y + 1, C.heart)
  px(x, y + 2, C.heart)
  px(x + 1, y + 2, C.heart)
  px(x + 2, y + 2, C.heart)
  px(x + 3, y + 2, C.heart)
  px(x + 4, y + 2, C.heart)
  px(x + 1, y + 3, C.heart)
  px(x + 2, y + 3, C.heart)
  px(x + 3, y + 3, C.heart)
  px(x + 2, y + 4, C.heart)
}

function drawTail(
  px: (x: number, y: number, c: string) => void,
  phase: number,
  baseX: number,
  baseY: number,
) {
  // 4-phase smooth pixel curl tail
  const sway = [0, 1, 0, -1][phase % 4]
  const pts: [number, number][] = [
    [baseX, baseY],
    [baseX + 1, baseY],
    [baseX + 2, baseY - 1],
    [baseX + 3, baseY - 2],
    [baseX + 4, baseY - 3],
    [baseX + 4 + sway, baseY - 4],
    [baseX + 4 + sway, baseY - 5],
    [baseX + 3 + sway, baseY - 6],
    [baseX + 2 + sway, baseY - 6],
  ]
  // Outline first
  for (const [x, y] of pts) {
    px(x - 1, y, C.outline)
    px(x + 1, y, C.outline)
    px(x, y - 1, C.outline)
    px(x, y + 1, C.outline)
  }
  // Fill body of tail
  for (let i = 0; i < pts.length; i += 1) {
    const [x, y] = pts[i]
    const color = i >= pts.length - 2 ? C.cream : i % 2 === 0 ? C.fur : C.furMid
    px(x, y, color)
    if (i < pts.length - 1) px(x, y + 1 === pts[i + 1][1] ? y : y - 0, color)
  }
  // Subtle highlight on upper tail
  px(pts[4][0], pts[4][1], C.furHi)
  px(pts[pts.length - 1][0], pts[pts.length - 1][1], C.cream)
}

function drawEar(
  px: (x: number, y: number, c: string) => void,
  side: 'left' | 'right',
  ox: number,
  oy: number,
  twitch = 0,
) {
  const dir = side === 'left' ? 1 : -1
  // Outer triangle (pixel crisp)
  const tipX = ox + (side === 'left' ? -1 : 1) + twitch
  const tipY = oy - 5
  const shape: [number, number][] = []
  for (let r = 0; r <= 5; r += 1) {
    const y = tipY + r
    const span = Math.min(5, Math.floor(r * 0.95) + 1)
    const startX = side === 'left' ? tipX - Math.floor(r * 0.25) : tipX - span + 1 + Math.floor(r * 0.25)
    for (let i = 0; i < span; i += 1) {
      shape.push([startX + i, y])
    }
  }
  // Outline
  for (const [x, y] of shape) {
    px(x - 1, y, C.outline)
    px(x + 1, y, C.outline)
    px(x, y - 1, C.outline)
  }
  // Fill fur
  for (const [x, y] of shape) {
    const isOuter = y <= tipY + 1
    px(x, y, isOuter ? C.furHi : C.fur)
  }
  // Inner pink ear
  const inX = side === 'left' ? tipX + 1 : tipX - 1
  px(inX, tipY + 2, C.ear)
  px(inX, tipY + 3, C.ear)
  px(inX + dir, tipY + 3, C.earSh)
  px(inX, tipY + 4, C.earSh)
  px(inX + dir, tipY + 4, C.ear)
}

function drawSleeping(ctx: CanvasRenderingContext2D, phase: number) {
  const { px, row, oval } = createPainter(ctx)
  const breathe = phase % 4 === 1 || phase % 4 === 2 ? 1 : 0

  // Soft shadow
  row(27, 4, 27, C.shadow)
  row(28, 6, 25, C.shadow)

  // Curled tail hugging right side
  oval(24, 22 + breathe * 0.2, 4, 3, C.furMid, C.outline)
  oval(25, 21 + breathe * 0.2, 2, 1.5, C.fur, undefined)
  px(25, 22, C.cream)
  px(26, 22, C.cream)

  // Rounded curled body
  oval(18, 22 + breathe * 0.35, 8.2, 5.2 - breathe * 0.3, C.fur, C.outline)
  // Fur top highlight & stripes
  row(18 + breathe, 14, 21, C.furHi)
  row(19 + breathe, 17, 18, C.stripe)
  row(20 + breathe, 19, 20, C.stripe)
  row(21 + breathe, 21, 22, C.stripe)
  // Belly shadow
  row(25, 13, 22, C.furSh)

  // Head resting on front paws
  const hy = 21 + breathe * 0.2
  drawEar(px, 'left', 9, hy - 1, 0)
  drawEar(px, 'right', 15, hy - 1, 0)
  oval(12, hy + 1, 6.4, 5.1, C.fur, C.outline)
  // Forehead blaze (white)
  px(11, hy - 2, C.furHi)
  px(12, hy - 2, C.furHi)
  oval(12, hy + 2.8, 4.3, 2.7, C.cream)
  px(12, hy + 0.5, C.cream)
  // Cheek highlight
  px(7, hy + 1, C.furMid)
  px(17, hy + 1, C.furMid)

  // Closed peaceful eyes
  px(8, hy + 1, C.outline)
  px(9, hy + 2, C.outline)
  px(10, hy + 1, C.outline)
  px(14, hy + 1, C.outline)
  px(15, hy + 2, C.outline)
  px(16, hy + 1, C.outline)

  // Soft blush
  px(7, hy + 3, C.blush)
  px(17, hy + 3, C.blush)
  // Tiny nose
  px(12, hy + 2, C.nose)

  // Two cute tucked front paws
  oval(8, 25.5, 2.2, 1.3, C.cream, C.outline)
  oval(14.5, 25.5, 2.2, 1.3, C.cream, C.outline)
  px(8, 26, C.creamSh)
  px(14.5, 26, C.creamSh)
}

function drawSitting(ctx: CanvasRenderingContext2D, phase: number) {
  const { px, rect, row, oval } = createPainter(ctx)
  const isFocus = props.pomoMode === 'focus' || props.pomoMode === 'focus-paused'
  const isBreak = props.pomoMode === 'break' || props.pomoMode === 'break-paused'
  const isPaused = props.pomoMode === 'focus-paused' || props.pomoMode === 'break-paused'
  const animPhase = isPaused ? 0 : phase

  const hop = props.happy && animPhase % 2 === 0 ? -2 : 0
  const breath = !props.dragging && !props.happy && animPhase % 4 === 2 ? 1 : 0
  const earTwitch = !props.dragging && animPhase % 8 === 7 ? 1 : 0
  const headY = 12 + hop + (props.dragging ? -2 : breath)
  const bodyY = 21 + hop

  // Shadow (shrinks when lifted/hopping)
  if (props.dragging) {
    row(29, 12, 19, C.shadow)
  } else if (hop < 0) {
    row(28, 10, 21, C.shadow)
  } else {
    row(27, 8, 23, C.shadow)
    row(28, 10, 21, C.shadow)
  }

  // Tail behind body
  drawTail(px, animPhase, 21, bodyY + 3)

  // Body
  if (props.dragging) {
    oval(15.5, bodyY - 1, 5.8, 6.2, C.fur, C.outline)
    oval(15.5, bodyY, 3.6, 4.2, C.cream)
    // Dangling hind legs
    oval(12.5, bodyY + 6, 1.8, 2.5, C.cream, C.outline)
    oval(18.5, bodyY + 6, 1.8, 2.5, C.cream, C.outline)
    // Dangling front arms
    oval(9.5, bodyY - 1, 1.6, 2.4, C.cream, C.outline)
    oval(21.5, bodyY - 1, 1.6, 2.4, C.cream, C.outline)
  } else {
    oval(15.5, bodyY + 0.5, 6.8, 5.6, C.fur, C.outline)
    // Side shading
    px(10, bodyY + 2, C.furSh)
    px(10, bodyY + 3, C.furSh)
    px(21, bodyY + 2, C.furSh)
    px(21, bodyY + 3, C.furSh)
    // Fluffy white chest & belly
    oval(15.5, bodyY + 1.2, 4.1, 4.3, C.cream)
    row(bodyY + 4, 13, 18, C.creamSh)

    // Collar + bell
    row(headY + 5, 11, 20, C.collar)
    row(headY + 6, 12, 19, C.outline)
    px(13, headY + 5, C.collarHi)
    px(14, headY + 5, C.collarHi)
    // Bell
    rect(15, headY + 6, 2, 2, C.bell)
    px(15, headY + 6, C.white)
    px(16, headY + 7, C.bellSh)
    px(15, headY + 8, C.outline)
    px(16, headY + 8, C.outline)

    // Paws
    const lickLift = props.licking && animPhase % 2 === 0
    if (lickLift) {
      // Left paw lifted to mouth
      oval(12.5, headY + 4, 1.9, 1.7, C.cream, C.outline)
      px(12, headY + 4, C.ear)
    } else {
      oval(12.2, 26 + hop, 2.2, 1.5, C.cream, C.outline)
      px(12, 27 + hop, C.creamSh)
      px(11, 26 + hop, C.outline)
      px(13, 26 + hop, C.outline)
    }
    oval(18.8, 26 + hop, 2.2, 1.5, C.cream, C.outline)
    px(19, 27 + hop, C.creamSh)
    px(18, 26 + hop, C.outline)
    px(20, 26 + hop, C.outline)

    // Break mode: steaming teacup held in front
    if (isBreak) {
      rect(13, 20 + hop, 5, 4, C.mug)
      row(24 + hop, 13, 17, C.outline)
      rect(14, 21 + hop, 3, 1, C.tea)
      px(12, 21 + hop, C.outline)
      px(12, 22 + hop, C.outline)
      px(12, 23 + hop, C.outline)
      px(18, 21 + hop, C.outline)
      px(18, 22 + hop, C.outline)
      px(18, 23 + hop, C.outline)
      px(19, 21 + hop, C.mugSh)
      px(19, 22 + hop, C.mugSh)
      // Animated steam
      const st = animPhase % 2
      px(14 + st, 18 + hop, C.steam)
      px(16 - st, 17 + hop, C.steam)
    }
  }

  // Head
  drawEar(px, 'left', 11, headY - 1, earTwitch)
  drawEar(px, 'right', 20, headY - 1, 0)
  oval(15.5, headY, 8.2, 6.4, C.fur, C.outline)
  // Top fur highlight
  row(headY - 5, 13, 18, C.furHi)
  // Subtle forehead tabby marks
  px(15, headY - 5, C.stripe)
  px(16, headY - 5, C.stripe)
  px(15, headY - 4, C.stripe)
  px(13, headY - 4, C.stripe)
  px(18, headY - 4, C.stripe)
  // White cheeks & muzzle (bicolor British Shorthair style)
  oval(15.5, headY + 2.5, 5.8, 3.3, C.cream)
  px(15, headY - 1, C.cream)
  px(16, headY - 1, C.cream)
  // Side cheek softness
  px(8, headY + 1, C.furSh)
  px(23, headY + 1, C.furSh)

  // Eyes
  if (props.happy && !props.dragging) {
    // Happy curved ^ ^ eyes
    px(11, headY + 1, C.outline)
    px(12, headY, C.outline)
    px(13, headY + 1, C.outline)
    px(18, headY + 1, C.outline)
    px(19, headY, C.outline)
    px(20, headY + 1, C.outline)
  } else if (props.blinking) {
    row(headY + 1, 11, 13, C.outline)
    row(headY + 1, 18, 20, C.outline)
  } else if (props.dragging) {
    // Surprised wide o o eyes
    rect(11, headY - 1, 2, 3, C.eye)
    px(11, headY - 1, C.white)
    rect(18, headY - 1, 2, 3, C.eye)
    px(18, headY - 1, C.white)
  } else {
    // Expressive amber + dark pupil eyes with crisp specular glint
    rect(11, headY - 1, 3, 3, C.eyeIris)
    rect(11, headY, 2, 2, C.eye)
    px(11, headY - 1, C.white)
    px(13, headY + 1, C.eyeIris)

    rect(18, headY - 1, 3, 3, C.eyeIris)
    rect(18, headY, 2, 2, C.eye)
    px(18, headY - 1, C.white)
    px(20, headY + 1, C.eyeIris)
  }

  // Focus mode: tiny round blue glasses + floating sparkle
  if (isFocus && !props.dragging) {
    rect(10, headY - 1, 4, 3, C.glassFill)
    rect(17, headY - 1, 4, 3, C.glassFill)
    row(headY - 2, 10, 13, C.glass)
    row(headY + 2, 10, 13, C.glass)
    px(9, headY, C.glass)
    px(14, headY, C.glass)
    row(headY, 15, 16, C.glass)
    row(headY - 2, 17, 20, C.glass)
    row(headY + 2, 17, 20, C.glass)
    px(21, headY, C.glass)
    // Specular glint on glass
    px(10, headY - 1, C.white)
    px(17, headY - 1, C.white)
    // Floating focus sparkle
    const sp = animPhase % 2
    px(26, 5 + sp, C.spark)
    px(25, 6 + sp, C.spark)
    px(27, 6 + sp, C.spark)
    px(26, 7 + sp, C.spark)
  }

  // Blush cheeks
  px(9, headY + 2, C.blush)
  px(10, headY + 2, C.blush)
  px(21, headY + 2, C.blush)
  px(22, headY + 2, C.blush)

  // Nose & mouth
  px(15, headY + 2, C.nose)
  px(16, headY + 2, C.nose)
  if (props.hungry) {
    // Little sad frown
    px(14, headY + 4, C.outline)
    px(15, headY + 3, C.outline)
    px(16, headY + 3, C.outline)
    px(17, headY + 4, C.outline)
  } else {
    // Cute cat mouth 'w'
    px(14, headY + 3, C.outline)
    px(15, headY + 3, C.outline)
    px(16, headY + 3, C.outline)
    px(17, headY + 3, C.outline)
    if (props.happy || props.licking) {
      px(15, headY + 4, C.tongue)
      px(16, headY + 4, C.tongue)
    }
  }

  // Whiskers
  px(6, headY + 1, C.outline)
  px(7, headY + 1, C.furMid)
  px(6, headY + 3, C.outline)
  px(25, headY + 1, C.outline)
  px(24, headY + 1, C.furMid)
  px(25, headY + 3, C.outline)

  // Floating pixel heart when happy
  if (props.happy && !props.dragging) {
    const hy = animPhase % 2 === 0 ? 1 : 2
    drawHeart(px, 23, hy)
  }
}

function draw(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.imageSmoothingEnabled = false
  if (props.sleeping) drawSleeping(ctx, tick.value)
  else drawSitting(ctx, tick.value)
}

watch(
  () => [props.sleeping, props.happy, props.hungry, props.blinking, props.licking, props.dragging, props.pomoMode, tick.value],
  draw,
)

onMounted(() => {
  draw()
  timer = window.setInterval(() => {
    tick.value = (tick.value + 1) % 64
  }, 360)
})

onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})
</script>

<template>
  <span class="px-wrap" :class="{ 'is-dragging': dragging, 'is-happy': happy }">
    <canvas ref="canvasRef" :width="SIZE" :height="SIZE" class="px-canvas" aria-hidden="true"></canvas>
  </span>
</template>

<style scoped>
.px-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  pointer-events: none;
  filter: drop-shadow(0 5px 10px rgba(26, 32, 42, 0.16));
  transition: transform 160ms ease;
}
.px-wrap.is-dragging {
  transform: translateY(-4px) rotate(-4deg);
}
.px-canvas {
  width: 98%;
  height: 98%;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}
:global(html[data-theme='dark']) .px-wrap {
  filter: drop-shadow(0 6px 12px rgba(0, 0, 0, 0.5)) brightness(1.06);
}
</style>
