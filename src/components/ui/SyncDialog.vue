<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useSync } from '../../composables/useSync'

const {
  codeDisplay,
  connected,
  status,
  statusLabel,
  message,
  lastSyncedAt,
  dialogOpen,
  busy,
  closeSyncDialog,
  connectWithCode,
  generateAndConnect,
  pushNow,
  pullNow,
  disconnectSync,
} = useSync()

const codeInput = ref('')
const copied = ref(false)
let copiedTimer: number | undefined

const lastSyncedLabel = computed(() => {
  if (!lastSyncedAt.value) return ''
  const d = new Date(lastSyncedAt.value)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
})

async function handleGenerate(): Promise<void> {
  await generateAndConnect()
}

async function handleConnect(): Promise<void> {
  if (busy.value) return
  await connectWithCode(codeInput.value)
  if (connected.value) codeInput.value = ''
}

async function handlePush(): Promise<void> {
  if (busy.value) return
  if (!window.confirm('推送会用当前浏览器的数据覆盖云端数据，确定继续吗？')) return
  await pushNow()
}

async function handlePull(): Promise<void> {
  if (busy.value) return
  await pullNow()
}

async function handleCopy(): Promise<void> {
  try {
    await navigator.clipboard.writeText(codeDisplay.value)
    copied.value = true
    if (copiedTimer) window.clearTimeout(copiedTimer)
    copiedTimer = window.setTimeout(() => {
      copied.value = false
    }, 1800)
  } catch {
    /* 剪贴板不可用时用户可手动选择文本 */
  }
}

function handleDisconnect(): void {
  if (window.confirm('断开后本机不再自动同步（云端数据仍保留，可凭同步码重新连接），确定断开吗？')) {
    disconnectSync()
  }
}

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'Escape' && dialogOpen.value) closeSyncDialog()
}

watch(dialogOpen, (open) => {
  const root = document.documentElement
  if (open) root.classList.add('reader-scroll-lock')
  else root.classList.remove('reader-scroll-lock')
})

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.documentElement.classList.remove('reader-scroll-lock')
})
</script>

