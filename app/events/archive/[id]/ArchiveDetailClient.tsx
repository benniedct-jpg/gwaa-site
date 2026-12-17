'use client';

import { ArchiveEvent } from '@/types';
import { dedupeImages } from '@/lib/galleryImages';
import { conceptFor } from '@/lib/events/concepts';
import { EVENT_META } from '@/lib/events/meta';
import EventDetailTemplate from '@/components/sections/events/EventDetailTemplate';
import { introFor, programsFor } from '@/lib/events/records';

// 지난 행사 기록 상세 — 끝난 행사(/events/N)와 같은 공통 틀(EventDetailTemplate)
// 행사 데이터는 서버(page.tsx)에서 받아 첫 HTML에 본문이 담긴다
export default function ArchiveDetailClient({ id, event }: { id: number; event: ArchiveEvent }) {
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
