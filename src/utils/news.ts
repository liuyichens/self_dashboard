// RSS 源里常见的跳转提示文案，不是真正的摘要内容
const BOILERPLATE_SUMMARY_RE = /^(?:点击查看原文|查看原文|阅读原文|查看全文|阅读全文|[>\s>]+)+$/i

export function isBoilerplateSummary(summary?: string | null): boolean {
  return Boolean(summary && BOILERPLATE_SUMMARY_RE.test(summary.trim()))
}
