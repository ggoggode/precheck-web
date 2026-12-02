// 3번이 주는 주의 문장에는 서버끼리 쓰는 코드(PIPA:15, [PREC:2016do13263:r16])와 메모 말투가 그대로 들어 있다.
// 2번(agent/nodes.py)과 3번(app/contract_adapter.py)이 문장을 풀어 써 주기 전까지 화면에서 읽기 쉬운 글로 바꾼다.
// 서버가 문장을 바꾸면 아래 규칙에 맞지 않게 되고, 그때는 받은 문장을 코드만 풀어서 그대로 보여 준다.

// 1번 문서 코드와 3번 내부 코드(ICNA)를 함께 받는다. 긴 이름부터 적어야 PIPA_DECREE가 PIPA로 잘리지 않는다
const LAW_NAME: Record<string, string> = {
  PIPA_DECREE: '개인정보 보호법 시행령',
  NETWORK_ACT: '정보통신망법',
  PIPA: '개인정보 보호법',
  ICNA: '정보통신망법',
  NETWORK: '정보통신망법',
  NET: '정보통신망법',
}

const LAW_REF = new RegExp(`(?<![A-Za-z_])(${Object.keys(LAW_NAME).join('|')})([:-])(\\d+(?:[:-]\\d+)*)(?:@v[\\d-]+)?`, 'g')

function articleText(article: string[], paragraph: string | undefined): string {
  const [main, sub] = article
  return `제${main}조${sub ? `의${sub}` : ''}${paragraph ? ` 제${paragraph}항` : ''}`
}

/**
 * 조문 코드를 법 이름과 조·항으로 바꾼다.
 * 1번 표기는 ":"로 조와 항을 나눈다 ("PIPA:28-8:1" → 제28조의8 제1항).
 * 3번 표기는 "-"로만 잇고 마지막 숫자가 항이다 ("PIPA-26-2" → 제26조 제2항, "PIPA-28-8-1" → 제28조의8 제1항).
 */
function lawRefLabel(law: string, separator: string, numbers: string): string {
  if (separator === ':') {
    const [article, paragraph] = numbers.split(':')
    return `${LAW_NAME[law]} ${articleText(article.split('-'), paragraph)}`
  }
  const parts = numbers.split('-')
  if (parts.length === 1) return `${LAW_NAME[law]} ${articleText(parts, undefined)}`
  return `${LAW_NAME[law]} ${articleText(parts.slice(0, -1), parts[parts.length - 1])}`
}

/** 문장 안의 조문 코드를 모두 읽는 이름으로 바꾼다 */
export function withLawNames(text: string): string {
  return text.replace(LAW_REF, (_match, law: string, separator: string, numbers: string) => lawRefLabel(law, separator, numbers))
}

// 사건번호의 사건 부호. 목록에 없으면 영문 그대로 둔다
const CASE_MARK: Record<string, string> = { do: '도', da: '다', du: '두', na: '나', ma: '마', mu: '무', heonma: '헌마', heonba: '헌바', heonga: '헌가' }

/** 근거 id를 읽는 이름으로. 판례와 법령만 안다. 그 밖(안내서 등)은 null */
function evidenceLabel(id: string): string | null {
  const precedent = /^PREC:(\d{2,4})([a-z]+)(\d+)/.exec(id)
  if (precedent) return `판례 ${precedent[1]}${CASE_MARK[precedent[2]] ?? precedent[2]}${precedent[3]}`
  const named = withLawNames(id)
  return named === id ? null : named
}

/** 근거 id를 화면에 적을 이름으로. 근거 원문을 불러오지 못했을 때 id 대신 보여 준다. 모르는 id는 그대로 */
export function evidenceIdLabel(id: string): string {
  return evidenceLabel(id) ?? id
}

const SCOPE_LABEL: Record<string, string> = { 조치: '해야 할 일' }

/** 주의 문장 하나를 화면 글로 바꾼다 */
export function toWarningText(raw: string): string {
  const prefixed = /^\[([A-Z][A-Z_]*:[^\]]+)\]\s*(.*)$/.exec(raw)
  const source = prefixed ? evidenceLabel(prefixed[1]) : null
  const body = prefixed ? prefixed[2] : raw

  const amended = /^이 판례\((\d{4}-\d{2}-\d{2})\) 이후 (.+) 개정됨, 재확인 필요$/.exec(body)
  if (amended) {
    return `${source ?? '이 판례'}(${amended[1]} 선고) 이후 개정된 조문이 있어요: ${withLawNames(amended[2])}. 지금 조문에도 맞는지 다시 확인해 주세요.`
  }

  const notCited = /^\[(.+?)\] 2번 근거 목록에 없어 인용하지 않은 조문: (.+)$/.exec(raw)
  if (notCited) return `${SCOPE_LABEL[notCited[1]] ?? notCited[1]} · 이번에 찾은 근거에 없어 인용하지 않은 조문: ${withLawNames(notCited[2])}`

  const noRule = /^처리 유형 '(.+)'은\(는\) 사내 판정 룰이 없어 제외했다\.$/.exec(raw)
  if (noRule) return `'${noRule[1]}' 유형은 사내 판정 기준이 아직 없어 이번 판정에서 빠졌어요.`

  return withLawNames(source ? `${source}: ${body}` : body)
}

/** 주의 문장 목록을 화면 글로. 바꾼 뒤 같아진 문장은 한 번만 남긴다 */
export function toWarnings(raw: string[]): string[] {
  return [...new Set(raw.map(toWarningText))]
}
