import { useMemo, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { Plus, Search } from 'lucide-react'
import { latestPerSession, useHistory, VerdictBadge } from '@/entities/review'
import { ProcessStatusBadge, useReviewRecords } from '@/entities/review-request'
import { pauseFromNeedInfo } from '@/entities/session'
import { useCurrentUser } from '@/entities/user'
import { formatShortDateTime } from '@/shared/lib/date'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { LoadError } from '@/shared/ui/load-error'
import { PageHeader } from '@/shared/ui/page-header'
import { Skeleton } from '@/shared/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { FILTER_LABEL, INBOX_FILTERS, matchesFilter, matchesSearch, toInboxRows, type InboxFilter, type InboxRow } from '../model/inbox'
import { HistoryDetailModal } from './HistoryDetailModal'

export function HistoryPage() {
  const { user, isManager } = useCurrentUser()
  const history = useHistory(200)
  const records = useReviewRecords()
  // 고르기 전에는 처리할 검토가 있으면 그것부터, 없으면 전체를 보여준다
  const [chosenFilter, setFilter] = useState<InboxFilter | null>(null)
  const [term, setTerm] = useState('')
  // 상세를 미리 보고 있는 기록. 없으면 null
  const [openId, setOpenId] = useState<number | null>(null)
  const navigate = useNavigate()

  const rows = useMemo(() => {
    const all = toInboxRows(latestPerSession(history.data ?? []), records, user.id)
    // 직원은 자기가 검토했거나 요청한 건만 본다
    return isManager ? all : all.filter((row) => row.mine)
  }, [history.data, records, user.id, isManager])
  const filter = chosenFilter ?? (rows.some((row) => matchesFilter(row, 'open')) ? 'open' : 'all')
  const visible = rows.filter((row) => matchesFilter(row, filter) && matchesSearch(row, term))
  const labels = FILTER_LABEL[isManager ? 'manager' : 'employee']

  function open(row: InboxRow) {
    // 3번 기록이 있으면 미리 보기, 없으면(데모 등) 바로 상세 화면
    if (row.logId !== null) setOpenId(row.logId)
    else void navigate({ to: '/history/$sessionId', params: { sessionId: row.sessionId } })
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={isManager ? '검토함' : '내 검토'}
        description={isManager ? '모든 검토가 여기에 모입니다. AI 판정을 확인하고 검토 상태와 최종 판정을 남겨 주세요.' : '내가 검토한 건과 담당자에게 확인을 요청한 건입니다.'}
        action={
          <Button asChild>
            <Link to="/">
              <Plus data-icon="inline-start" aria-hidden />새 검토요청
            </Link>
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={filter} onValueChange={(value) => setFilter(INBOX_FILTERS.find((f) => f === value) ?? 'all')}>
          <TabsList>
            {INBOX_FILTERS.map((value) => (
              <TabsTrigger key={value} value={value}>
                {labels[value]}
                <span className="text-xs text-muted-foreground tabular-nums">{rows.filter((row) => matchesFilter(row, value)).length}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <label className="relative w-72">
          <span className="sr-only">검색</span>
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input type="search" value={term} onChange={(event) => setTerm(event.target.value)} placeholder="질문·요청자·업체 검색" className="pl-8" />
        </label>
      </div>

      {history.isError && (
        <LoadError what="점검 기록" hint={rows.length > 0 ? '이 브라우저에 남은 검토만 보입니다. 판정 서버가 켜져 있는지 확인해 주세요.' : '판정 서버가 켜져 있는지 확인해 주세요.'} onRetry={() => history.refetch()} />
      )}
      {history.isPending && rows.length === 0 ? (
        <Skeleton className="h-64 w-full" />
      ) : visible.length === 0 ? (
        <EmptyInbox hasAny={rows.length > 0} filterLabel={labels[filter]} />
      ) : (
        <InboxTable rows={visible} onOpen={open} />
      )}

      <HistoryDetailModal id={openId} onClose={() => setOpenId(null)} />
    </div>
  )
}

function EmptyInbox({ hasAny, filterLabel }: { hasAny: boolean; filterLabel: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-14 text-center">
      <p className="font-medium">{hasAny ? `${filterLabel} 건이 없습니다` : '아직 검토가 없습니다'}</p>
      {!hasAny && (
        <>
          <p className="text-sm text-muted-foreground">첫 검토요청을 보내면 여기에 판정 결과가 쌓입니다.</p>
          <Button asChild>
            <Link to="/">새 검토요청</Link>
          </Button>
        </>
      )}
    </div>
  )
}

/** 점검 한 건의 쟁점별 판정. 가능이 아닌 쟁점은 이유를 함께 적는다 (최종 결과가 왜 그렇게 나왔는지 보이도록) */
function IssueVerdictList({ row }: { row: InboxRow }) {
  if (row.outcome?.kind === 'need-info') {
    return <NeedInfoCell row={row} question={row.outcome.question} />
  }
  if (row.issues.length === 0) {
    return <span className="text-muted-foreground">-</span>
  }
  return (
    <ul className="flex flex-col gap-1.5">
      {row.issues.map(({ issue, verdict, reason }) => (
        <li key={issue}>
          <div className="flex items-center gap-1.5">
            <span>{issue}</span>
            {verdict && <VerdictBadge verdict={verdict} />}
          </div>
          {verdict && verdict !== '가능' && reason && <p className="mt-0.5 text-xs break-keep text-muted-foreground">{reason}</p>}
        </li>
      ))}
    </ul>
  )
}

/** 사내 판정이 정보를 더 물은 기록. 답을 적어 이어서 검토할 수 있다 */
function NeedInfoCell({ row, question }: { row: InboxRow; question: string | null }) {
  const navigate = useNavigate()
  return (
    <div className="flex flex-col items-start gap-1.5">
      <p className="text-xs text-muted-foreground">{question ?? '정보가 모자라 판정하지 못했습니다.'}</p>
      {question && (
        <Button
          variant="outline"
          size="xs"
          onClick={(event) => {
            // 줄 전체 클릭(미리 보기)과 겹치지 않게 한다
            event.stopPropagation()
            pauseFromNeedInfo({ sessionId: row.sessionId, question: row.question, needInfoQuestion: question, requester: row.requester })
            void navigate({ to: '/', search: { resume: row.sessionId } })
          }}
        >
          이어서 검토
        </Button>
      )}
    </div>
  )
}

function InboxTable({ rows, onOpen }: { rows: InboxRow[]; onOpen: (row: InboxRow) => void }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-24">일시</TableHead>
          <TableHead className="min-w-56">질문</TableHead>
          <TableHead className="w-24">요청자</TableHead>
          <TableHead className="w-24">상대 업체</TableHead>
          <TableHead className="w-60">쟁점별 판정</TableHead>
          <TableHead className="w-24">AI 판정</TableHead>
          <TableHead className="w-28">담당자 확인</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.sessionId} className="cursor-pointer" onClick={() => onOpen(row)}>
            <TableCell className="align-top text-muted-foreground tabular-nums">{formatShortDateTime(row.updatedAt)}</TableCell>
            <TableCell className="align-top whitespace-normal">
              {/* 키보드로도 열 수 있게 질문을 버튼으로 둔다. 줄 전체 클릭과 겹치지 않게 전파를 막는다 */}
              <button
                type="button"
                className="cursor-pointer rounded-sm text-left hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                onClick={(event) => {
                  event.stopPropagation()
                  onOpen(row)
                }}
              >
                {row.question}
              </button>
              <div className="mt-1 flex flex-wrap gap-1">
                {row.demo && <Badge variant="outline">데모</Badge>}
                {!row.internalEnabled && <Badge variant="outline">사내 현황 미반영</Badge>}
              </div>
            </TableCell>
            <TableCell className="align-top whitespace-normal">{row.requester ?? <span className="text-muted-foreground">-</span>}</TableCell>
            <TableCell className="align-top whitespace-normal">
              {row.counterparty ?? <span className="text-muted-foreground">-</span>}
              {row.subVendor && <div className="text-xs text-muted-foreground">하위 업체: {row.subVendor}</div>}
            </TableCell>
            <TableCell className="align-top whitespace-normal">
              <IssueVerdictList row={row} />
            </TableCell>
            <TableCell className="align-top">
              {row.outcome?.kind === 'verdict' ? (
                <VerdictBadge verdict={row.outcome.verdict} />
              ) : row.outcome ? (
                <Badge variant="outline">되물음</Badge>
              ) : (
                <span className="text-muted-foreground">-</span>
              )}
            </TableCell>
            <TableCell className="align-top whitespace-normal">
              <div className="flex flex-col items-start gap-1">
                <ProcessStatusBadge status={row.status} />
                {row.finalVerdict && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    최종 <VerdictBadge verdict={row.finalVerdict} />
                  </span>
                )}
                
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
