// RFC 5646 syntax, including extlangs, private use and grandfathered tags.
const privateUse = /-x(?:-[a-z0-9]{1,8})+/
const grandfatheredLanguageTag =
  /^(?:en-gb-oed|i-(?:ami|bnn|default|enochian|hak|klingon|lux|mingo|navajo|pwn|tao|tay|tsu)|sgn-(?:be-fr|be-nl|ch-de)|art-lojban|cel-gaulish|no-(?:bok|nyn)|zh-(?:guoyu|hakka|min(?:-nan)?|xiang))$/
const languageTag = new RegExp(
  '^(?:[a-z]{2,3}(?:-[a-z]{3}){0,3}|[a-z]{4,8})' +
    '(?:-[a-z]{4})?(?:-[a-z]{2}|-\\d{3})?' +
    '(?<variants>(?:-[a-z0-9]{5,8}|-\\d[a-z0-9]{3})*)' +
    '(?<extensions>(?:-[0-9a-wyz](?:-[a-z0-9]{2,8})+)*)' +
    `(?:${privateUse.source})?$`,
)

/**
 * @param value The original tag, without canonicalization.
 * @returns Whether it uses the supported BCP 47 syntax.
 */
export function isLanguageTag(value: string): boolean {
  if (!/^[a-z0-9-]+$/i.test(value)) return false
  const lower = value.toLowerCase()
  if (/^x(?:-[a-z0-9]{1,8})+$/.test(lower) || grandfatheredLanguageTag.test(lower)) return true
  const groups = languageTag.exec(lower)?.groups
  if (!groups) return false
  return Object.entries(groups).every(([name, value]) => {
    const parts = name === 'variants' ? value.split('-') : (value.match(/-[a-z0-9]-/g) ?? [])
    return new Set(parts).size === parts.length
  })
}
