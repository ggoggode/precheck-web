import { useQuery } from '@tanstack/react-query'
import { fetchMarketingConsents, fetchPartners, fetchVendors } from '../api/internalApi'
import { toConsentChannel, toPartner, toVendor } from '../model/internal'

const keys = {
  all: ['internal'] as const,
  vendors: () => [...keys.all, 'vendors'] as const,
  partners: () => [...keys.all, 'partners'] as const,
  consents: () => [...keys.all, 'consents', '마케팅'] as const,
}

export function useVendors() {
  return useQuery({ queryKey: keys.vendors(), queryFn: ({ signal }) => fetchVendors(signal), select: (rows) => rows.map(toVendor) })
}

export function usePartners() {
  return useQuery({ queryKey: keys.partners(), queryFn: ({ signal }) => fetchPartners(signal), select: (rows) => rows.map(toPartner) })
}

export function useMarketingConsents() {
  return useQuery({
    queryKey: keys.consents(),
    queryFn: ({ signal }) => fetchMarketingConsents(signal),
    select: (dto) => dto.channels.map(toConsentChannel),
  })
}
