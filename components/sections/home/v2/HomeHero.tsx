import Image from 'next/image';
import ActionLink from '@/components/ui/ActionLink';

// ① 히어로 — 슬라이드 없이 한 문장 + 버튼 3개. 숫자는 확인된 '누적 참가자 4만명+'만.
export default function HomeHero({ nextEventHref }: { nextEventHref: string }) {
  return (
    <section className="relative isolate flex min-h-[calc(100svh-64px)] items-end overflow-hidden md:min-h-[640px] md:items-center">
      <Image
        src="/images/events/gangwon-fest-2023/01.webp"
        alt="행사장 잔디밭에서 골든 리트리버를 안아 주는 보호자들"
        fill
        priority
        sizes="100vw"
        className="-z-10 object-cover object-[60%_40%]"
      />
      {/* 글자 가독성용 그라데이션: 모바일은 아래, 데스크톱은 왼쪽만 어둡게 */}
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/75 via-black/35 to-black/0 md:bg-linear-to-r md:from-black/65 md:via-black/30 md:to-black/0" />

      <div className="mx-auto w-full max-w-(--content-max) px-5 pt-24 pb-12 md:px-10 md:py-24 lg:px-15">
        <p className="mb-4 text-sm font-bold text-white/90">사단법인 강원도반려동물협회 GWAA</p>
        <h1 className="font-heading text-hero leading-[1.12] font-black tracking-[-0.035em] text-balance text-white">
          반려동물과 함께하는
          <br />
          강원도를 만들어요
        </h1>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-pretty text-white/90 md:text-lg">
          행사를 열고, 반려동물과 갈 수 있는 곳을 찾고, 회원가로 쓸 수 있는 곳을 늘려 가요. 2021년부터 누적 참가자 4만명+가 함께했어요.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <ActionLink href="/mateship#join">멤버십 가입하기</ActionLink>
          <ActionLink href={nextEventHref} variant="light">다음 행사 보기</ActionLink>
          <ActionLink href="/travel" variant="ghost-light">반려 여행 코스</ActionLink>
        </div>
      </div>
    </section>
  );
}
