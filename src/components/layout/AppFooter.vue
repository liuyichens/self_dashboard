<script setup lang="ts">
import { useBackup } from '../../composables/useBackup'
import { useSync } from '../../composables/useSync'

const { backupMsg, fileInput, pickBackupFile, exportBackup, onImportFile } = useBackup()
const { connected, status, openSyncDialog } = useSync()
</script>

<template>
  <footer class="footer">
    <p class="footer-left">
      <span class="footer-brand">个人工作台</span>
      <span class="footer-sep" aria-hidden="true">·</span>
      <span class="footer-muted">数据保存在本地浏览器，可用同步码跨浏览器同步</span>
    </p>
    <div class="footer-right">
      <span v-if="backupMsg" class="backup-msg" role="status">{{ backupMsg }}</span>
      <button
        class="btn-ghost btn-ghost-small footer-action footer-sync"
        type="button"
        :title="connected ? '查看同步码与同步状态' : '生成或输入同步码，在不同浏览器间同步数据'"
        @click="openSyncDialog"
      >
        <span class="footer-sync-dot" :class="`is-${status}`" aria-hidden="true"></span>
        {{ connected ? '同步' : '同步码' }}
      </button>
      <button
        class="btn-ghost btn-ghost-small footer-action"
        type="button"
        title="把待办、便签、快捷入口等导出为 JSON 备份"
        @click="exportBackup"
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        导出备份
      </button>
      <button
        class="btn-ghost btn-ghost-small footer-action"
        type="button"
        title="从备份文件恢复数据"
        @click="pickBackupFile"
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="M12 16V5m0 0-4 4m4-4 4 4M5 19h14" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        导入备份
      </button>
      <input
        ref="fileInput"
        class="sr-only"
        type="file"
        accept="application/json,.json"
        tabindex="-1"
        aria-hidden="true"
        @change="onImportFile"
      />
      <span class="footer-right-note footer-muted">愿你今天顺利。</span>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 16px;
  padding: 22px 4px 0;
  margin-top: 20px;
  border-top: 1px solid #e6ddd0;
  font-size: 13px;
}
.footer-left {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}
.footer-brand {
  color: #5b635f;
  font-weight: 500;
}
.footer-sep {
  color: #b8bdb8;
}
.footer-muted {
  color: #868d89;
}
.footer-right {
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 2px 4px;
}
.footer-action {
  gap: 5px;
  padding: 5px 8px;
  font-size: 12px;
  color: #6f7773;
}
.footer-right-note {
  margin-left: 6px;
}
.backup-msg {
  margin-right: 6px;
  font-size: 12px;
  color: #3f6a5a;
}
.footer-sync {
  gap: 6px;
}
.footer-sync-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #b8bdb8;
  flex-shrink: 0;
}
.footer-sync-dot.is-synced {
  background: #3f9d6b;
}
.footer-sync-dot.is-syncing {
  background: #5e8f7b;
  animation: footer-sync-pulse 1s ease-in-out infinite;
}
.footer-sync-dot.is-error {
  background: #cf5b4f;
}
@keyframes footer-sync-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}

@media (max-width: 720px) {
    .footer {
      flex-direction: column;
      align-items: flex-start;
    }
}
</style>
