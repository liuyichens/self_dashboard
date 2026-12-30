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
const frame = ref(0)
let timer: number | undefined

const W = 24
const H = 24

// 像素调色板
const PALETTE: Record<string, string> = {
  '.': 'transparent',
  o: '#2b323b', // 轮廓
  g: '#7b8a9b', // 蓝灰毛
  d: '#586676', // 深灰纹
  w: '#f7f5f0', // 白毛
  p: '#f2aeb9', // 耳内 / 腮红 / 舌
  y: '#f4c553', // 铃铛
  c: '#4a88c7', // 项圈 / 眼镜
  e: '#1f252b', // 眼睛
  h: '#ff7fa0', // 爱心
  s: '#6ea8fe', // 专注闪光
  t: '#c9d2dc', // 影子
}

// 坐姿基础帧 (24x24)
const SIT_0 = [
  '........................',
  '........................',
  '.....oo........oo.......',
  '....oggo......oggo......',
  '...ogpggoo..oogggpo.....',
  '...oggggggggggggggo.....',
  '...ogggdggddggdgggo.....',
  '...oggggggggggggggo.....',
  '...ogwwwggggggwwwgo.....',
  '...ogwewggggggwewgo.....',
  '...ogwwwgppppgwwwgo.....',
  '...ogpwwwgwwgwwwpgo.....',
  '....ogwwwwwwwwwwgo......',
  '.....oocccyycccoo...oo..',
  '....ogggwwwwwwgggo.oggo.',
  '....ogggwwwwwwgggo..ogo.',
  '...oggggwwwwwwggggo.ogo.',
  '...oggggwwwwwwggggooogo.',
  '...oggggwwwwwwgggggggo..',
  '....oggwwwoowwgggoooo...',
  '....oowwwwoowwwwoo......',
  '.....oooo....oooo.......',
  '....tttttttttttttt......',
  '........................',
]

// 坐姿呼吸+摇尾帧
const SIT_1 = [
  '........................',
  '........................',
  '.....oo........oo.......',
  '....oggo......oggo......',
  '...ogpggoo..oogggpo.....',
  '...oggggggggggggggo.....',
  '...ogggdggddggdgggo.....',
  '...oggggggggggggggo.....',
  '...ogwwwggggggwwwgo.....',
  '...ogwewggggggwewgo.....',
  '...ogwwwgppppgwwwgo.....',
  '...ogpwwwgwwgwwwpgo.....',
  '....ogwwwwwwwwwwgo......',
  '.....oocccyycccoo....oo.',
  '....ogggwwwwwwgggo...ogo',
  '....ogggwwwwwwgggo..ogo.',
  '...oggggwwwwwwggggo.ogo.',
  '...oggggwwwwwwggggooogo.',
  '...oggggwwwwwwgggggggo..',
  '....oggwwwoowwgggoooo...',
  '....oowwwwoowwwwoo......',
  '.....oooo....oooo.......',
  '....tttttttttttttt......',
  '........................',
]

// 眨眼帧
const BLINK = [
  '........................',
  '........................',
  '.....oo........oo.......',
  '....oggo......oggo......',
  '...ogpggoo..oogggpo.....',
  '...oggggggggggggggo.....',
  '...ogggdggddggdgggo.....',
  '...oggggggggggggggo.....',
  '...ogwwwggggggwwwgo.....',
  '...ogeeeoggggoeeewo.....',
  '...ogwwwgppppgwwwgo.....',
  '...ogpwwwgwwgwwwpgo.....',
  '....ogwwwwwwwwwwgo......',
  '.....oocccyycccoo...oo..',
  '....ogggwwwwwwgggo.oggo.',
  '....ogggwwwwwwgggo..ogo.',
  '...oggggwwwwwwggggo.ogo.',
  '...oggggwwwwwwggggooogo.',
  '...oggggwwwwwwgggggggo..',
  '....oggwwwoowwgggoooo...',
  '....oowwwwoowwwwoo......',
  '.....oooo....oooo.......',
  '....tttttttttttttt......',
  '........................',
]

// 开心跳起帧
const HAPPY_0 = [
  '.........hh..hh.........',
  '........hhhhhhhh........',
  '.....oo..hhhh..oo.......',
  '....oggo..hh..oggo......',
  '...ogpggoo..oogggpo.....',
  '...oggggggggggggggo.....',
  '...ogggdggddggdgggo.....',
  '...oggggggggggggggo.....',
  '...ogwooggggggoowgo.....',
  '...ogewwggggggwwego.....',
  '...ogpwwgppppgwwpgo.....',
  '...ogpwwwgppgwwwpgo.....',
  '....ogwwwwwwwwwwgo..oo..',
  '.....oocccyycccoo..oggo.',
  '....ogggwwwwwwgggo..ogo.',
  '...oggggwwwwwwggggo.ogo.',
  '...oggggwwwwwwggggooogo.',
  '....oggwwwoowwgggggggo..',
  '....oowwwwoowwwwooooo...',
  '.....oooo....oooo.......',
  '........................',
  '........................',
  '......tttttttttt........',
  '........................',
]

// 舔爪理毛帧
const LICK_0 = [
  '........................',
  '........................',
  '.....oo........oo.......',
  '....oggo......oggo......',
  '...ogpggoo..oogggpo.....',
  '...oggggggggggggggo.....',
  '...ogggdggddggdgggo.....',
  '...oggggggggggggggo.....',
  '...ogwwwggggggwwwgo.....',
  '...ogeeeoggggoeeewo.....',
  '...ogwwwgppppgwwwgo.....',
  '...ogowwwgppgwwwpgo.....',
  '...owwogwwwwwwwwgo......',
  '...owwoocccyycccoo..oo..',
  '....oogggwwwwwwgggo.ogo.',
  '....ogggwwwwwwgggo..ogo.',
  '...oggggwwwwwwggggo.ogo.',
  '...oggggwwwwwwggggooogo.',
  '...oggggwwwwwwgggggggo..',
  '....oggwwwoowwgggoooo...',
  '....oowwwwoowwwwoo......',
  '.....oooo....oooo.......',
  '....tttttttttttttt......',
  '........................',
]

