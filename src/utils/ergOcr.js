import { parsePace, paceToWatts } from './training.js'

function findNumber(text, pattern) {
  const match = text.match(pattern)
  return match ? Number(match[1].replace(/,/g, '')) : null
}

function findPace(text) {
  const match = text.match(
    /(?:avg(?:erage)?\s*)?(?:pace|split)\s*:?\s*(\d{1,2}:\d{2}(?:[.,]\d)?)/i,
  )
  return match ? parsePace(match[1].replace(',', '.')) : null
}

function findTime(text) {
  const match = text.match(
    /(?:elapsed\s+)?(?:total\s+)?time\s*:?\s*((?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d)?)/i,
  )
  if (!match) return null
  const value = match[1].replace(',', '.')
  const parts = value.split(':').map(Number)
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2]
  return parsePace(value)
}

export function parseErgScreenText(rawText) {
  const text = rawText.replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
  const distanceM = findNumber(text, /distance\s*:?\s*([\d,]+)\s*(?:m\b|meters?\b)?/i)
    ?? findNumber(text, /([\d,]+)\s*(?:m|meters)\b/i)
  const avgSplitSeconds = findPace(text)
  const totalTimeSeconds = findTime(text)
  const hrAvg = findNumber(text, /(?:heart\s*rate|avg\.?\s*hr|hr|bpm)\s*:?\s*(\d{2,3})/i)
  const strokeRate = findNumber(text, /(?:stroke\s*rate|spm|s\/m|rate)\s*:?\s*(\d{1,2})/i)
  const watts = findNumber(text, /(?:avg\.?\s*)?(?:watts?|power)\s*:?\s*(\d{1,4})\s*w?\b/i)
  const resolvedTime = totalTimeSeconds
    ?? (avgSplitSeconds && distanceM ? avgSplitSeconds * distanceM / 500 : null)
  const resolvedSplit = avgSplitSeconds
    ?? (resolvedTime && distanceM ? resolvedTime * 500 / distanceM : null)
  const type = distanceM === 2000 ? '2k' : distanceM === 6000 ? '6k' : 'custom'

  return {
    type,
    distanceM: distanceM || 0,
    totalTimeSeconds: resolvedTime,
    avgSplitSeconds: resolvedSplit,
    avgWatts: watts || (resolvedSplit ? paceToWatts(resolvedSplit) : 0),
    hrAvg: hrAvg || 0,
    strokeRate: strokeRate || 0,
    erg2kTime: type === '2k' && resolvedTime ? resolvedTime : null,
  }
}
