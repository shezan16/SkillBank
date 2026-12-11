import { UNIVERSITIES } from '../data/universities.js'

export const MAX_RESULTS = 60

// Lowercase, turn "&" into "and", drop punctuation and extra spaces.
export function normalizeUniversityQuery(value = '') {
  return String(value)
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const INDEX = UNIVERSITIES.map((university) => {
  const key = normalizeUniversityQuery(university.name)
  return {
    ...university,
    key,
    words: key.split(' '),
    aliasKeys: university.aliases.map(normalizeUniversityQuery),
  }
})

const ALPHABETICAL = [...INDEX].sort((a, b) => a.name.localeCompare(b.name))

// Lower score means a better match. -1 means no match.
function matchScore(entry, query) {
  if (entry.key === query) return 0
  if (entry.aliasKeys.includes(query)) return 1
  if (entry.key.startsWith(query)) return 2
  if (entry.words.some((word) => word.startsWith(query))) return 3
  if (entry.aliasKeys.some((alias) => alias.startsWith(query))) return 4
  if (entry.key.includes(query)) return 5
  if (entry.aliasKeys.some((alias) => alias.includes(query))) return 6
  return -1
}

export function searchUniversities(rawQuery, limit = MAX_RESULTS) {
  const query = normalizeUniversityQuery(rawQuery)
  if (!query) return ALPHABETICAL.slice(0, limit)

  // For a single letter, only show names and aliases that start with it.
  const maxScore = query.length < 2 ? 4 : 6
  const found = []
  for (const entry of INDEX) {
    const score = matchScore(entry, query)
    if (score >= 0 && score <= maxScore) found.push({ entry, score })
  }

  found.sort(
    (a, b) =>
      a.score - b.score ||
      a.entry.name.length - b.entry.name.length ||
      a.entry.name.localeCompare(b.entry.name),
  )

  return found.slice(0, limit).map((item) => item.entry)
}

// True when the typed text already equals a known university name or alias.
export function isKnownUniversity(rawQuery) {
  const query = normalizeUniversityQuery(rawQuery)
  if (!query) return false
  return INDEX.some((entry) => entry.key === query || entry.aliasKeys.includes(query))
}

// Words used to highlight the matched characters inside a result name.
export function highlightTokens(rawQuery) {
  return normalizeUniversityQuery(rawQuery)
    .split(' ')
    .filter((token) => token.length >= 2)
}
