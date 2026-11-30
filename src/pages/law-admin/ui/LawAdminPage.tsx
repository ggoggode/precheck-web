import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { RefreshCw } from 'lucide-react'
import {
  articleLabel,
  isLawSyncFinished,
  LAW_SYNC_TARGETS,
  lawSyncMessage,
  sourceLabel,
  statusLabel,
  useKbDocuments,
  useLawSyncJob,
  useStartLawSync,
  type DocumentDto,
  type LawSyncJob,
} from '@/entities/knowledge-base'
import { useCurrentUser } from '@/entities/user'
import { serverDetail } from '@/shared/api/http'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { LoadError } from '@/shared/ui/load-error'
import { PageHeader } from '@/shared/ui/page-header'
import { SectionHeading } from '@/shared/ui/section-heading'
import { Skeleton } from '@/shared/ui/skeleton'
import { Spinner } from '@/shared/ui/spinner'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'

/** 관리자용 법령 관리: 판정 근거 법령을 최신 판으로 맞추고, 지식베이스 문서 현황을 본다 */
export function LawAdminPage() {
  const { isAdmin } = useCurrentUser()

  if (!isAdmin) {
    return (
      <div className="rounded-xl border border-dashed p-14 text-center">
        <p className="font-medium">관리자만 볼 수 있는 화면입니다</p>
        <p className="mt-1 text-sm text-muted-foreground">법령 최신화가 필요하면 관리자에게 요청해 주세요.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="법령 관리" description="판정 근거로 쓰는 법령을 국가법령정보센터의 최신 판으로 맞추고, 지식베이스 문서를 확인합니다." />
      <LawSyncSection />
      <DocumentsSection />
    </div>
  )
}

function LawSyncSection() {
  const start = useStartLawSync()
  const [jobId, setJobId] = useState<string | null>(null)
  const job = useLawSyncJob(jobId)
  const current = job.data ?? start.data ?? null
  const running = start.isPending || (current !== null && !isLawSyncFinished(current.status))

  function run() {
    start.mutate(undefined, { onSuccess: (accepted) => setJobId(accepted.id) })
  }

  return (
    <section aria-labelledby="law-sync-title" className="flex flex-col gap-3">
      <SectionHeading
        id="law-sync-title"
        title="법령 최신화"
        hint={<p>국가법령정보센터 Open API에서 법령 현행 판을 다시 받아, 바뀐 조문만 지식베이스에 반영합니다. 실패하면 지식베이스는 바뀌지 않습니다.</p>}
        action={
          <Button size="sm" onClick={run} disabled={running}>
            {running ? <Spinner className="text-primary-foreground" /> : <RefreshCw data-icon="inline-start" aria-hidden />}
            지금 최신화
          </Button>
        }
      />
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-5">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">대상</span>
          {LAW_SYNC_TARGETS.map((law) => (
            <Badge key={law} variant="secondary">
              {law}
            </Badge>
          ))}
          <span className="ml-auto text-xs text-muted-foreground">출처: 국가법령정보센터 Open API</span>
        </div>
        {start.isError && (
          <p role="alert" className="text-sm text-destructive">
            {serverDetail(start.error) ?? '최신화를 시작하지 못했습니다. 잠시 뒤 다시 시도해 주세요.'}
          </p>
        )}
        {job.isError && <p role="alert" className="text-sm text-destructive">진행 상태를 확인하지 못했습니다. 잠시 뒤 다시 확인해 주세요.</p>}
        {current ? <SyncResult job={current} /> : !start.isError && <p className="text-sm text-muted-foreground">아직 이 화면에서 최신화를 실행하지 않았습니다.</p>}
      </div>
    </section>
  )
}

function SyncResult({ job }: { job: LawSyncJob }) {
  const finished = isLawSyncFinished(job.status)
  return (
    <div role="status" className="flex flex-col gap-2 border-t pt-3">
      <p className="flex items-center gap-2 text-sm font-medium">
        {!finished && <Spinner />}
        <span className={job.status === 'failed' ? 'text-destructive' : undefined}>{lawSyncMessage(job)}</span>
      </p>
      {job.status === 'failed' && job.error && <p className="text-xs break-all text-muted-foreground">{job.error}</p>}
      {job.status === 'done' && job.chunkCount !== null && (
        <p className="text-xs text-muted-foreground">조문 조각 {job.chunkCount.toLocaleString('ko-KR')}개를 확인했습니다.</p>
      )}
      {job.changedArticles.length > 0 && (
        <>
          <ul className="flex flex-wrap gap-1.5">
            {job.changedArticles.map((key) => (
              <li key={key}>
                <Badge variant="outline">{articleLabel(key)}</Badge>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            바뀐 조문은 다음 검토부터 근거에 반영됩니다. 개정 내용은{' '}
            <Link to="/updates" className="font-medium text-primary underline-offset-4 hover:underline">
              규정 업데이트
            </Link>
            에서 볼 수 있어요.
          </p>
        </>
      )}
    </div>
  )
}

// 문서 표는 법령 → 시행령 → 고시 → 안내서 → 질의응답 → 결정례 → 판례 순
const SOURCE_ORDER = ['law', 'decree', 'notice', 'guide', 'qa', 'decision', 'dispute', 'precedent']

function orderOf(doc: DocumentDto): number {
  const i = SOURCE_ORDER.indexOf(doc.source_type)
  return i === -1 ? SOURCE_ORDER.length : i
}

function DocumentsSection() {
  const docs = useKbDocuments()
  // 지금 쓰는 판(현행·시행 예정)만 보여준다. 대체된 옛 판은 개정 비교에만 쓴다
  const rows = (docs.data ?? [])
    .filter((doc) => doc.status === 'current' || doc.status === 'pending')
    .sort((a, b) => orderOf(a) - orderOf(b) || a.title.localeCompare(b.title, 'ko'))

  return (
    <section aria-labelledby="kb-docs-title" className="flex flex-col gap-3">
      <SectionHeading
        id="kb-docs-title"
        title="지식베이스 문서"
        count={docs.data && `${rows.length}건`}
        hint={<p>판정 근거로 검색하는 문서입니다. 법령은 위의 최신화로, 안내서·질의응답은 새 판이 나오면 지식베이스에 다시 적재합니다.</p>}
      />
      {docs.isPending && <Skeleton className="h-40 w-full" />}
      {docs.isError && <LoadError what="지식베이스 문서" hint="지식베이스 서버가 켜져 있는지 확인해 주세요." onRetry={() => docs.refetch()} />}
      {docs.data && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>문서</TableHead>
              <TableHead>종류</TableHead>
              <TableHead>판</TableHead>
              <TableHead>기준일</TableHead>
              <TableHead>상태</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((doc) => (
              <TableRow key={doc.document_id}>
                <TableCell className="font-medium">{doc.title}</TableCell>
                <TableCell>{sourceLabel(doc.source_type)}</TableCell>
                <TableCell className="tabular-nums">{doc.version}</TableCell>
                <TableCell className="tabular-nums">{doc.published_date}</TableCell>
                <TableCell>
                  <Badge variant={doc.status === 'pending' ? 'outline' : 'secondary'}>{statusLabel(doc.status)}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  )
}
