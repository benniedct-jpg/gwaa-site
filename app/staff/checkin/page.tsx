import type { Metadata } from 'next';
import CheckinClient from './CheckinClient';

export const metadata: Metadata = { title: '현장 입장 | GWAA', robots: { index: false, follow: false } };

export default function Page() {
  return <CheckinClient />;
}
