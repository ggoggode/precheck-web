// 사내 현황 화면 자리. 수탁사, 입점 판매자, 처리방침 공개, 동의 현황이 여기에 들어간다
export function InternalStatusPage() {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">사내 현황</h1>
      <p className="text-muted-foreground">
        판정에 쓰이는 수탁사, 판매자, 동의 현황을 봅니다. (준비 중)
      </p>
    </section>
  )
}
