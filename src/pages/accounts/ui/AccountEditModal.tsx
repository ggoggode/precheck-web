import { useState, type FormEvent } from 'react'
import { accountChangeBlock, ROLE_LABEL, ROLES, useUpdateAccount, validateAccountProfile, type Account, type AccountChange, type Role } from '@/entities/user'
import { saveErrorText } from '@/shared/api/save-error'
import { Button } from '@/shared/ui/button'
import { Field, SaveError, SELECT_CLASS } from '@/shared/ui/form-field'
import { Input } from '@/shared/ui/input'
import { Modal } from '@/shared/ui/modal'

const FORM_ID = 'account-edit-form'

interface AccountEditModalProps {
  account: Account
  /** 마지막 관리자 규칙을 미리 확인하는 데 쓴다 */
  accounts: readonly Account[]
  meId: string
  onClose: () => void
}

/** 이름·부서·역할·사용 여부 변경. 사번은 바꿀 수 없다 */
export function AccountEditModal({ account, accounts, meId, onClose }: AccountEditModalProps) {
  const [name, setName] = useState(account.name)
  const [dept, setDept] = useState(account.dept)
  const [role, setRole] = useState<Role>(account.role)
  const [active, setActive] = useState(account.active)
  const update = useUpdateAccount(meId)

  const errors = validateAccountProfile(name, dept)
  const block = accountChangeBlock(accounts, account, meId, { role, active })
  // 바뀐 값만 보낸다
  const change: AccountChange = {
    ...(name.trim() !== account.name ? { name: name.trim() } : {}),
    ...(dept.trim() !== account.dept ? { dept: dept.trim() } : {}),
    ...(role !== account.role ? { role } : {}),
    ...(active !== account.active ? { active } : {}),
  }
  const changed = Object.keys(change).length > 0
  const invalid = Object.keys(errors).length > 0 || block !== null

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!changed || invalid) return
    update.mutate({ id: account.id, change }, { onSuccess: onClose })
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="계정 수정"
      description={`사번 ${account.id}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={update.isPending}>
            취소
          </Button>
          <Button type="submit" form={FORM_ID} disabled={update.isPending || !changed || invalid}>
            {update.isPending ? '저장하는 중…' : '저장'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <Field id="edit-name" label="이름" error={errors.name}>
          <Input id="edit-name" autoComplete="off" value={name} onChange={(event) => setName(event.target.value)} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'edit-name-error' : undefined} className="h-9" />
        </Field>
        <Field id="edit-dept" label="부서" error={errors.dept}>
          <Input id="edit-dept" autoComplete="off" value={dept} onChange={(event) => setDept(event.target.value)} aria-invalid={Boolean(errors.dept)} aria-describedby={errors.dept ? 'edit-dept-error' : undefined} className="h-9" />
        </Field>
        <Field id="edit-role" label="역할">
          <select id="edit-role" value={role} onChange={(event) => setRole(event.target.value as Role)} className={SELECT_CLASS}>
            {ROLES.map((item) => (
              <option key={item} value={item}>
                {ROLE_LABEL[item]}
              </option>
            ))}
          </select>
        </Field>
        <Field id="edit-active" label="사용 여부" hint="사용 중지하면 바로 로그아웃되고 다시 로그인할 수 없어요. 검토 기록은 그대로 남아요.">
          <select id="edit-active" value={active ? 'on' : 'off'} onChange={(event) => setActive(event.target.value === 'on')} className={SELECT_CLASS}>
            <option value="on">사용 중</option>
            <option value="off">사용 중지</option>
          </select>
        </Field>
        {block && <SaveError message={block} />}
        {update.isError && <SaveError message={saveErrorText(update.error)} />}
      </form>
    </Modal>
  )
}
