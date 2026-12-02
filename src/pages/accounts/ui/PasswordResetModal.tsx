import { useState, type FormEvent } from 'react'
import { PASSWORD_MIN, passwordError, useResetAccountPassword, type Account } from '@/entities/user'
import { saveErrorText } from '@/shared/api/save-error'
import { Button } from '@/shared/ui/button'
import { Field, SaveError } from '@/shared/ui/form-field'
import { Input } from '@/shared/ui/input'
import { Modal } from '@/shared/ui/modal'

const FORM_ID = 'account-password-form'

/** 관리자가 계정의 비밀번호를 새로 정한다. 끝나면 onDone에 누구의 비밀번호를 바꿨는지 알린다 */
export function PasswordResetModal({ account, onClose, onDone }: { account: Account; onClose: () => void; onDone: (account: Account) => void }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const reset = useResetAccountPassword()

  const lengthError = passwordError(password)
  const confirmError = password !== confirm ? '두 비밀번호가 서로 달라요. 다시 확인해 주세요.' : null

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (lengthError || confirmError) return
    reset.mutate({ id: account.id, password }, { onSuccess: () => onDone(account) })
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="비밀번호 초기화"
      description={`${account.name} (${account.id})의 비밀번호를 새로 정해요. 새 비밀번호는 본인에게 따로 알려 주세요.`}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={reset.isPending}>
            취소
          </Button>
          <Button type="submit" form={FORM_ID} disabled={reset.isPending}>
            {reset.isPending ? '바꾸는 중…' : '비밀번호 바꾸기'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <Field id="reset-password" label="새 비밀번호" error={submitted ? lengthError : null} hint={`${PASSWORD_MIN}자 이상`}>
          <Input
            id="reset-password"
            type="password"
            autoFocus
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={submitted && Boolean(lengthError)}
            aria-describedby={submitted && lengthError ? 'reset-password-error' : undefined}
            className="h-9"
          />
        </Field>
        <Field id="reset-confirm" label="새 비밀번호 확인" error={submitted ? confirmError : null}>
          <Input
            id="reset-confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            aria-invalid={submitted && Boolean(confirmError)}
            aria-describedby={submitted && confirmError ? 'reset-confirm-error' : undefined}
            className="h-9"
          />
        </Field>
        {reset.isError && <SaveError message={saveErrorText(reset.error)} />}
      </form>
    </Modal>
  )
}
