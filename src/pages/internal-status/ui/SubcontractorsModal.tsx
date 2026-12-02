import { josa } from '@/shared/lib/josa'
import { useState, type FormEvent } from 'react'
import {
  EMPTY_SUBCONTRACTOR_DRAFT,
  STORAGE_OPTIONS,
  subcontractorPatchBody,
  toSubcontractorDraft,
  useAddSubcontractor,
  useRemoveSubcontractor,
  useUpdateSubcontractor,
  validateSubcontractorDraft,
  type StorageLocation,
  type Subcontractor,
  type SubcontractorDraft,
  type Vendor,
} from '@/entities/internal-status'
import { saveErrorText } from '@/shared/api/save-error'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Field, SaveError, SELECT_CLASS } from '@/shared/ui/form-field'
import { Input } from '@/shared/ui/input'
import { Modal } from '@/shared/ui/modal'

/** 무엇을 적는 중인지. 재수탁사 이름이면 그 업체를 고치는 중 */
type Editing = { kind: 'add' } | { kind: 'edit'; name: string } | null

/** 한 수탁사의 재수탁사 목록. 추가·수정·삭제한다 */
export function SubcontractorsModal({ vendor, onClose }: { vendor: Vendor; onClose: () => void }) {
  const [editing, setEditing] = useState<Editing>(null)
  // 삭제는 한 번 더 눌러야 실행된다. 확인을 기다리는 업체 이름
  const [confirming, setConfirming] = useState<string | null>(null)
  const remove = useRemoveSubcontractor(vendor.name)
  const subs = vendor.subcontractorDetails
  const target = editing?.kind === 'edit' ? (subs.find((sub) => sub.name === editing.name) ?? null) : null

  return (
    <Modal
      open
      onClose={onClose}
      title="재수탁사"
      description={`${josa(vendor.name, '이/가')} 업무를 다시 맡긴 업체예요. 재위탁·국외 이전 판정에 쓰여요.`}
      footer={
        <Button variant="outline" onClick={onClose}>
          닫기
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        {subs.length === 0 && editing === null && <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">등록된 재수탁사가 없어요.</p>}

        {subs.length > 0 && (
          <ul className="flex flex-col gap-2">
            {subs.map((sub) => (
              <li key={sub.name} className="flex flex-col gap-2 rounded-lg border p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{sub.name}</span>
                  <Badge variant={sub.storageLocation === '해외' ? 'destructive' : 'secondary'}>{sub.storageLocation} 보관</Badge>
                  <Badge variant="outline">{sub.consentedAt ? `${sub.consentedAt} 동의` : '동의 전'}</Badge>
                  <Badge variant="outline">처리방침 {sub.disclosed ? '공개' : '미공개'}</Badge>
                </div>
                <span className="text-muted-foreground">{sub.service}</span>
                <div className="flex gap-1.5">
                  <Button variant="outline" size="sm" onClick={() => { setConfirming(null); setEditing({ kind: 'edit', name: sub.name }) }}>
                    수정
                  </Button>
                  {confirming === sub.name ? (
                    <>
                      <Button variant="destructive" size="sm" disabled={remove.isPending} onClick={() => remove.mutate(sub.name, { onSuccess: () => { setConfirming(null); setEditing(null) } })}>
                        {remove.isPending ? '삭제하는 중…' : '정말 삭제'}
                      </Button>
                      <Button variant="ghost" size="sm" disabled={remove.isPending} onClick={() => setConfirming(null)}>
                        취소
                      </Button>
                    </>
                  ) : (
                    <Button variant="ghost" size="sm" onClick={() => { remove.reset(); setConfirming(sub.name) }}>
                      삭제
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {remove.isError && <SaveError message={saveErrorText(remove.error)} />}

        {editing === null ? (
          <Button variant="outline" className="self-start" onClick={() => setEditing({ kind: 'add' })}>
            재수탁사 추가
          </Button>
        ) : (
          // 대상이 바뀌면 입력 칸을 새로 채운다
          <SubcontractorForm
            key={editing.kind === 'edit' ? editing.name : 'add'}
            vendorName={vendor.name}
            sub={target}
            existingNames={subs.map((sub) => sub.name)}
            onClose={() => setEditing(null)}
          />
        )}
      </div>
    </Modal>
  )
}

interface SubcontractorFormProps {
  vendorName: string
  /** 고칠 재수탁사. null이면 새로 추가한다 */
  sub: Subcontractor | null
  existingNames: readonly string[]
  onClose: () => void
}

function SubcontractorForm({ vendorName, sub, existingNames, onClose }: SubcontractorFormProps) {
  const [draft, setDraft] = useState<SubcontractorDraft>(sub ? toSubcontractorDraft(sub) : EMPTY_SUBCONTRACTOR_DRAFT)
  const [submitted, setSubmitted] = useState(false)
  const add = useAddSubcontractor(vendorName)
  const update = useUpdateSubcontractor(vendorName)
  const saving = add.isPending || update.isPending
  const failed = add.isError ? add.error : update.isError ? update.error : null

  const errors = validateSubcontractorDraft(draft, sub ? [] : existingNames)
  const shown = submitted ? errors : {}
  const unchanged = sub !== null && Object.keys(subcontractorPatchBody(sub, draft)).length === 0

  function set<K extends keyof SubcontractorDraft>(key: K, value: SubcontractorDraft[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }))
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (Object.keys(errors).length > 0 || unchanged) return
    if (sub) update.mutate({ sub, draft }, { onSuccess: onClose })
    else add.mutate(draft, { onSuccess: onClose })
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-lg border bg-muted/40 p-4" noValidate>
      <span className="text-sm font-semibold">{sub ? `${sub.name} 수정` : '재수탁사 추가'}</span>
      {!sub && (
        <Field id="sub-name" label="업체 이름" error={shown.name}>
          <Input id="sub-name" autoFocus autoComplete="off" value={draft.name} onChange={(event) => set('name', event.target.value)} aria-invalid={Boolean(shown.name)} aria-describedby={shown.name ? 'sub-name-error' : undefined} className="h-9 bg-card" />
        </Field>
      )}
      <Field id="sub-service" label="맡긴 업무" error={shown.service}>
        <Input id="sub-service" autoComplete="off" value={draft.service} onChange={(event) => set('service', event.target.value)} aria-invalid={Boolean(shown.service)} aria-describedby={shown.service ? 'sub-service-error' : undefined} placeholder="예: 상담 내용 AI 요약" className="h-9 bg-card" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="sub-storage" label="보관 위치" hint="해외에 보관하는데 계약상 국외 이전이 불가라면 불가로 판정해요.">
          <select id="sub-storage" value={draft.storageLocation} onChange={(event) => set('storageLocation', event.target.value as StorageLocation)} className={`${SELECT_CLASS} bg-card`}>
            {STORAGE_OPTIONS.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </Field>
        <Field id="sub-consented" label="당사 동의일 (선택)" error={shown.consentedAt} hint="비워 두면 동의 전으로 봐요.">
          <Input id="sub-consented" type="date" value={draft.consentedAt} onChange={(event) => set('consentedAt', event.target.value)} aria-invalid={Boolean(shown.consentedAt)} aria-describedby={shown.consentedAt ? 'sub-consented-error' : undefined} className="h-9 bg-card" />
        </Field>
      </div>
      <Field id="sub-disclosed" label="처리방침 공개" hint="같은 재수탁사를 쓰는 다른 수탁사에도 함께 적용돼요.">
        <select id="sub-disclosed" value={draft.disclosed ? 'on' : 'off'} onChange={(event) => set('disclosed', event.target.value === 'on')} className={`${SELECT_CLASS} bg-card`}>
          <option value="on">공개</option>
          <option value="off">미공개</option>
        </select>
      </Field>
      {failed !== null && <SaveError message={saveErrorText(failed)} />}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
          취소
        </Button>
        <Button type="submit" disabled={saving || unchanged}>
          {saving ? '저장하는 중…' : sub ? '저장' : '추가'}
        </Button>
      </div>
    </form>
  )
}
