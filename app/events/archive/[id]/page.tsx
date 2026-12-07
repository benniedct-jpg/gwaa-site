'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useGWAADBItem } from '@/hooks/useGWAADB';
import { STORES } from '@/lib/db/gwaaDB';
import { ArchiveEvent } from '@/types';
import { dedupeImages } from '@/lib/galleryImages';
import { conceptFor } from '@/lib/events/concepts';
import { EVENT_META } from '@/lib/events/meta';
import EventDetailTemplate from '@/components/sections/events/EventDetailTemplate';
import { introFor, programsFor } from '@/lib/events/records';

// 지난 행사 기록 상세 — 끝난 행사(/events/N)와 같은 공통 틀(EventDetailTemplate)
export default function ArchiveDetailPage() {
  const params = useParams();
  const id = Number(params.id);
  const { data: event, loading } = useGWAADBItem<ArchiveEvent>(STORES.ARCHIVE, id);

  if (loading) return <div className="min-h-screen bg-white" aria-busy="true" />;

  if (!event) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-5 pt-16">
        <p className="font-heading text-3xl font-extrabold text-ink">행사를 찾을 수 없어요</p>
        <Link href="/events#archive" className="rounded-full bg-teal-hover px-6 py-3 text-base font-bold text-white">← 행사 목록</Link>
      </div>
    );
  }

  const key = `arc-${id}`;
  const m = EVENT_META[key];
  // 공식 포스터·안내 이미지는 포스터 칸으로, 사진 갤러리에서는 뺀다
  const posters = dedupeImages([...(m?.posters ?? []), ...(event.posters ?? [])]);
  const photos = dedupeImages(
    event.images && event.images.length > 0 ? event.images : [event.imageData, event.imageData2],
  ).filter((src) => !posters.includes(src));

  return (
    <EventDetailTemplate
      selfKey={key}
      title={event.title}
      loc={event.loc}
      year={event.year}
      subtitle={event.subtitle}
      date={event.date}
      place={event.place}
      organizer={event.organizer}
      part={event.part}
      desc={introFor(key, event.desc)}
      programs={programsFor(key)}
      concept={conceptFor(key)}
      heroImg={m?.cover}
      posters={posters}
      photos={photos}
    />
  );
}
