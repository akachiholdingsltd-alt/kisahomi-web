import { Suspense } from 'react';
import MiziziAtlasClient from '@/components/MiziziAtlasClient';

export const metadata = {
  title: 'MIZIZI YA KENYA — 3D Kenyan Ethnobotanical Tree & Shrub Atlas | KISAHOMI Academy',
  description:
    'Explore Kenya in 360° 3D terrain and discover iconic Kenyan trees and shrubs across 42 Kenyan languages, traditional uses, and commercial value potential.',
};

export default function MiziziPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-kisahomi-muted">
          Loading Mizizi ya Kenya 3D Atlas...
        </div>
      }
    >
      <MiziziAtlasClient />
    </Suspense>
  );
}
