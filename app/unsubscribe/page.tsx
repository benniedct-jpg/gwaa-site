import type { Metadata } from 'next';
import UnsubscribeClient from './UnsubscribeClient';

export const metadata: Metadata = {
  title: '수신거부 | GWAA 강원도반려동물협회',
  description: 'GWAA 행사 소식 문자·이메일 수신을 중단합니다.',
  robots: { index: false, follow: false },
};

const EMAIL_MSG: Record<string, string> = {
  done: '이메일 수신거부가 처리됐어요. 앞으로 행사 소식 이메일을 보내지 않아요.',
  invalid: '수신거부 링크가 올바르지 않아요. 받은 메일의 링크를 다시 눌러 주시거나 033-813-0333으로 연락 주세요.',
  error: '처리 중 문제가 생겼어요. 잠시 후 다시 시도하시거나 033-813-0333으로 연락 주세요.',
};

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  const msg = email ? EMAIL_MSG[email] : undefined;
  return (
    <>
      {msg && (
        <p role="status" style={{ maxWidth: 460, margin: '24px auto 0', padding: '14px 18px', borderRadius: 12, background: email === 'done' ? '#EDFAF8' : '#fef2f2', color: email === 'done' ? '#0D7E76' : '#b91c1c', fontSize: 14, fontWeight: 700, lineHeight: 1.6, wordBreak: 'keep-all' }}>
          {msg}
        </p>
      )}
      <UnsubscribeClient />
    </>
  );
}
