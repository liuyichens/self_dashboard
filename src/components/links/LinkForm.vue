<script setup lang="ts">
import { useLinks } from '../../composables/useLinks'

const { linkDraft, linkError, canAddLink, addLink, cancelLinkForm } = useLinks()
</script>

<template>
  <div class="link-form">
    <label class="field">
      <span class="field-label">名称</span>
      <input v-model="linkDraft.name" class="text-input text-input-sm" type="text" placeholder="例如：GitHub" maxlength="20" />
    </label>
    <label class="field">
      <span class="field-label">地址</span>
      <input v-model="linkDraft.url" class="text-input text-input-sm" type="text" placeholder="https://..." @keyup.enter="addLink" />
    </label>
    <div class="link-form-actions">
      <button class="btn-primary btn-sm" type="button" @click="addLink" :disabled="!canAddLink">保存</button>
      <button class="btn-ghost btn-sm" type="button" @click="cancelLinkForm">取消</button>
    </div>
    <p v-if="linkError" class="form-error" role="status">{{ linkError }}</p>
  </div>
</template>

<style scoped>
.link-form {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.4fr) auto;
  gap: 10px 12px;
  align-items: end;
  padding: 14px;
  margin-bottom: 14px;
  background: #faf7f2;
  border: 1px solid #ebe2d6;
  border-radius: 12px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.field-label {
  font-size: 12px;
  color: #6f7772;
  font-weight: 500;
}
.link-form-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  padding-bottom: 2px;
}
.form-error {
  grid-column: 1 / -1;
  margin: 2px 0 0;
  font-size: 12px;
  color: #b85f52;
}

@media (max-width: 720px) {
    .link-form {
      grid-template-columns: 1fr;
    }
    .link-form-actions {
      padding-bottom: 0;
    }
}
</style>
