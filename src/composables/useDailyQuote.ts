import { computed } from 'vue'
import { useClock } from './useClock'

const quotes = [
  '把复杂的事做简单，把简单的事做认真。',
  '专注当下的一小步，就是最好的进展。',
  '清晰比忙碌更重要。',
  '先完成，再完美。',
  '留一点空间给思考，也是一种效率。',
]

const { now } = useClock()

const dailyQuote = computed(() => {
  const d = now.value
  const idx = (d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()) % quotes.length
  return quotes[idx]
})

export function useDailyQuote() {
  return { dailyQuote }
}
