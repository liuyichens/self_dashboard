import { computed, ref, watch } from 'vue'
import type { QuickLink } from '../types'
import { uid } from '../utils/id'
import { loadJSON, saveJSON, STORAGE_KEYS } from '../utils/storage'

const palette = ['#6C8E7B', '#7A8FA6', '#C89B6A', '#8A7AA6', '#6A9A9A', '#B07C72', '#7A9A6A', '#A68A6A']

function pickColor(name: string): string {
  let n = 0
  for (let i = 0; i < name.length; i += 1) n += name.charCodeAt(i)
  return palette[n % palette.length]
}

const defaultLinks: QuickLink[] = [
  { id: uid(), name: 'GitHub', url: 'https://github.com', color: '#5C6F82' },
  { id: uid(), name: 'Hacker News', url: 'https://news.ycombinator.com', color: '#D28B5A' },
  { id: uid(), name: 'arXiv', url: 'https://arxiv.org', color: '#A86A6A' },
  { id: uid(), name: '掘金', url: 'https://juejin.cn', color: '#6A8FC8' },
  { id: uid(), name: 'V2EX', url: 'https://www.v2ex.com', color: '#7A8A6A' },
  { id: uid(), name: '少数派', url: 'https://sspai.com', color: '#C07A6A' },
]

const links = ref<QuickLink[]>(loadJSON<QuickLink[]>(STORAGE_KEYS.links, defaultLinks))
const showLinkForm = ref(false)
const linkDraft = ref({ name: '', url: '' })
const linkError = ref('')

watch(links, (v) => saveJSON(STORAGE_KEYS.links, v), { deep: true })

function normalizeUrl(input: string): string | null {
  let u = input.trim()
  if (!u) return null
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u
  try {
    const parsed = new URL(u)
    if (!['http:', 'https:'].includes(parsed.protocol)) return null
    return parsed.toString()
  } catch {
    return null
  }
}

const canAddLink = computed(() => !!linkDraft.value.name.trim() && !!linkDraft.value.url.trim())

function addLink(): void {
  linkError.value = ''
  const name = linkDraft.value.name.trim()
  const url = normalizeUrl(linkDraft.value.url)
  if (!name) {
    linkError.value = '请填写名称'
    return
  }
  if (!url) {
    linkError.value = '请输入有效的网址'
    return
  }
  links.value.push({ id: uid(), name, url, color: pickColor(name) })
  linkDraft.value = { name: '', url: '' }
  showLinkForm.value = false
}

function cancelLinkForm(): void {
  linkDraft.value = { name: '', url: '' }
  linkError.value = ''
  showLinkForm.value = false
}

function removeLink(id: string): void {
  links.value = links.value.filter((l) => l.id !== id)
}

function linkInitial(name: string): string {
  return name.trim().slice(0, 1).toUpperCase()
}

function linkHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

export function useLinks() {
  return {
    links,
    showLinkForm,
    linkDraft,
    linkError,
    canAddLink,
    addLink,
    cancelLinkForm,
    removeLink,
    linkInitial,
    linkHost,
  }
}
