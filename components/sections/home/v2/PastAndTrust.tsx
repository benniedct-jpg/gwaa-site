import Image from 'next/image';
import Link from 'next/link';
import { BadgeCheck, PawPrint, Users } from 'lucide-react';
import { Section, SectionHeader } from '@/components/ui/Section';
import ActionLink from '@/components/ui/ActionLink';

// 행사 DB 대표 이미지는 대부분 글자 포스터라 홈에서는 난잡해 보인다 → 협회가 찍은 현장 사진을 골라 고정.
// (행사명은 _행사_슬러그_매핑표.md 기준. 사진을 바꿀 땐 같은 사진이 히어로·여행 코스와 겹치지 않게)
const MOMENTS = [
  // 앞 두 장은 관람객이 붐비는 현장 컷 — 행사별 인원 숫자 대신 사진으로 규모를 보여준다 (2026-12-05)
  { src: '/images/events/gapyeong-2025/09.webp',     title: '가평 활짝펫', year: 2025, alt: '어질리티 경기장을 빙 둘러선 관람객' },
  { src: '/images/events/wonju-2025/09.webp',        title: '원주 애니멀대학교', year: 2025, alt: '어질리티 시연을 지켜보는 관람객' },
  { src: '/images/events/gangwon-fest-2023/03.webp', title: '강릉 올림펫', year: 2023, alt: '보호자를 올려다보는 스패니얼' },
  { src: '/images/events/playground-2024/26.webp',   title: '원주 이동식 운동장', year: 2024, alt: '허들을 뛰어넘는 반려견' },
  { src: '/images/events/dangdang-crew/06.webp',     title: '원주 댕댕크루전', year: 2024, alt: '인사를 나누는 반려견 두 마리' },
  { src: '/images/events/wonju-2024/03.webp',        title: '원주 다함께 펫밀리', year: 2024, alt: '부스 체험에 참여한 보호자와 반려견' },
];

// 확인된 사실만: 법인 형태, 누적 행사 참가자(수현 확인 2026-12-03).
// 2026-12-28 회원 유치 1순위(수현): 둘째 줄은 보호자가 자기 강아지를 대입하는 문장, 문단·주 버튼은 메이트쉽으로.
// 문구: 코덱스(작업기록/codex-홈신뢰문구-회의5_2026-12-28.md)
const FACTS = [
  { icon: BadgeCheck, label: '사단법인 강원도반려동물협회' },
  { icon: PawPrint, label: '강아지와 함께 걷고, 캠핑하고, 축제까지' },
  { icon: Users, label: '누적 행사 참가자 4만 명 이상' },
];

// ⑥ 지난 행사 사진 + 신뢰 정보
export default function PastAndTrust() {
  return (
    <Section id="past" tone="surface">
      <SectionHeader
        eyebrow="지난 행사"
        title="같이 걸어온 강원의 시간"
        action={<ActionLink href="/events#archive" variant="text">지난 행사 전체 보기 →</ActionLink>}
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-6">
        <div className="flex flex-col justify-between gap-6 rounded-xl border border-line bg-white p-6 md:p-8">
          <ul className="flex flex-col gap-5">
            {FACTS.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-teal-tint text-teal-deep">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="text-base font-bold text-balance break-keep text-ink">{label}</span>
              </li>
            ))}
          </ul>
          <p className="text-body leading-relaxed text-pretty text-ink-soft">
            메이트쉽 회원은 협회 행사 소식을 우선 안내받고, 제휴 숙소와 사료도 회원가로 이용할 수 있어요.
          </p>
          <div className="flex flex-col items-stretch gap-1">
            <ActionLink href="/mateship">메이트쉽 혜택 보기 →</ActionLink>
            <ActionLink href="/about" variant="text">협회 소개 보기 →</ActionLink>
          </div>
        </div>

        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {MOMENTS.map((m, i) => (
            <li key={m.src} className={i >= 4 ? 'hidden md:block' : undefined}>
              <Link href="/events#archive" className="group relative block aspect-[4/3] overflow-hidden rounded-lg bg-line">
                <Image
                  src={m.src}
                  alt={m.alt}
                  fill
                  sizes="(min-width: 1024px) 22vw, (min-width: 768px) 33vw, 50vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none"
                />
                <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-black/0 px-3 pt-8 pb-2.5">
                  <span className="block truncate text-sm font-bold text-white">{m.title}</span>
                  <span className="block text-xs text-white/80">{m.year}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
