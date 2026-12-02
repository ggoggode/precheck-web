import { Check, Minus } from 'lucide-react'
import { PERMISSIONS, ROLE_LABEL, ROLES } from '@/entities/user'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'

/** 역할별로 할 수 있는 일. 계정에 역할을 줄 때 무엇이 열리는지 알 수 있게 계정 목록 아래에 둔다 */
export function RolePermissionTable() {
  return (
    <section aria-labelledby="role-permission-title" className="flex flex-col gap-3">
      <div>
        <h2 id="role-permission-title" className="font-semibold">
          역할별 권한 범위
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">역할에 따라 할 수 있는 일이 달라요. 사내 현황과 법령, 계정을 바꾸는 일은 관리자만 할 수 있어요.</p>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-32">구분</TableHead>
            <TableHead>할 수 있는 일</TableHead>
            {ROLES.map((role) => (
              <TableHead key={role} className="w-24 text-center">
                {ROLE_LABEL[role]}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {PERMISSIONS.map((permission, index) => (
            <TableRow key={permission.task}>
              {/* 같은 구분이 이어지면 첫 줄에만 적는다 */}
              <TableCell className="font-medium">{PERMISSIONS[index - 1]?.area === permission.area ? '' : permission.area}</TableCell>
              <TableCell>{permission.task}</TableCell>
              {ROLES.map((role) => (
                <TableCell key={role} className="text-center">
                  {permission.allowed[role] ? (
                    <Check className="mx-auto size-4 text-primary" aria-label="가능" />
                  ) : (
                    <Minus className="mx-auto size-4 text-muted-foreground" aria-label="불가" />
                  )}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  )
}
