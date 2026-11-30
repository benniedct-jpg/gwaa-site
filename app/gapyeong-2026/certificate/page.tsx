const MONO = "system-ui,-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif";

export const metadata = { title: '수료증 발급 종료 | GWAA', robots: 'noindex' };

export default function CertificatePage() {
  return (
    <div style={{ minHeight: '100vh', background: '#f0f9f8', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ width: '100%', maxWidth: 440, background: '#fff', borderRadius: 20, padding: '36px 28px 32px', boxShadow: '0 4px 24px rgba(0,0,0,0.08)', textAlign: 'center' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/gwaa-logo.png" alt="GWAA" style={{ height: 28, marginBottom: 28, opacity: 0.7 }} />
        <div style={{ fontFamily: MONO, fontSize: 20, fontWeight: 800, color: '#111', marginBottom: 12 }}>
          수료증 발급이 끝났습니다
        </div>
        <div style={{ fontFamily: MONO, fontSize: 14, color: '#6b7280', lineHeight: 1.75 }}>
          2026 가평군 반려동물 문화교실 멍춘선 1939<br />수료증 발급 기간이 종료되었습니다.<br /><br />
          필요하면 협회로 문의해 주세요.
        </div>
        <a
          href="tel:033-813-0333"
          style={{ display: 'inline-block', marginTop: 24, fontFamily: MONO, fontSize: 15, fontWeight: 700, color: '#12A79D', textDecoration: 'none' }}
        >
          033-813-0333
        </a>
      </div>
    </div>
  );
}
