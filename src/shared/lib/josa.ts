type Pair = '을/를' | '이/가'

/**
 * 낱말 뒤에 받침에 맞는 조사를 붙인다. josa('계정 목록', '을/를') → "계정 목록을"
 * 한글로 끝나지 않으면(영문 업체명 등) 받침을 알 수 없어 "을(를)"처럼 둘 다 적는다.
 */
export function josa(word: string, pair: Pair): string {
  const [withFinal, withoutFinal] = pair.split('/')
  const code = word.trim().charCodeAt(word.trim().length - 1)
  if (Number.isNaN(code) || code < 0xac00 || code > 0xd7a3) return `${word}${withFinal}(${withoutFinal})`
  return word + ((code - 0xac00) % 28 === 0 ? withoutFinal : withFinal)
}
