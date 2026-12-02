import { josa } from '@/shared/lib/josa'
import { useState, type FormEvent } from 'react'
import {
  EMPTY_VENDOR_DRAFT,
  hasContract,
  RE_ENTRUSTMENT_HINT,
  RE_ENTRUSTMENT_OPTIONS,
  STORAGE_OPTIONS,
  toVendorDraft,
  useCreateVendor,
  useUpdateVendor,
  validateVendorDraft,
  VENDOR_STATUS_HINT,
  VENDOR_STATUS_OPTIONS,
  vendorPatchBody,
  type ReEntrustment,
  type StorageLocation,
  type Vendor,
  type VendorDraft,
  type VendorStatus,
} from '@/entities/internal-status'
import { saveErrorText } from '@/shared/api/save-error'
import { Button } from '@/shared/ui/button'
import { Field, SaveError, SELECT_CLASS } from '@/shared/ui/form-field'
import { Input } from '@/shared/ui/input'
import { Modal } from '@/shared/ui/modal'

const FORM_ID = 'vendor-edit-form'

interface VendorEditModalProps {
  /** 고칠 수탁사. null이면 새로 추가한다 */
  vendor: Vendor | null
  /** 새로 추가할 때 겹치면 안 되는 이름들 */
  existingNames: readonly string[]
  onClose: () => void
  /** 저장이 끝나면 무엇을 했는지 알린다 */
  onDone: (message: string) => void
}

