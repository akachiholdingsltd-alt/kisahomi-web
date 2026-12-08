import { Suspense } from 'react';
import MiziziAtlasClient from '@/components/MiziziAtlasClient';

export const metadata = {
  title: 'MIZIZI YA KENYA — Visual Library of Kenyan Trees & Shrubs | KISAHOMI Academy',
  description:
    'Exhaustive visual ethnobotanical library of Kenya’s iconic trees and shrubs across 42 Kenyan languages—with full botanical descriptions, ecology, propagation, traditional uses, and commercial value potential.',
};

export default function MiziziPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-kisahomi-muted">
          Loading Mizizi ya Kenya Visual Library...
        </div>
      }
    >
      <MiziziAtlasClient />
    </Suspense>
  );
}
