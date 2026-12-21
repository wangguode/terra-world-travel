import type { Metadata } from 'next';
import Observation from './observation';

const title = 'Which route would you check? · TERRA 088';
const description = 'Replay a fork in two synthetic worlds. Compare fixed sampling, a random check and a conflict-guided check on the same observation budget.';
const url = '/research/observation';
export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, url, type: 'article', images: [{ url: '/og/terra-089.jpg', width: 2880, height: 1900, alt: 'TERRA evaluation' }] },
  twitter: { title, description, card: 'summary_large_image', images: ['/og/terra-089.jpg'] },
};
export default function Page() { return <Observation />; }
