export function timeAgo(ts, t) {
  const s = Math.floor((Date.now() - ts) / 1000)
  if (s < 60) return t('justNow')
  if (s < 3600) return t('minutesAgo', Math.floor(s / 60))
  if (s < 86400) return t('hoursAgo', Math.floor(s / 3600))
  return t('daysAgo', Math.floor(s / 86400))
}
