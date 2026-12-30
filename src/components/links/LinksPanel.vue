<script setup lang="ts">
import { ref } from 'vue'
import { useLinks } from '../../composables/useLinks'
import LinkForm from './LinkForm.vue'

const { links, showLinkForm, removeLink, linkInitial, linkHost } = useLinks()
const failedIcons = ref<Record<string, boolean>>({})

function faviconUrl(url: string): string {
  const host = linkHost(url)
  return `https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(host)}`
}

function onIconError(id: string): void {
  failedIcons.value = { ...failedIcons.value, [id]: true }
}
</script>

<template>
  <section id="sec-links" class="panel panel-links">
    <div class="panel-head">
      <div class="panel-title-wrap">
        <span class="panel-icon panel-icon-links" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M8 8h7a4 4 0 0 1 0 8h-2" stroke-linecap="round" />
            <path d="M16 16H9a4 4 0 0 1 0-8h2" stroke-linecap="round" />
          </svg>
        </span>
        <div>
          <h2 class="panel-title">快捷入口</h2>
          <p class="panel-sub">常用网站，一键直达</p>
        </div>
      </div>
      <button class="btn-ghost btn-ghost-small" type="button" @click="showLinkForm = !showLinkForm">
        <span class="btn-ghost-icon" aria-hidden="true">{{ showLinkForm ? '−' : '+' }}</span>
        {{ showLinkForm ? '收起' : '添加' }}
      </button>
    </div>

    <LinkForm v-if="showLinkForm" />

    <ul class="links-grid">
      <li v-for="link in links" :key="link.id" class="link-card">
        <a class="link-main" :href="link.url" target="_blank" rel="noopener noreferrer" :title="link.url">
          <span class="link-favicon" :style="{ backgroundColor: link.color }" aria-hidden="true">
            <img
              v-if="!failedIcons[link.id]"
              class="link-favicon-img"
              :src="faviconUrl(link.url)"
              alt=""
              loading="lazy"
              @error="onIconError(link.id)"
            />
            <span v-else>{{ linkInitial(link.name) }}</span>
          </span>
          <span class="link-text">
            <span class="link-name">{{ link.name }}</span>
            <span class="link-host">{{ linkHost(link.url) }}</span>
          </span>
          <span class="link-arrow" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M7 17 17 7M8 7h9v9" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
        </a>
        <button class="icon-btn link-remove" type="button" @click="removeLink(link.id)" :aria-label="`删除 ${link.name}`" title="删除">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M6 6l12 12M18 6 6 18" stroke-linecap="round" />
          </svg>
        </button>
      </li>
    </ul>
    <p v-if="links.length === 0" class="links-empty">还没有快捷入口，添加一个常用网站吧。</p>
  </section>
</template>

<style scoped>
.links-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.link-card {
  position: relative;
  min-width: 0;
}
.link-main {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 36px 12px 12px;
  background: #fbf9f6;
  border: 1px solid #eae2d7;
  border-radius: 12px;
  min-width: 0;
  transition: all 180ms ease;
}
.link-main:hover {
  background: #f6f2eb;
  border-color: #ddd1bf;
  transform: translateY(-1px);
  box-shadow: 0 4px 10px rgba(55, 42, 20, 0.04);
}
.link-favicon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  flex-shrink: 0;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.25);
  overflow: hidden;
}
.link-favicon-img {
  width: 22px;
  height: 22px;
  border-radius: 5px;
  object-fit: contain;
  background: rgba(255, 255, 255, 0.88);
  padding: 2px;
}
.link-text {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.link-name {
  font-size: 14px;
  font-weight: 600;
  color: #333936;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.link-host {
  font-size: 12px;
  color: #8a8f8a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.link-arrow {
  margin-left: auto;
  color: #b3b8b3;
  flex-shrink: 0;
  transition: transform 160ms ease, color 160ms ease;
}
.link-main:hover .link-arrow {
  color: #7f968a;
  transform: translate(1px, -1px);
}
.link-remove {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 26px;
  height: 26px;
  opacity: 0;
  background: rgba(251, 249, 246, 0.9);
}
.link-card:hover .link-remove,
.link-remove:focus-visible {
  opacity: 1;
}
.links-empty {
  margin: 16px 0 4px;
  padding: 20px 16px;
  font-size: 14px;
  color: #848a86;
  text-align: center;
  background: #faf8f4;
  border: 1px dashed #e4dbcf;
  border-radius: 10px;
}

@media (max-width: 720px) {
    .links-grid {
      grid-template-columns: 1fr;
    }
}
</style>
