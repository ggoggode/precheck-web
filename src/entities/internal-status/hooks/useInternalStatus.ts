import { useQuery } from '@tanstack/react-query'
import { fetchMarketingConsents, fetchPartners, fetchVendors } from '../api/internalApi'
import { toConsentChannel, toPartner, toVendor } from '../model/internal'

export const internalKeys = {
  all: ['internal'] as const,
  vendors: () => [...internalKeys.all, 'vendors'] as const,
  partners: () => [...internalKeys.all, 'partners'] as const,
  consents: () => [...internalKeys.all, 'consents', '마케팅'] as const,
  changes: (limit: number) => [...internalKeys.all, 'changes', limit] as const,
}

export function useVendors() {
  return useQuery({ queryKey: internalKeys.vendors(), queryFn: ({ signal }) => fetchVendors(signal), select: (rows) => rows.map(toVendor) })
}

export function usePartners() {
  return useQuery({ queryKey: internalKeys.partners(), queryFn: ({ signal }) => fetchPartners(signal), select: (rows) => rows.map(toPartner) })
}

export function useMarketingConsents() {
  return useQuery({
    queryKey: internalKeys.consents(),
    queryFn: ({ signal }) => fetchMarketingConsents(signal),
    select: (dto) => dto.channels.map(toConsentChannel),
  })
}
