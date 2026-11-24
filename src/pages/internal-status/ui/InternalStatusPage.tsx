import { PERMISSION_LABEL, useMarketingConsents, usePartners, useVendors, type Permission } from '@/entities/internal-status'
import { cn } from 'cn'
import { Badge } from '@/shared/ui/badge'
import { LoadError } from '@/shared/ui/load-error'
import { PageHeader } from '@/shared/ui/page-header'
import { SectionHeading } from '@/shared/ui/section-heading'
import { Skeleton } from '@/shared/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'

const PERMISSION_CLASS: Record<Permission, string> = {
  allowed: 'bg-emerald-100 text-emerald-800',
  denied: 'bg-red-100 text-red-800',
  unknown: 'bg-slate-200 text-slate-800',
}

const SERVER_HINT = '판정 서버(3번)가 켜져 있는지 확인해 주세요.'
const NUMBER = new Intl.NumberFormat('ko-KR')

function PermissionBadge({ value }: { value: Permission }) {
  return <Badge className={PERMISSION_CLASS[value]}>{PERMISSION_LABEL[value]}</Badge>
}

/** 판정에 쓰이는 사내 현황: 수탁사와 계약 조건, 입점 판매자, 수집 경로별 마케팅 동의 */
export function InternalStatusPage() {
  const vendors = useVendors()
  const partners = usePartners()
  const consents = useMarketingConsents()

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="사내 현황" description="판정할 때 대조하는 수탁사 계약, 입점 판매자, 동의 현황입니다." />

      <section aria-labelledby="vendor-title" className="flex flex-col gap-3">
        <SectionHeading
          id="vendor-title"
          title="수탁사"
          count={vendors.data && `${vendors.data.length}곳`}
          hint={<p>위탁 계약에 적힌 조건입니다. 재위탁·국외 이전·AI 학습 판정이 이 값을 씁니다.</p>}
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
                <TableHead>재수탁 업체</TableHead>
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
                  <TableCell className="whitespace-normal">{vendor.subcontractors.length > 0 ? vendor.subcontractors.join(', ') : <span className="text-muted-foreground">없음</span>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      <div className="grid items-start gap-8 lg:grid-cols-2">
        <section aria-labelledby="partner-title" className="flex flex-col gap-3">
          <SectionHeading id="partner-title" title="입점 판매자" count={partners.data && `${partners.data.length}곳`} hint={<p>주문 정보를 제공받는 판매자입니다. 제3자 제공 판정이 이 값을 씁니다.</p>} />
          {partners.isPending && <Skeleton className="h-32 w-full" />}
          {partners.isError && <LoadError what="입점 판매자 목록" hint={SERVER_HINT} onRetry={() => partners.refetch()} />}
          {partners.data && (
            <ul className="flex flex-col gap-2">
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

        <section aria-labelledby="consent-title" className="flex flex-col gap-3">
          <SectionHeading id="consent-title" title="마케팅 수신 동의" hint={<p>수집 경로마다 마케팅 정보를 보내도 된다는 동의를 받았는지입니다. 광고성 정보 판정이 이 값을 씁니다.</p>} />
          {consents.isPending && <Skeleton className="h-32 w-full" />}
          {consents.isError && <LoadError what="동의 현황" hint={SERVER_HINT} onRetry={() => consents.refetch()} />}
          {consents.data && (
            <ul className="flex flex-col gap-2">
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
      </div>
    </div>
  )
}
