// 점검 화면 자리. 질문 입력, 되묻기, 판정 결과가 여기에 들어간다
export function PrecheckPage() {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">점검</h1>
      <p className="text-muted-foreground">
        개인정보 처리에 대해 질문하면 판정과 해야 할 일을 알려 줍니다. (준비 중)
      </p>
    </section>
  )
}
