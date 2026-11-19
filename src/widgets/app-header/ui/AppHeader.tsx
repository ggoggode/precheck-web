import { Link } from '@tanstack/react-router'

const TABS = [
  { to: '/', label: '점검' },
  { to: '/history', label: '이력' },
  { to: '/internal', label: '사내 현황' },
] as const

// 라우터가 현재 주소의 링크에 data-status="active"를 붙인다. 선택된 탭 모양은 그 속성으로 잡는다
const TAB_CLASS = [
  'border-b-2 border-transparent px-1 py-3 text-sm font-medium text-muted-foreground transition-colors',
  'hover:text-foreground',
  'data-[status=active]:border-primary data-[status=active]:text-foreground',
].join(' ')

export function AppHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-5xl items-center gap-8 px-6">
        <span className="text-base font-semibold">PreCheck</span>
        <nav aria-label="주 메뉴" className="flex gap-6">
          {TABS.map((tab) => (
            <Link
              key={tab.to}
              to={tab.to}
              className={TAB_CLASS}
              // '/'는 모든 주소의 앞부분이라, 정확히 일치할 때만 선택된 것으로 본다
              activeOptions={{ exact: tab.to === '/' }}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}
