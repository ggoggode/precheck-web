import { RotateCcw } from 'lucide-react'
import type { ReviewDocument } from '@/entities/review'
import { editDocument } from '@/entities/review-request'
import { Button } from '@/shared/ui/button'
import { CopyButton } from '@/shared/ui/copy-button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'

interface DocumentEditorProps {
  sessionId: string
  seed: { question: string; createdAt: string }
  /** AI가 만든 초안 */
  documents: ReviewDocument[]
  /** 담당자가 고친 글 (문서 종류 → 글) */
  edited: Record<string, string>
}

/** 회신문을 고친다. 고친 글은 바로 저장된다. 메신저 전송은 없고 담당자가 복사해 직접 보낸다 */
export function DocumentEditor({ sessionId, seed, documents, edited }: DocumentEditorProps) {
  if (documents.length === 0) return <p className="text-sm text-muted-foreground">이 검토에는 만들어진 문서가 없어요.</p>
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted-foreground">고친 내용은 바로 저장돼요. 메신저로 자동 전송되지는 않으니, 복사해서 직접 보내 주세요.</p>
      <Tabs defaultValue={documents[0].kind}>
        <TabsList>
          {documents.map((doc) => (
            <TabsTrigger key={doc.kind} value={doc.kind}>
              {doc.title}
              {edited[doc.kind] !== undefined && <span className="text-xs text-primary">고침</span>}
            </TabsTrigger>
          ))}
        </TabsList>
        {documents.map((doc) => {
          const text = edited[doc.kind] ?? doc.text
          return (
            <TabsContent key={doc.kind} value={doc.kind} className="flex flex-col gap-2">
              <label htmlFor={`doc-${doc.kind}`} className="sr-only">
                {doc.title} 고치기
              </label>
              <textarea
                id={`doc-${doc.kind}`}
                value={text}
                onChange={(event) => editDocument(sessionId, seed, doc.kind, event.target.value)}
                className="min-h-64 w-full rounded-lg border bg-muted/40 p-3 text-sm leading-relaxed outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
              />
              <div className="flex justify-end gap-2">
                {edited[doc.kind] !== undefined && edited[doc.kind] !== doc.text && (
                  <Button variant="ghost" size="sm" onClick={() => editDocument(sessionId, seed, doc.kind, doc.text)}>
                    <RotateCcw aria-hidden />
                    초안으로 되돌리기
                  </Button>
                )}
                <CopyButton text={text} />
              </div>
            </TabsContent>
          )
        })}
      </Tabs>
    </div>
  )
}
