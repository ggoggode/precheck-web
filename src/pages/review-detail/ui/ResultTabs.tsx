import type { ReactNode } from 'react'
import { ArrowRight, TriangleAlert } from 'lucide-react'
import { BINDING_LABEL, BindingBadge, EvidenceCard, useEvidences, type Binding, type EvidenceLoad } from '@/entities/knowledge-base'
import { evidenceIdLabel, evidenceIdsOf, VerdictBadge, type LabeledValue, type ReviewDetail } from '@/entities/review'
import { DocumentEditor } from '@/features/edit-document'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'

interface ResultTabsProps {
  sessionId: string
  detail: ReviewDetail
  seed: { question: string; createdAt: string }
  edited: Record<string, string>
  /** 담당자만 회신문을 보고 고친다. 직원은 완료된 뒤 회신으로 받는다 */
  canEdit: boolean
}

const TRIGGER_CLASS = 'px-3 data-active:text-primary after:bg-primary'

/** 결과를 가로 목차로 나눠 고른 것만 보여준다: 쟁점별 판정, 회신문, 근거, 확정 조건. 해야 할 일(진행 조건)은 탭 위 카드에 있다 */
export function ResultTabs({ sessionId, detail, seed, edited, canEdit }: ResultTabsProps) {
  const evidenceIds = evidenceIdsOf(detail)
  const evidences = useEvidences(evidenceIds)
  const titleOf = (id: string) => evidences.find((load) => load.id === id)?.evidence?.title ?? evidenceIdLabel(id)

  return (
    <Tabs defaultValue="verdict" className="gap-4">
      <TabsList variant="line" className="w-full justify-start border-b">
        <TabsTrigger value="verdict" className={TRIGGER_CLASS}>
          쟁점별 판정 <Count n={detail.issues.length} />
        </TabsTrigger>
        {canEdit && detail.documents.length > 0 && (
          <TabsTrigger value="documents" className={TRIGGER_CLASS}>
            회신문 <Count n={detail.documents.length} />
          </TabsTrigger>
        )}
        {evidenceIds.length > 0 && (
          <TabsTrigger value="evidence" className={TRIGGER_CLASS}>
            근거 <Count n={evidenceIds.length} />
          </TabsTrigger>
        )}
        <TabsTrigger value="inputs" className={TRIGGER_CLASS}>
          확정 조건
        </TabsTrigger>
      </TabsList>

      <TabsContent value="verdict">
        <VerdictTab detail={detail} titleOf={titleOf} />
      </TabsContent>
      <TabsContent value="documents">
        <DocumentEditor sessionId={sessionId} seed={seed} documents={detail.documents} edited={edited} />
      </TabsContent>
      <TabsContent value="evidence">
        <EvidenceTab loads={evidences} />
      </TabsContent>
      <TabsContent value="inputs" className="flex flex-col gap-5">
        <Block title="판정에 쓴 조건">{detail.inputs.length > 0 ? <LabeledList items={detail.inputs} /> : <p className="text-muted-foreground">기록된 조건이 없어요.</p>}</Block>
        {detail.obligations.length > 0 && (
          <Block title="확인할 의무">
            <ul className="list-disc pl-5">
              {detail.obligations.map((obligation) => (
                <li key={obligation}>{obligation}</li>
              ))}
            </ul>
          </Block>
        )}
      </TabsContent>
    </Tabs>
  )
}

function Count({ n }: { n: number }) {
  return <span className="text-xs text-muted-foreground tabular-nums">{n}</span>
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
      <div>{children}</div>
    </section>
  )
}

function LabeledList({ items }: { items: LabeledValue[] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
      {items.map(({ label, value }) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function EvidenceRefs({ ids, titleOf }: { ids: string[]; titleOf: (id: string) => string }) {
  if (ids.length === 0) return null
  return (
    <p className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
      근거
      {ids.map((id) => (
        <span key={id} className="rounded bg-muted px-1.5 py-0.5">
          {titleOf(id)}
        </span>
      ))}
    </p>
  )
}

function VerdictTab({ detail, titleOf }: { detail: ReviewDetail; titleOf: (id: string) => string }) {
  const { entry } = detail
  if (entry.outcome.kind === 'need-info') {
    return (
      <div className="flex flex-col gap-2 rounded-lg bg-muted p-4">
        <p className="font-medium">판정하려면 정보가 조금 더 필요해요</p>
        <p className="text-sm">{entry.outcome.question ?? '정보가 부족해 아직 판정하지 못했어요.'}</p>
        {detail.missing.length > 0 && <p className="text-xs text-muted-foreground">확인할 항목: {detail.missing.join(', ')}</p>}
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      {detail.missing.length > 0 && (
        <p role="note" className="flex items-start gap-1.5 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            <strong className="font-medium">확인하지 못한 조건: {detail.missing.join(', ')}</strong>
            <br />이 조건은 확인되지 않은 채로 판정했어요. 확인되면 다시 검토해 주세요.
          </span>
        </p>
      )}
      {detail.warnings.length > 0 && (
        <ul className="flex flex-col gap-1 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          {detail.warnings.map((warning) => (
            <li key={warning} className="flex gap-1.5">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              {warning}
            </li>
          ))}
        </ul>
      )}
      <ul className="flex flex-col gap-3">
        {detail.issues.map((issue) => (
          <li key={issue.issue} className="flex flex-col gap-2 rounded-xl border p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold">{issue.issue}</h3>
              {issue.verdict && <VerdictBadge verdict={issue.verdict} />}
            </div>
            {issue.reason && <p className="leading-relaxed">{issue.reason}</p>}
            {issue.internal.length > 0 && (
              <div className="rounded-lg bg-muted p-3 text-sm">
                <p className="mb-1 text-xs font-medium text-muted-foreground">사내 현황</p>
                <LabeledList items={issue.internal} />
              </div>
            )}
            <EvidenceRefs ids={issue.evidenceIds} titleOf={titleOf} />
          </li>
        ))}
      </ul>
      {detail.branches.length > 0 && (
        <Block title="조건에 따라 이렇게 달라져요">
          <ul className="flex flex-col gap-2">
            {detail.branches.map((branch) => (
              <li key={branch.condition} className="flex flex-wrap items-center gap-2 rounded-lg border p-3 text-sm">
                <span>{branch.condition}</span>
                <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
                {branch.verdict && <VerdictBadge verdict={branch.verdict} />}
                {branch.note && <span className="text-muted-foreground">{branch.note}</span>}
              </li>
            ))}
          </ul>
        </Block>
      )}
    </div>
  )
}

const LEGEND: Array<{ binding: Binding; text: string }> = [
  { binding: 'mandatory', text: '법령·시행령·고시' },
  { binding: 'recommended', text: '안내서' },
  { binding: 'reference', text: '질의응답·결정례·판례' },
]

function EvidenceTab({ loads }: { loads: EvidenceLoad[] }) {
  return (
    <div className="flex flex-col gap-3">
      <ul aria-label="근거 구속력" className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        {LEGEND.map(({ binding, text }) => (
          <li key={binding} className="flex items-center gap-1.5">
            <BindingBadge binding={binding} />
            <span className="sr-only">{BINDING_LABEL[binding]}:</span>
            {text}
          </li>
        ))}
      </ul>
      <ul className="flex flex-col gap-2">
        {loads.map((load) => (
          <li key={load.id}>
            <EvidenceCard load={load} missingLabel={evidenceIdLabel(load.id)} />
          </li>
        ))}
      </ul>
    </div>
  )
}