// 趴卧睡觉帧
const SLEEP_0 = [
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '......oo.....oo.........',
  '.....oggo...oggo........',
  '....ogpggooogggpooooo...',
  '....ogggggggggggdggggo..',
  '...oggggggggggggdgggggo.',
  '...ogweewggweewggggdggo.',
  '...ogpwwwppwwwpgggggggo.',
  '...ogwwwwwwwwwwggwggggo.',
  '...oowwwoowwwooggwggooo.',
  '....ooooooooooooooo.....',
  '...tttttttttttttttttt...',
  '........................',
  '........................',
]

const SLEEP_1 = [
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '......oo.....oo.........',
  '.....oggo...oggo........',
  '....ogpggooogggpooooo...',
  '....ogggggggggggdggggo..',
  '...oggggggggggggdgggggo.',
  '...ogweewggweewggggdggo.',
  '...ogpwwwppwwwpgggggggo.',
  '...ogwwwwwwwwwwggwggggo.',
  '...oowwwoowwwooggwggooo.',
  '....ooooooooooooooo.....',
  '...tttttttttttttttttt...',
  '........................',
]

// 专注戴眼镜帧
const FOCUS_0 = [
  '........................',
  '........................',
  '.....oo........oo...s...',
  '....oggo......oggo......',
  '...ogpggoo..oogggpo.....',
  '...oggggggggggggggo.....',
  '...ogggdggddggdgggo.....',
  '..occccccccccccccoco....',
  '..ocwewcoooocowewco.....',
  '..ocwwwcoooocowwwco.....',
  '..occcccgppppgcccoco....',
  '...ogpwwwgwwgwwwpgo.....',
  '....ogwwwwwwwwwwgo......',
  '.....oocccyycccoo...oo..',
  '....ogggwwwwwwgggo.oggo.',
  '....ogggwwwwwwgggo..ogo.',
  '...oggggwwwwwwggggo.ogo.',
  '...oggggwwwwwwggggooogo.',
  '...oggggwwwwwwgggggggo..',
  '....oggwwwoowwgggoooo...',
  '....oowwwwoowwwwoo......',
  '.....oooo....oooo.......',
  '....tttttttttttttt......',
  '........................',
]

// 拖拽拎起悬空帧
const DRAG_0 = [
  '.....oo........oo.......',
  '....oggo......oggo......',
  '...ogpggoo..oogggpo.....',
  '...oggggggggggggggo.....',
  '...ogggdggddggdgggo.....',
  '...ogwewggggggwewgo.....',
  '...ogwwwgppppgwwwgo.....',
  '...ogpwwwgppgwwwpgo.....',
  '....ogwwwwwwwwwwgo......',
  '.....oocccyycccoo.......',
  '....ogggwwwwwwgggo......',
  '...owwggwwwwwwggwwo.....',
  '...oowggwwwwwwggwoo.....',
  '....ogggwwwwwwgggo..oo..',
  '....ogggwwwwwwgggo.oggo.',
  '.....oggwwwwwwggo...ogo.',
  '.....ogggwwwwgggo..ogo..',
  '......ogoo..oogo..ooo...',
  '......owo....owo........',
  '......ooo....ooo........',
  '........................',
  '........................',
  '.......tttttttt.........',
  '........................',
]

function pickGrid(): string[] {
  if (props.dragging) return DRAG_0
  if (props.sleeping) return frame.value % 2 === 0 ? SLEEP_0 : SLEEP_1
  if (props.happy) return frame.value % 2 === 0 ? HAPPY_0 : SIT_1
  if (props.licking) return frame.value % 2 === 0 ? LICK_0 : SIT_0
  if (props.pomoMode === 'focus' || props.pomoMode === 'focus-paused') {
    return props.blinking ? BLINK : FOCUS_0
  }
  if (props.blinking) return BLINK
  return frame.value % 2 === 0 ? SIT_0 : SIT_1
}

function draw(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, W, H)
  const grid = pickGrid()
  for (let y = 0; y < grid.length; y += 1) {
    const row = grid[y]
    for (let x = 0; x < row.length; x += 1) {
      const ch = row[x]
      const color = PALETTE[ch]
      if (!color || color === 'transparent') continue
      ctx.fillStyle = color
      ctx.fillRect(x, y, 1, 1)
    }
  }
}

watch(
  () => [props.sleeping, props.happy, props.blinking, props.licking, props.dragging, props.pomoMode, frame.value],
  draw,
)

onMounted(() => {
  draw()
  timer = window.setInterval(() => {
    frame.value = (frame.value + 1) % 60
  }, 480)
})

onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})
</script>

<template>
  <span class="px-wrap" :class="{ 'is-dragging': dragging, 'is-happy': happy }">
    <canvas ref="canvasRef" :width="W" :height="H" class="px-canvas" aria-hidden="true"></canvas>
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
  filter: drop-shadow(0 6px 10px rgba(28, 36, 46, 0.18));
  transition: transform 180ms ease;
}
.px-wrap.is-dragging {
  transform: translateY(-4px) rotate(-3deg);
}
.px-canvas {
  width: 96%;
  height: 96%;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}
:global(html[data-theme='dark']) .px-wrap {
  filter: drop-shadow(0 6px 12px rgba(0, 0, 0, 0.48)) brightness(1.04);
}
</style>
