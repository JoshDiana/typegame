const STORAGE_KEY = 'typegame_records'

/** 取得今天的日期字串 YYYY-MM-DD */
export function today() {
  return new Date().toISOString().slice(0, 10)
}

/** 讀取所有紀錄（陣列，新的在前） */
export function getRecords() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []
  } catch {
    return []
  }
}

/** 儲存一筆新紀錄 */
export function saveRecord({ score, missed }) {
  const records = getRecords()
  const accuracy = score + missed === 0 ? 0 : Math.round((score / (score + missed)) * 100)
  const now = new Date()
  records.unshift({
    date: today(),
    time: now.toTimeString().slice(0, 5),
    score,
    missed,
    accuracy,
  })
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
  return records
}

/** 計算連續打卡天數 */
export function calcStreak(records) {
  if (!records.length) return 0
  const days = [...new Set(records.map((r) => r.date))].sort().reverse()
  let streak = 0
  let cursor = today()
  for (const day of days) {
    if (day === cursor) {
      streak++
      // 往前一天
      const d = new Date(cursor)
      d.setDate(d.getDate() - 1)
      cursor = d.toISOString().slice(0, 10)
    } else {
      break
    }
  }
  return streak
}

/** 今天是否已打卡 */
export function checkedToday(records) {
  return records.some((r) => r.date === today())
}

/** 今天最高分 */
export function todayBest(records) {
  const t = records.filter((r) => r.date === today())
  if (!t.length) return null
  return t.reduce((best, r) => (r.score > best.score ? r : best), t[0])
}
