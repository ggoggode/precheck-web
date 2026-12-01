import { useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { PERMISSION_LABEL, useMarketingConsents, usePartners, useVendors, type Permission } from '@/entities/internal-status'
import { useCurrentUser } from '@/entities/user'
import { cn } from 'cn'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { LoadError } from '@/shared/ui/load-error'
import { PageHeader } from '@/shared/ui/page-header'
import { SectionHeading } from '@/shared/ui/section-heading'
import { Skeleton } from '@/shared/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { ChangeHistorySection } from './ChangeHistorySection'
import { SubcontractorsModal } from './SubcontractorsModal'
import { VendorEditModal } from './VendorEditModal'

const PERMISSION_CLASS: Record<Permission, string> = {
  allowed: 'bg-emerald-100 text-emerald-800',
  denied: 'bg-red-100 text-red-800',
  unknown: 'bg-slate-200 text-slate-800',
}

const TRIGGER_CLASS = 'px-3 data-active:text-primary after:bg-primary'

const SERVER_HINT = '판정 서버(3번)가 켜져 있는지 확인해 주세요.'
const NUMBER = new Intl.NumberFormat('ko-KR')

function Count({ n }: { n: number | undefined }) {
  if (n === undefined) return null
  return <span className="ml-1 text-xs text-muted-foreground tabular-nums">{n}</span>
}

function PermissionBadge({ value }: { value: Permission }) {
  return <Badge className={PERMISSION_CLASS[value]}>{PERMISSION_LABEL[value]}</Badge>
}

/** 어떤 창이 열려 있는지. 수탁사는 이름으로 기억해, 목록을 다시 받아도 최신 값을 보여준다 */
type Open = { kind: 'create' } | { kind: 'edit'; name: string } | { kind: 'subs'; name: string } | null

/**
 * 판정에 쓰이는 사내 현황. 카테고리(수탁사, 입점 판매자, 마케팅 수신 동의, 변경 이력)를 탭으로 나눠 고른 것만 보여준다.
 * 수탁사와 재수탁사는 관리자만 고친다 (서버도 담당자의 수정 요청을 403으로 막는다). 담당자는 조회만 한다.
 */
export function InternalStatusPage() {
  const { isAdmin } = useCurrentUser()
  const canEdit = isAdmin
  const vendors = useVendors()
  const partners = usePartners()
  const consents = useMarketingConsents()
  const [open, setOpen] = useState<Open>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const rows = vendors.data ?? []
  const target = open && open.kind !== 'create' ? (rows.find((row) => row.name === open.name) ?? null) : null
  const show = (next: Open) => {
    setNotice(null)
    setOpen(next)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={canEdit ? '사내 현황 관리' : '사내 현황'}
        description={
          canEdit
            ? '판정할 때 대조하는 수탁사 계약, 입점 판매자, 동의 현황입니다. 수탁사를 고치면 다음 검토부터 판정에 반영됩니다.'
            : '판정할 때 대조하는 수탁사 계약, 입점 판매자, 동의 현황입니다. 수정이 필요하면 관리자에게 요청해 주세요.'
        }
      />

      {notice && (
        <p role="status" className="rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">
          {notice}
        </p>
      )}

      <Tabs defaultValue="vendors" className="gap-5">
        <TabsList variant="line" aria-label="사내 현황 카테고리" className="w-full justify-start border-b">
          <TabsTrigger value="vendors" className={TRIGGER_CLASS}>
            수탁사 <Count n={vendors.data?.length} />
          </TabsTrigger>
          <TabsTrigger value="partners" className={TRIGGER_CLASS}>
            입점 판매자 <Count n={partners.data?.length} />
          </TabsTrigger>
          <TabsTrigger value="consents" className={TRIGGER_CLASS}>
            마케팅 수신 동의 <Count n={consents.data?.length} />
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger value="changes" className={TRIGGER_CLASS}>
              변경 이력
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="vendors">
          <section aria-labelledby="vendor-title" className="flex flex-col gap-3">
            <SectionHeading
              id="vendor-title"
              title="수탁사"
              count={vendors.data && `${vendors.data.length}곳`}
              hint={<p>위탁 계약에 적힌 조건입니다. 재위탁·국외 이전·AI 학습 판정이 이 값을 씁니다.</p>}
              action={
                canEdit && (
                  <Button size="sm" onClick={() => show({ kind: 'create' })} disabled={!vendors.data}>
                    <Plus data-icon="inline-start" aria-hidden />
                    수탁사 추가
                  </Button>
                )
              }
            />
            {vendors.isPending && <Skeleton className="h-48 w-full" />}
            {vendors.isError && <LoadError what="수탁사 목록" hint={SERVER_HINT} onRetry={() => vendors.refetch()} />}
            {vendors.data && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>업체</TableHead>
                    <TableHead>맡긴 업무</TableHead>
                    <TableHead>보관 위치</TableHead>
                    <TableHead>재위탁</TableHead>
                    <TableHead>국외 이전</TableHead>
                    <TableHead>AI 학습</TableHead>
                    <TableHead>처리방침</TableHead>
                    <TableHead>재수탁 업체</TableHead>
                    {canEdit && <TableHead className="text-right">관리</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vendors.data.map((vendor) => (
                    <TableRow key={vendor.name}>
                      <TableCell className="font-medium">
                        {vendor.name}
                        {vendor.status !== '등록' && (
                          <Badge variant="outline" className="ml-2">
                            {vendor.status}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>{vendor.service}</TableCell>
                      <TableCell>{vendor.storageLocation ?? '-'}</TableCell>
                      <TableCell>{vendor.reEntrustment ?? '-'}</TableCell>
                      <TableCell>
                        <PermissionBadge value={vendor.overseasTransfer} />
                      </TableCell>
                      <TableCell>
                        <PermissionBadge value={vendor.aiTraining} />
                      </TableCell>
                      <TableCell>{vendor.disclosed ? '공개' : <Badge variant="outline">미공개</Badge>}</TableCell>
                      <TableCell className="whitespace-normal">
                        {canEdit ? (
                          <button
                            type="button"
                            onClick={() => show({ kind: 'subs', name: vendor.name })}
                            aria-label={`${vendor.name} 재수탁사 관리`}
                            className="rounded text-left underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                          >
                            {vendor.subcontractors.length > 0 ? vendor.subcontractors.join(', ') : <span className="text-muted-foreground">없음 · 추가</span>}
                          </button>
                        ) : vendor.subcontractors.length > 0 ? (
                          vendor.subcontractors.join(', ')
                        ) : (
                          <span className="text-muted-foreground">없음</span>
                        )}
                      </TableCell>
                      {canEdit && (
                        <TableCell>
                          <div className="flex justify-end">
                            <Button variant="outline" size="sm" onClick={() => show({ kind: 'edit', name: vendor.name })} aria-label={`${vendor.name} 수정`}>
                              <Pencil data-icon="inline-start" aria-hidden />
                              수정
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </section>
        </TabsContent>

        <TabsContent value="partners">
          <section aria-labelledby="partner-title" className="flex flex-col gap-3">
            <SectionHeading id="partner-title" title="입점 판매자" count={partners.data && `${partners.data.length}곳`} hint={<p>주문 정보를 제공받는 판매자입니다. 제3자 제공 판정이 이 값을 씁니다.</p>} />
            {partners.isPending && <Skeleton className="h-32 w-full" />}
            {partners.isError && <LoadError what="입점 판매자 목록" hint={SERVER_HINT} onRetry={() => partners.refetch()} />}
            {partners.data && (
              <ul className="grid gap-2 md:grid-cols-2">
                {partners.data.map((partner) => (
                  <li key={partner.name} className="flex flex-col gap-1 rounded-lg border p-3 text-sm">
                    <span className="font-medium">{partner.name}</span>
                    <span>
                      <span className="text-muted-foreground">제공 항목</span> {partner.providedItems.join(', ')}
                    </span>
                    <span>
                      <span className="text-muted-foreground">제공 목적</span> {partner.purposes.join(', ')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </TabsContent>

        <TabsContent value="consents">
          <section aria-labelledby="consent-title" className="flex flex-col gap-3">
            <SectionHeading id="consent-title" title="마케팅 수신 동의" hint={<p>수집 경로마다 마케팅 정보를 보내도 된다는 동의를 받았는지입니다. 광고성 정보 판정이 이 값을 씁니다.</p>} />
            {consents.isPending && <Skeleton className="h-32 w-full" />}
            {consents.isError && <LoadError what="동의 현황" hint={SERVER_HINT} onRetry={() => consents.refetch()} />}
            {consents.data && (
              <ul className="grid gap-2 md:grid-cols-2">
                {consents.data.map((channel) => (
                  <li key={channel.channel} className={cn('flex flex-col gap-1 rounded-lg border p-3 text-sm', !channel.consented && 'border-red-200')}>
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-medium">{channel.channel}</span>
                      <Badge className={channel.consented ? PERMISSION_CLASS.allowed : PERMISSION_CLASS.denied}>{channel.consented ? '동의 받음' : '동의 없음'}</Badge>
                    </span>
                    {channel.customerCount !== null && <span className="text-muted-foreground">고객 {NUMBER.format(channel.customerCount)}명</span>}
                    {channel.marketingChannels.length > 0 && <span>보낼 수 있는 채널: {channel.marketingChannels.join(', ')}</span>}
                    {channel.since && <span className="text-xs text-muted-foreground">{channel.since}부터</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="changes">
            <ChangeHistorySection />
          </TabsContent>
        )}
      </Tabs>

      {canEdit && open?.kind === 'create' && (
        <VendorEditModal vendor={null} existingNames={rows.map((row) => row.name)} onClose={() => setOpen(null)} onDone={(message) => { setOpen(null); setNotice(message) }} />
      )}
      {canEdit && open?.kind === 'edit' && target && (
        <VendorEditModal vendor={target} existingNames={[]} onClose={() => setOpen(null)} onDone={(message) => { setOpen(null); setNotice(message) }} />
      )}
      {canEdit && open?.kind === 'subs' && target && <SubcontractorsModal vendor={target} onClose={() => setOpen(null)} />}
    </div>
  )
}
