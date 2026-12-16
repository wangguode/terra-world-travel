import type { Metadata } from 'next';
import Observation from './observation';

const title = 'Which route would you check? · TERRA 088';
const description = 'Replay a fork in two synthetic worlds. Compare fixed sampling, a random check and a conflict-guided check on the same observation budget.';
const url = '/research/observation';
export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, url, type: 'article' },
  twitter: { title, description, card: 'summary' },
};
export default function Page() { return <Observation />; }
