<script setup lang="ts">
import { scrollToSection } from '../../utils/dom'
</script>

<template>
  <aside class="sidebar" aria-label="工作区导航">
    <div class="sidebar-brand">
      <span class="sidebar-avatar" aria-hidden="true">个</span>
      <div class="sidebar-workspace">
        <strong>个人空间</strong>
        <span>Private</span>
      </div>
    </div>

    <nav class="sidebar-nav">
      <p class="sidebar-label">页面目录</p>
      <button class="sidebar-link" type="button" @click="scrollToSection('sec-todo')">今日待办</button>
      <button class="sidebar-link" type="button" @click="scrollToSection('sec-pomodoro')">番茄钟</button>
      <button class="sidebar-link" type="button" @click="scrollToSection('sec-notes')">便签</button>
      <button class="sidebar-link" type="button" @click="scrollToSection('sec-links')">快捷入口</button>
      <button class="sidebar-link" type="button" @click="scrollToSection('sec-news')">热点资讯</button>
      <button class="sidebar-link" type="button" @click="scrollToSection('sec-weekly')">上周热点</button>
      <button class="sidebar-link" type="button" @click="scrollToSection('sec-summary')">今日概览</button>
    </nav>

    <p class="sidebar-note">内容自动保存在本地</p>
  </aside>
</template>