/** 수탁사 추가·수정. 계약 조건을 바꾸면 다음 검토부터 판정에 반영된다 */
export function VendorEditModal({ vendor, existingNames, onClose, onDone }: VendorEditModalProps) {
  const [draft, setDraft] = useState<VendorDraft>(vendor ? toVendorDraft(vendor) : EMPTY_VENDOR_DRAFT)
  // 한 번 저장을 누른 뒤부터 칸마다 오류를 보여준다
  const [submitted, setSubmitted] = useState(false)
  const create = useCreateVendor()
  const update = useUpdateVendor()
  const saving = create.isPending || update.isPending
  const failed = create.isError ? create.error : update.isError ? update.error : null

  const errors = validateVendorDraft(draft, vendor ? [] : existingNames, vendor ? hasContract(vendor) : false)
  const shown = submitted ? errors : {}
  const unchanged = vendor !== null && Object.keys(vendorPatchBody(vendor, draft)).length === 0

  function set<K extends keyof VendorDraft>(key: K, value: VendorDraft[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }))
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (Object.keys(errors).length > 0 || unchanged) return
    if (vendor) update.mutate({ vendor, draft }, { onSuccess: () => onDone(`${vendor.name}의 내용을 바꿨어요. 다음 검토부터 판정에 반영돼요.`) })
    else create.mutate(draft, { onSuccess: () => onDone(`${josa(draft.name.trim(), '을/를')} 추가했어요.`) })
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={vendor ? '수탁사 수정' : '수탁사 추가'}
      description={vendor ? vendor.name : '개인정보 처리 업무를 맡긴 업체를 추가해요.'}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            취소
          </Button>
          <Button type="submit" form={FORM_ID} disabled={saving || unchanged}>
            {saving ? '저장하는 중…' : vendor ? '저장' : '추가'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-3 text-sm font-semibold">업체</legend>
          {!vendor && (
            <Field id="vendor-name" label="업체 이름" error={shown.name} hint="추가한 뒤에는 이름을 바꿀 수 없어요. 지난 검토가 이 이름으로 업체를 찾기 때문이에요.">
              <Input id="vendor-name" autoFocus autoComplete="off" value={draft.name} onChange={(event) => set('name', event.target.value)} aria-invalid={Boolean(shown.name)} aria-describedby={shown.name ? 'vendor-name-error' : undefined} className="h-9" />
            </Field>
          )}
          <Field id="vendor-service" label="맡긴 업무" error={shown.service}>
            <Input id="vendor-service" autoComplete="off" value={draft.service} onChange={(event) => set('service', event.target.value)} aria-invalid={Boolean(shown.service)} aria-describedby={shown.service ? 'vendor-service-error' : undefined} placeholder="예: 고객센터" className="h-9" />
          </Field>
          <Field id="vendor-items" label="처리 항목" error={shown.dataItems} hint="쉼표로 구분해 적어 주세요. 예: 이름, 연락처, 주문 정보">
            <Input id="vendor-items" autoComplete="off" value={draft.dataItems} onChange={(event) => set('dataItems', event.target.value)} aria-invalid={Boolean(shown.dataItems)} aria-describedby={shown.dataItems ? 'vendor-items-error' : undefined} className="h-9" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="vendor-storage" label="보관 위치" hint="해외라면 국외 이전 여부도 함께 판정해요.">
              <select id="vendor-storage" value={draft.storageLocation} onChange={(event) => set('storageLocation', event.target.value as StorageLocation)} className={SELECT_CLASS}>
                {STORAGE_OPTIONS.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </Field>
            <Field id="vendor-status" label="상태" hint={VENDOR_STATUS_HINT[draft.status]}>
              <select id="vendor-status" value={draft.status} onChange={(event) => set('status', event.target.value as VendorStatus)} className={SELECT_CLASS}>
                {VENDOR_STATUS_OPTIONS.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field id="vendor-disclosed" label="처리방침 공개" hint="처리방침의 위탁 현황표에 이 업체가 올라가 있는지예요. 미공개라면 위탁을 조건부 가능으로 판정해요.">
            <select id="vendor-disclosed" value={draft.disclosed ? 'on' : 'off'} onChange={(event) => set('disclosed', event.target.value === 'on')} className={SELECT_CLASS}>
              <option value="on">공개</option>
              <option value="off">미공개</option>
            </select>
          </Field>
        </fieldset>

        <fieldset className="flex flex-col gap-4 border-t pt-5">
          <legend className="sr-only">위탁 계약 조건</legend>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold">위탁 계약 조건</span>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={draft.hasContract} onChange={(event) => set('hasContract', event.target.checked)} className="size-4 accent-primary" />
              계약을 맺었음
            </label>
          </div>
          {shown.contract && <SaveError message={shown.contract} />}
          {draft.hasContract ? (
            <>
              <Field id="vendor-reentrust" label="재위탁" hint={RE_ENTRUSTMENT_HINT[draft.reEntrustment]}>
                <select id="vendor-reentrust" value={draft.reEntrustment} onChange={(event) => set('reEntrustment', event.target.value as ReEntrustment)} className={SELECT_CLASS}>
                  {RE_ENTRUSTMENT_OPTIONS.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="vendor-overseas" label="국외 이전" hint="불가인데 해외에 보관하면 불가로 판정해요.">
                  <select id="vendor-overseas" value={draft.overseasTransfer ? 'on' : 'off'} onChange={(event) => set('overseasTransfer', event.target.value === 'on')} className={SELECT_CLASS}>
                    <option value="on">허용</option>
                    <option value="off">불가</option>
                  </select>
                </Field>
                <Field id="vendor-ai" label="AI 학습" hint="불가인데 학습에 쓰면 불가로 판정해요.">
                  <select id="vendor-ai" value={draft.aiTraining ? 'on' : 'off'} onChange={(event) => set('aiTraining', event.target.value === 'on')} className={SELECT_CLASS}>
                    <option value="on">허용</option>
                    <option value="off">불가</option>
                  </select>
                </Field>
              </div>
              <Field id="vendor-clause" label="계약 조항 (선택)" error={shown.clauseRef} hint="재위탁 조건이 적힌 조항. 예: 제12조">
                <Input id="vendor-clause" autoComplete="off" value={draft.clauseRef} onChange={(event) => set('clauseRef', event.target.value)} aria-invalid={Boolean(shown.clauseRef)} aria-describedby={shown.clauseRef ? 'vendor-clause-error' : undefined} className="h-9" />
              </Field>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">계약 조건이 없으면 재위탁·국외 이전·AI 학습은 판정할 수 없어요.</p>
          )}
        </fieldset>

        {failed !== null && <SaveError message={saveErrorText(failed)} />}
      </form>
    </Modal>
  )
}
