import { Badge } from '@/shared/ui/badge'
import { BINDING_LABEL, type Binding } from '../model/evidence'

const BINDING_CLASS: Record<Binding, string> = {
  mandatory: 'bg-primary text-primary-foreground',
  recommended: 'bg-secondary text-secondary-foreground',
  reference: 'bg-muted text-muted-foreground ring-1 ring-border',
}

/** 근거 구속력 배지 (의무, 권고, 참고) */
export function BindingBadge({ binding }: { binding: Binding }) {
  return <Badge className={BINDING_CLASS[binding]}>{BINDING_LABEL[binding]}</Badge>
}
