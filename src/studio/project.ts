import { colors, defaultScore, normalize, record, type Score } from '../bells/model.ts'

const kind = 'new-year-bell-choir'
const key = kind + '/draft/v1'

export function packProject(score: Score) {
  return JSON.stringify({ kind, version: 1, score: normalize(score) }, null, 2) + '\n'
}

export function unpackProject(source: string) {
  const envelope = record(JSON.parse(source))
  const score = record(envelope.score)
  if (envelope.kind !== kind || envelope.version !== 1 || typeof score.title !== 'string' || !score.title.trim() ||
    !Array.isArray(score.bells) || score.bells.length !== colors.length ||
    (score.steps !== 12 && score.steps !== 16) || (score.bars !== 1 && score.bars !== 2 && score.bars !== 4)) {
    throw new Error('Choose a Bell Choir Studio project JSON file.')
  }
  return normalize(score)
}

export function readDraft() {
  try {
    const saved = localStorage.getItem(key)
    if (saved) return unpackProject(saved)
  } catch {
    return defaultScore
  }
  return defaultScore
}

export function saveDraft(score: Score) {
  try { localStorage.setItem(key, packProject(score)) } catch { /* The editor can work without browser storage. */ }
}
