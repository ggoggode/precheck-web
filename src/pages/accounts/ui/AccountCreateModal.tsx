import { useState, type FormEvent } from 'react'
import { PASSWORD_MIN, ROLE_LABEL, ROLES, useCreateAccount, validateAccountDraft, type AccountDraft, type Role } from '@/entities/user'
import { saveErrorText } from '@/shared/api/save-error'
import { Button } from '@/shared/ui/button'
import { Field, SaveError, SELECT_CLASS } from '@/shared/ui/form-field'
import { Input } from '@/shared/ui/input'
import { Modal } from '@/shared/ui/modal'

const EMPTY: AccountDraft = { employeeNo: '', name: '', dept: '', role: 'manager', password: '' }
const FORM_ID = 'account-create-form'

/** 계정 추가. 열 때마다 빈 입력으로 시작하도록 부모가 열릴 때만 그린다 */
export function AccountCreateModal({ existingIds, onClose }: { existingIds: readonly string[]; onClose: () => void }) {
  const [draft, setDraft] = useState<AccountDraft>(EMPTY)
  // 한 번 저장을 누른 뒤부터 칸마다 오류를 보여준다 (적기도 전에 빨갛게 뜨지 않게)
  const [submitted, setSubmitted] = useState(false)
  const create = useCreateAccount()
  const errors = validateAccountDraft(draft, existingIds)
  const shown = submitted ? errors : {}

  function set<K extends keyof AccountDraft>(key: K, value: AccountDraft[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }))
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (Object.keys(errors).length > 0) return
    create.mutate(draft, { onSuccess: onClose })
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="계정 추가"
      description="추가한 계정은 바로 로그인할 수 있어요. 처음 비밀번호는 본인에게 따로 알려 주세요."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={create.isPending}>
            취소
          </Button>
          <Button type="submit" form={FORM_ID} disabled={create.isPending}>
            {create.isPending ? '추가하는 중…' : '추가'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <Field id="account-employee-no" label="사번" error={shown.employeeNo} hint="영문과 숫자 2~20자로 적어 주세요. 대문자로 저장돼요.">
          <Input
            id="account-employee-no"
            autoFocus
            autoComplete="off"
            value={draft.employeeNo}
            onChange={(event) => set('employeeNo', event.target.value)}
            aria-invalid={Boolean(shown.employeeNo)}
            aria-describedby={shown.employeeNo ? 'account-employee-no-error' : undefined}
            placeholder="예: KK1003"
            className="h-9"
          />
        </Field>
        <Field id="account-name" label="이름" error={shown.name}>
          <Input
            id="account-name"
            autoComplete="off"
            value={draft.name}
            onChange={(event) => set('name', event.target.value)}
            aria-invalid={Boolean(shown.name)}
            aria-describedby={shown.name ? 'account-name-error' : undefined}
            className="h-9"
          />
        </Field>
        <Field id="account-dept" label="부서" error={shown.dept}>
          <Input
            id="account-dept"
            autoComplete="off"
            value={draft.dept}
            onChange={(event) => set('dept', event.target.value)}
            aria-invalid={Boolean(shown.dept)}
            aria-describedby={shown.dept ? 'account-dept-error' : undefined}
            placeholder="예: 개인정보보호팀"
            className="h-9"
          />
        </Field>
        <Field id="account-role" label="역할" hint="관리자는 검토 화면에 더해 계정도 관리할 수 있어요.">
          <select id="account-role" value={draft.role} onChange={(event) => set('role', event.target.value as Role)} className={SELECT_CLASS}>
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABEL[role]}
              </option>
            ))}
          </select>
        </Field>
        <Field id="account-password" label="처음 비밀번호" error={shown.password} hint={`${PASSWORD_MIN}자 이상`}>
          <Input
            id="account-password"
            type="password"
            autoComplete="new-password"
            value={draft.password}
            onChange={(event) => set('password', event.target.value)}
            aria-invalid={Boolean(shown.password)}
            aria-describedby={shown.password ? 'account-password-error' : undefined}
            className="h-9"
          />
        </Field>
        {create.isError && <SaveError message={saveErrorText(create.error)} />}
      </form>
    </Modal>
  )
}
