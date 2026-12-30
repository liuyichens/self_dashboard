<script setup lang="ts">
import AppSidebar from './components/layout/AppSidebar.vue'
import AppHeader from './components/layout/AppHeader.vue'
import PageHero from './components/layout/PageHero.vue'
import AppFooter from './components/layout/AppFooter.vue'
import BackToTop from './components/ui/BackToTop.vue'
import CommandPalette from './components/ui/CommandPalette.vue'
import SyncDialog from './components/ui/SyncDialog.vue'
import PagePet from './components/pet/PagePet.vue'
import TodoPanel from './components/todo/TodoPanel.vue'
import PomodoroPanel from './components/todo/PomodoroPanel.vue'
import LinksPanel from './components/links/LinksPanel.vue'
import NotesPanel from './components/notes/NotesPanel.vue'
import NewsPanel from './components/news/NewsPanel.vue'
import WeeklyNewsPanel from './components/news/WeeklyNewsPanel.vue'
import NewsReader from './components/news/NewsReader.vue'
import SummaryPanel from './components/summary/SummaryPanel.vue'
</script>

<template>
  <div class="page">
    <div class="ambient ambient-a"></div>
    <div class="ambient ambient-b"></div>

    <AppSidebar />

    <div class="shell">
      <AppHeader />
      <PageHero />

      <main class="grid">
        <TodoPanel />
        <PomodoroPanel />
        <NotesPanel />
        <LinksPanel />
        <NewsPanel />
        <WeeklyNewsPanel />
        <SummaryPanel />
      </main>

      <AppFooter />
    </div>

    <BackToTop />
    <PagePet />
    <SyncDialog />
    <CommandPalette />
    <NewsReader />
  </div>
</template>

<style scoped>
.page {
  position: relative;
  min-height: 100vh;
  background: #f6f3ee;
  overflow: hidden;
}

/* soft ambient background */
.ambient {
  position: absolute;
  border-radius: 999px;
  filter: blur(1px);
  pointer-events: none;
  z-index: 0;
}
.ambient-a {
  top: -120px;
  right: -60px;
  width: 420px;
  height: 420px;
  background: radial-gradient(circle at 30% 30%, #efe3cf 0%, #f3ede3 60%, transparent 100%);
  opacity: 0.9;
}
.ambient-b {
  bottom: 10%;
  left: -100px;
  width: 320px;
  height: 320px;
  background: radial-gradient(circle at 70% 40%, #e6eee9 0%, #f1f3ef 65%, transparent 100%);
  opacity: 0.8;
}

.shell {
  position: relative;
  z-index: 1;
  max-width: 1320px;
  margin: 0 auto;
  padding: 28px 28px 40px;
}

/* Grid */
.grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: 20px;
  padding-top: 26px;
  align-items: stretch;
}

/* Layout spans & responsive (warm theme) */
.grid :deep(.panel-todo),
.grid :deep(.panel-pomodoro),
.grid :deep(.panel-news),
.grid :deep(.panel-weekly),
.grid :deep(.panel-summary) {
  grid-column: 1 / -1;
}

@media (max-width: 980px) {
  .grid {
    grid-template-columns: 1fr;
  }
  .grid :deep(.panel-todo),
  .grid :deep(.panel-pomodoro),
  .grid :deep(.panel-news),
  .grid :deep(.panel-weekly),
  .grid :deep(.panel-summary) {
    grid-column: auto;
  }
}

@media (max-width: 720px) {
  .shell {
    padding: 20px 16px 28px;
  }
}
</style>