<template>
  <Teleport to="body">
    <Transition name="sync">
      <div
        v-if="dialogOpen"
        class="sync-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="跨浏览器同步"
        @click.self="closeSyncDialog"
      >
        <div class="sync-dialog">
          <div class="sync-head">
            <div>
              <p class="sync-eyebrow">跨浏览器同步</p>
              <h2 class="sync-title">同步码</h2>
            </div>
            <button class="sync-close icon-btn" type="button" aria-label="关闭同步窗口" title="关闭 (Esc)" @click="closeSyncDialog">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M6 6l12 12M18 6 6 18" stroke-linecap="round" />
              </svg>
            </button>
          </div>

          <div class="sync-body">
            <template v-if="!connected">
              <p class="sync-desc">
                生成一个专属同步码，会在云端保存你的待办、归档、便签、快捷入口和宠物状态。在另一台浏览器打开本页并输入同一同步码，即可拉取数据。
              </p>
              <div class="sync-primary-row">
                <button class="btn-primary btn-sm" type="button" :disabled="busy" @click="handleGenerate">
                  {{ busy ? '处理中…' : '生成新同步码' }}
                </button>
                <span class="sync-hint">当前浏览器没有重要数据时，直接生成即可</span>
              </div>

              <div class="sync-divider"><span>或输入其他浏览器已生成的同步码</span></div>

              <form class="sync-connect" @submit.prevent="handleConnect">
                <input
                  v-model="codeInput"
                  class="text-input sync-code-input"
                  type="text"
                  autocomplete="off"
                  spellcheck="false"
                  placeholder="例如 ABCD-EFGH-JKLM-NPQR"
                  aria-label="同步码"
                />
                <button class="btn-primary btn-sm" type="submit" :disabled="busy || !codeInput.trim()">
                  {{ busy ? '连接中…' : '连接并拉取' }}
                </button>
              </form>
              <p class="sync-tip">连接已有同步码时，如果云端已有数据，会先询问是否用云端覆盖本机。</p>
            </template>

            <template v-else>
              <p class="sync-desc">
                同步已开启。在另一台浏览器打开本页，输入下方同步码并选择「连接并拉取」即可。
              </p>

              <div class="sync-code-box">
                <code class="sync-code-text">{{ codeDisplay }}</code>
                <button class="btn-ghost btn-sm" type="button" @click="handleCopy">
                  {{ copied ? '已复制' : '复制同步码' }}
                </button>
              </div>
              <p class="sync-tip">同步码相当于密码：任何拿到它的人都能读取和覆盖你的数据，请妥善保存，不要公开分享。</p>

              <div class="sync-status-row">
                <span class="sync-dot" :class="`is-${status}`" aria-hidden="true"></span>
                <span class="sync-status-text">{{ statusLabel }}</span>
                <span v-if="lastSyncedLabel" class="sync-time">上次同步：{{ lastSyncedLabel }}</span>
              </div>

              <div class="sync-actions">
                <button class="btn-primary btn-sm" type="button" :disabled="busy" @click="handlePush">
                  立即推送本机数据
                </button>
                <button class="btn-ghost btn-sm" type="button" :disabled="busy" @click="handlePull">
                  从云端覆盖本机
                </button>
                <button class="btn-ghost btn-sm sync-danger" type="button" :disabled="busy" @click="handleDisconnect">
                  断开同步
                </button>
              </div>
            </template>

            <p v-if="message" class="sync-msg" :class="{ 'is-error': status === 'error' }" role="status">
              {{ message }}
            </p>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.sync-overlay {
  --sync-surface: var(--rd-surface, #fffdf9);
  --sync-head: var(--rd-head, #faf7f2);
  --sync-border: var(--rd-border, #ebe2d7);
  --sync-ink: var(--rd-ink, #333a36);
  --sync-strong: var(--rd-ink-strong, #26302c);
  --sync-muted: var(--rd-ink-muted, #7b827d);
  --sync-faint: var(--rd-ink-faint, #8a918c);
  --sync-soft: var(--rd-soft, #f8f6f1);
  --sync-accent: var(--rd-link, #3f7a67);
  --sync-shadow: var(--rd-shadow, 0 24px 60px rgba(28, 24, 18, 0.22));
  --sync-radius: var(--rd-radius, 16px);
  position: fixed;
  inset: 0;
  z-index: 1100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 18px;
  background: var(--rd-overlay, rgba(33, 36, 34, 0.46));
  backdrop-filter: var(--rd-overlay-blur, blur(3px));
  -webkit-backdrop-filter: var(--rd-overlay-blur, blur(3px));
  overscroll-behavior: contain;
}
.sync-dialog {
  width: min(560px, 100%);
  max-height: min(86vh, 760px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--sync-surface);
  backdrop-filter: var(--rd-surface-blur, none);
  -webkit-backdrop-filter: var(--rd-surface-blur, none);
  border: 1px solid var(--sync-border);
  border-radius: var(--sync-radius);
  box-shadow: var(--sync-shadow);
}
.sync-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 24px 16px;
  background: var(--sync-head);
  border-bottom: 1px solid var(--sync-border);
}
.sync-eyebrow {
  margin: 0 0 4px;
  font-size: 12px;
  color: var(--sync-muted);
}
.sync-title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: var(--sync-strong);
  letter-spacing: -0.01em;
}
.sync-close {
  color: var(--sync-muted);
  border-radius: 8px;
}
.sync-close:hover {
  background: var(--sync-soft);
  color: var(--sync-strong);
}
.sync-body {
  padding: 20px 24px 24px;
  overflow-y: auto;
  overscroll-behavior: contain;
  color: var(--sync-ink);
}
.sync-desc {
  margin: 0 0 16px;
  font-size: 13.5px;
  line-height: 1.75;
  color: var(--sync-muted);
}
.sync-hint {
  font-size: 12px;
  color: var(--sync-faint);
}
.sync-primary-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.sync-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 20px 0 14px;
  font-size: 12px;
  color: var(--sync-faint);
}
.sync-divider::before,
.sync-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--sync-border);
}
.sync-connect {
  display: flex;
  align-items: center;
  gap: 10px;
}
.sync-code-input {
  flex: 1;
  min-width: 0;
  height: 36px;
  padding: 0 12px;
  font-size: 14px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  background: var(--sync-soft);
  border: 1px solid var(--sync-border);
  border-radius: 8px;
  color: var(--sync-strong);
  box-shadow: none;
}
.sync-code-input:focus {
  outline: none;
  border-color: var(--sync-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--sync-accent) 18%, transparent);
}
.sync-tip {
  margin: 10px 0 0;
  font-size: 12px;
  line-height: 1.65;
  color: var(--sync-faint);
}
.sync-code-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  background: var(--sync-soft);
  border: 1px solid var(--sync-border);
  border-radius: 10px;
}
.sync-code-text {
  font-family: "JetBrains Mono", "SFMono-Regular", Consolas, monospace;
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--sync-strong);
  user-select: all;
  word-break: break-all;
}
.sync-status-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
  font-size: 12.5px;
  color: var(--sync-muted);
}
.sync-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--sync-faint);
  flex-shrink: 0;
}
.sync-dot.is-synced {
  background: #3f9d6b;
}
.sync-dot.is-syncing {
  background: var(--sync-accent);
  animation: sync-pulse 1s ease-in-out infinite;
}
.sync-dot.is-error {
  background: #cf5b4f;
}
.sync-time {
  color: var(--sync-faint);
}
@keyframes sync-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}
.sync-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}
.sync-danger {
  color: #b5564b !important;
}
.sync-danger:hover {
  background: rgba(181, 86, 75, 0.1) !important;
  color: #a4463c !important;
}
.sync-msg {
  margin: 14px 0 0;
  padding: 9px 12px;
  font-size: 12.5px;
  line-height: 1.6;
  border-radius: 8px;
  background: var(--sync-soft);
  border: 1px solid var(--sync-border);
  color: var(--sync-muted);
}
.sync-msg.is-error {
  color: #b5564b;
  border-color: rgba(181, 86, 75, 0.35);
}

/* 入场 / 离场 */
.sync-enter-active,
.sync-leave-active {
  transition: opacity 220ms var(--ease-out, ease);
}
.sync-enter-from,
.sync-leave-to {
  opacity: 0;
}
.sync-enter-active .sync-dialog {
  transition:
    transform 320ms var(--ease-spring, ease),
    opacity 220ms var(--ease-out, ease);
}
.sync-enter-from .sync-dialog {
  opacity: 0;
  transform: translateY(14px) scale(0.97);
}
.sync-leave-active .sync-dialog {
  transition:
    transform 180ms ease,
    opacity 140ms ease;
}
.sync-leave-to .sync-dialog {
  opacity: 0;
  transform: translateY(6px) scale(0.985);
}

@media (max-width: 560px) {
  .sync-overlay {
    padding: 16px 12px;
  }
  .sync-head,
  .sync-body {
    padding-left: 18px;
    padding-right: 18px;
  }
  .sync-connect {
    flex-direction: column;
    align-items: stretch;
  }
  .sync-code-box {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
