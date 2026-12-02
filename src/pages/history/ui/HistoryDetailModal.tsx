import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { evidenceIdLabel, useHistoryDetail, VerdictBadge, type LabeledValue, type ReviewDetail } from '@/entities/review'
import { formatDateTime } from '@/shared/lib/date'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { CopyButton } from '@/shared/ui/copy-button'
import { Modal } from '@/shared/ui/modal'
import { Skeleton } from '@/shared/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'

/** 점검 한 건의 전체 내용을 미리 보는 모달. 처리·메모·확인 요청은 상세 화면에서 한다. id가 null이면 닫혀 있다 */
export function HistoryDetailModal({ id, onClose }: { id: number | null; onClose: () => void }) {
  const detail = useHistoryDetail(id)
  const entry = detail.data?.entry

  return (
    <Modal
      open={id !== null}
      onClose={onClose}
      size="lg"
      title="검토 상세"
      description={entry ? [formatDateTime(entry.createdAt), entry.counterparty, entry.subVendor && `하위 업체 ${entry.subVendor}`].filter(Boolean).join(' · ') : undefined}
      footer={
        entry && (
          <Button asChild>
            <Link to="/history/$sessionId" params={{ sessionId: entry.sessionId }}>
              상세 화면에서 보기
              <ArrowRight data-icon="inline-end" aria-hidden />
            </Link>
          </Button>
        )
      }
    >
      {detail.isPending && <Skeleton className="h-80 w-full" />}
      {detail.isError && (
        <div role="alert" className="flex items-center justify-between gap-4 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
          <p>검토 내용을 불러오지 못했어요.</p>
          <Button variant="outline" size="sm" onClick={() => detail.refetch()}>
            다시 시도
          </Button>
        </div>
      )}
      {detail.data && <DetailBody detail={detail.data} />}
    </Modal>
  )
}

function DetailBody({ detail }: { detail: ReviewDetail }) {
  const { entry } = detail
  return (
    <div className="flex flex-col gap-6">
      <Section title="질문">
        <p className="break-keep">{entry.question}</p>
      </Section>

      <Section title="최종 결과">
        <div className="flex flex-wrap items-center gap-2">
          {entry.outcome.kind === 'verdict' ? <VerdictBadge verdict={entry.outcome.verdict} /> : <Badge variant="outline">정보 필요</Badge>}
          {!entry.internalEnabled && <Badge variant="outline">사내 현황 미반영</Badge>}
        </div>
        {entry.outcome.kind === 'need-info' && (
          <p className="mt-2 break-keep text-muted-foreground">{entry.outcome.question ?? '정보가 부족해 아직 판정하지 못했어요.'}</p>
        )}
      </Section>

      {detail.warnings.length > 0 && (
        <Section title="주의">
          <ul className="flex flex-col gap-1 rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-950">
            {detail.warnings.map((warning) => (
              <li key={warning} className="break-keep">
                {warning}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {detail.issues.length > 0 && (
        <Section title="쟁점별 판정">
          <ul className="flex flex-col gap-3">
            {detail.issues.map((issue) => (
              <li key={issue.issue} className="flex flex-col gap-2 rounded-lg border p-3">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{issue.issue}</span>
                  {issue.verdict && <VerdictBadge verdict={issue.verdict} />}
                </div>
                {issue.reason && <p className="break-keep">{issue.reason}</p>}
                {issue.internal.length > 0 && (
                  <div>
                    <p className="mb-1 text-xs text-muted-foreground">사내 현황</p>
                    <LabeledList items={issue.internal} />
                  </div>
                )}
                <EvidenceIds ids={issue.evidenceIds} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {detail.branches.length > 0 && (
        <Section title="경우별 결과">
          <ul className="flex flex-col gap-2">
            {detail.branches.map((branch) => (
              <li key={branch.condition} className="rounded-lg border p-3">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{branch.condition}</span>
                  {branch.verdict && <VerdictBadge verdict={branch.verdict} />}
                </div>
                {branch.note && <p className="mt-1 break-keep text-muted-foreground">{branch.note}</p>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {detail.actions.length > 0 && (
        <Section title="해야 할 일">
          <ol className="flex flex-col gap-2">
            {detail.actions.map((action) => (
              <li key={action.step} className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium tabular-nums">{action.step}</span>
                <div className="flex flex-col gap-1">
                  <p className="break-keep">{action.text}</p>
                  <EvidenceIds ids={action.evidenceIds} />
                </div>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {detail.documents.length > 0 && (
        <Section title="문서">
          <Tabs defaultValue={detail.documents[0].kind}>
            <TabsList>
              {detail.documents.map((doc) => (
                <TabsTrigger key={doc.kind} value={doc.kind}>
                  {doc.title}
                </TabsTrigger>
              ))}
            </TabsList>
            {detail.documents.map((doc) => (
              <TabsContent key={doc.kind} value={doc.kind} className="flex flex-col items-end gap-2">
                <pre className="w-full rounded-lg bg-muted p-3 font-sans text-sm leading-relaxed break-keep whitespace-pre-wrap">{doc.text}</pre>
                <CopyButton text={doc.text} />
              </TabsContent>
            ))}
          </Tabs>
        </Section>
      )}

      {detail.inputs.length > 0 && (
        <Section title="판정에 쓴 조건">
          <LabeledList items={detail.inputs} />
        </Section>
      )}

      {detail.obligations.length > 0 && (
        <Section title="확인할 의무">
          <ul className="list-disc pl-5">
            {detail.obligations.map((obligation) => (
              <li key={obligation}>{obligation}</li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
      <div>{children}</div>
    </section>
  )
}

function LabeledList({ items }: { items: LabeledValue[] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
      {items.map(({ label, value }) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="break-keep">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function EvidenceIds({ ids }: { ids: string[] }) {
  if (ids.length === 0) return null
  return (
    <p className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
      근거
      {ids.map((id) => (
        <span key={id} className="rounded bg-muted px-1.5 py-0.5">
          {evidenceIdLabel(id)}
        </span>
      ))}
    </p>
  )
}
