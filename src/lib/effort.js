export const EFFORT_LABELS = {
  1: 'Çok hafif',
  3: 'Hafif',
  5: 'Orta',
  7: 'Zorlayıcı',
  9: 'Çok zor',
  10: 'Maksimum',
}

export function effortLabel(n) {
  const keys = Object.keys(EFFORT_LABELS).map(Number)
  const k = keys.filter((x) => x <= n).pop()
  return EFFORT_LABELS[k]
}
