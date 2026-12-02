import { useState } from 'react'
import { KeyRound, Pencil, UserPlus } from 'lucide-react'
import { ROLE_LABEL, useAccounts, useCurrentUser, type Account } from '@/entities/user'
import { formatDate } from '@/shared/lib/date'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { LoadError } from '@/shared/ui/load-error'
import { PageHeader } from '@/shared/ui/page-header'
import { Skeleton } from '@/shared/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { AccountCreateModal } from './AccountCreateModal'
import { AccountEditModal } from './AccountEditModal'
import { PasswordResetModal } from './PasswordResetModal'
import { RolePermissionTable } from './RolePermissionTable'

type Open = { kind: 'create' } | { kind: 'edit'; id: string } | { kind: 'password'; id: string } | null

/** 관리자용 계정 관리: 목록, 추가, 이름·부서·역할·사용 여부 변경, 비밀번호 초기화 */
export function AccountsPage() {
  const { user, isAdmin } = useCurrentUser()
  const accounts = useAccounts(isAdmin)
  const [open, setOpen] = useState<Open>(null)
  const [notice, setNotice] = useState<string | null>(null)

  if (!isAdmin) {
    return (
      <div className="rounded-xl border border-dashed p-14 text-center">
        <p className="font-medium">관리자만 볼 수 있는 화면이에요</p>
        <p className="mt-1 text-sm text-muted-foreground">계정 관리가 필요하면 관리자에게 요청해 주세요.</p>
      </div>
    )
  }

  const rows = accounts.data ?? []
  // 모달은 사번으로 대상을 찾는다. 목록이 다시 받아져도 최신 값을 보여준다
  const target = open && open.kind !== 'create' ? (rows.find((row) => row.id === open.id) ?? null) : null
  const close = () => setOpen(null)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="계정 관리"
        description="로그인할 수 있는 계정과 역할을 관리해요."
        action={
          <Button onClick={() => { setNotice(null); setOpen({ kind: 'create' }) }} disabled={!accounts.data}>
            <UserPlus data-icon="inline-start" aria-hidden />
            계정 추가
          </Button>
        }
      />

      {notice && (
        <p role="status" className="rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">
          {notice}
        </p>
      )}

      {accounts.isPending && <Skeleton className="h-48 w-full" />}
      {accounts.isError && <LoadError what="계정 목록" onRetry={() => accounts.refetch()} />}
      {accounts.data && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>사번</TableHead>
              <TableHead>이름</TableHead>
              <TableHead>부서</TableHead>
              <TableHead>역할</TableHead>
              <TableHead>상태</TableHead>
              <TableHead>만든 날</TableHead>
              <TableHead className="text-right">관리</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((account) => (
              <AccountRow
                key={account.id}
                account={account}
                isMe={account.id === user.id}
                onEdit={() => { setNotice(null); setOpen({ kind: 'edit', id: account.id }) }}
                onResetPassword={() => { setNotice(null); setOpen({ kind: 'password', id: account.id }) }}
              />
            ))}
          </TableBody>
        </Table>
      )}

      <RolePermissionTable />

      {open?.kind === 'create' && <AccountCreateModal existingIds={rows.map((row) => row.id)} onClose={close} />}
      {open?.kind === 'edit' && target && <AccountEditModal account={target} accounts={rows} meId={user.id} onClose={close} />}
      {open?.kind === 'password' && target && (
        <PasswordResetModal
          account={target}
          onClose={close}
          onDone={(done) => {
            close()
            setNotice(`${done.name} (${done.id})의 비밀번호를 바꿨어요.`)
          }}
        />
      )}
    </div>
  )
}

function AccountRow({ account, isMe, onEdit, onResetPassword }: { account: Account; isMe: boolean; onEdit: () => void; onResetPassword: () => void }) {
  return (
    <TableRow className={account.active ? undefined : 'text-muted-foreground'}>
      <TableCell className="font-medium tabular-nums">{account.id}</TableCell>
      <TableCell>
        {account.name}
        {isMe && (
          <Badge variant="outline" className="ml-2">
            나
          </Badge>
        )}
      </TableCell>
      <TableCell>{account.dept}</TableCell>
      <TableCell>
        <Badge variant={account.role === 'admin' ? 'default' : 'secondary'}>{ROLE_LABEL[account.role]}</Badge>
      </TableCell>
      <TableCell>{account.active ? '사용 중' : <Badge variant="destructive">사용 중지</Badge>}</TableCell>
      <TableCell className="tabular-nums">{formatDate(account.createdAt)}</TableCell>
      <TableCell>
        <div className="flex justify-end gap-1.5">
          <Button variant="outline" size="sm" onClick={onEdit} aria-label={`${account.name} 계정 수정`}>
            <Pencil data-icon="inline-start" aria-hidden />
            수정
          </Button>
          <Button variant="outline" size="sm" onClick={onResetPassword} aria-label={`${account.name} 비밀번호 초기화`}>
            <KeyRound data-icon="inline-start" aria-hidden />
            비밀번호
          </Button>
        </div>
      </TableCell>
    </TableRow>
  )
}
