import { getJson } from '@/shared/api/http'
import { env } from '@/shared/config/env'

/** kb의 근거 한 조각 (GET /kb/chunks/{id}) */
export interface ChunkDto {
  chunk_id: string
  text: string
  source_type: string
  source_title: string
  law_area?: string | null
  article?: string | null
  section_path?: string | null
  effective_date?: string | null
  published_date?: string | null
  decision_date?: string | null
  /** current, pending, superseded, repealed */
  status: string
  /** 항상 비어 온다. 원문 링크는 만들지 않는다 */
  url?: string | null
}

/** kb 문서 한 판. 같은 문서의 판은 document_id의 @ 앞부분이 같다 ("GUIDE_UNIFIED@v2025-07") */
export interface DocumentDto {
  document_id: string
  title: string
  source_type: string
  law_area: string
  version: string
  /** "2025-07-01". 시행 예정 문서는 시행일 */
  published_date: string
  status: string
}

/** kb 문서 목록 (GET /kb/documents) */
export function fetchDocuments(signal?: AbortSignal): Promise<DocumentDto[]> {
  return getJson<DocumentDto[]>(env.kbApiUrl, '/kb/documents', undefined, signal)
}

export function fetchChunk(chunkId: string, signal?: AbortSignal): Promise<ChunkDto> {
  return getJson<ChunkDto>(env.kbApiUrl, `/kb/chunks/${encodeURIComponent(chunkId)}`, undefined, signal)
}
