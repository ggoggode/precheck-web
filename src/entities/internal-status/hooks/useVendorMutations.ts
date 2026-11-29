import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteSubcontractor, fetchInternalChanges, patchSubcontractor, patchVendor, postSubcontractor, postVendor } from '../api/internalApi'
import type { Subcontractor, Vendor } from '../model/internal'
import {
  subcontractorCreateBody,
  subcontractorPatchBody,
  toInternalChange,
  vendorCreateBody,
  vendorPatchBody,
  type SubcontractorDraft,
  type VendorDraft,
} from '../model/vendorEdit'
import { internalKeys } from './useInternalStatus'

/** 사내 현황을 고친 뒤 수탁사 목록과 변경 이력을 다시 받는다 (대시보드의 사내 현황도 같은 목록을 쓴다) */
function useRefreshInternal() {
  const client = useQueryClient()
  return () => client.invalidateQueries({ queryKey: internalKeys.all })
}

export function useCreateVendor() {
  const refresh = useRefreshInternal()
  return useMutation({
    mutationFn: async (draft: VendorDraft) => {
      await postVendor(vendorCreateBody(draft))
      await refresh()
    },
  })
}

/** 바뀐 값만 보낸다. 바뀐 것이 없으면 서버를 부르지 않는다 */
export function useUpdateVendor() {
  const refresh = useRefreshInternal()
  return useMutation({
    mutationFn: async ({ vendor, draft }: { vendor: Vendor; draft: VendorDraft }) => {
      const body = vendorPatchBody(vendor, draft)
      if (Object.keys(body).length === 0) return
      await patchVendor(vendor.name, body)
      await refresh()
    },
  })
}

export function useAddSubcontractor(vendorName: string) {
  const refresh = useRefreshInternal()
  return useMutation({
    mutationFn: async (draft: SubcontractorDraft) => {
      await postSubcontractor(vendorName, subcontractorCreateBody(draft))
      await refresh()
    },
  })
}

export function useUpdateSubcontractor(vendorName: string) {
  const refresh = useRefreshInternal()
  return useMutation({
    mutationFn: async ({ sub, draft }: { sub: Subcontractor; draft: SubcontractorDraft }) => {
      const body = subcontractorPatchBody(sub, draft)
      if (Object.keys(body).length === 0) return
      await patchSubcontractor(vendorName, sub.name, body)
      await refresh()
    },
  })
}

export function useRemoveSubcontractor(vendorName: string) {
  const refresh = useRefreshInternal()
  return useMutation({
    mutationFn: async (subName: string) => {
      await deleteSubcontractor(vendorName, subName)
      await refresh()
    },
  })
}

/** 사내 현황 변경 이력, 최신순 (관리자만). enabled가 false면 부르지 않는다 */
export function useInternalChanges(enabled: boolean, limit = 30) {
  return useQuery({
    queryKey: internalKeys.changes(limit),
    queryFn: ({ signal }) => fetchInternalChanges(limit, signal),
    select: (rows) => rows.map(toInternalChange),
    enabled,
  })
}
