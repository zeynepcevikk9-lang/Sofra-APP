import { ReactNode } from 'react';

import { Card, SectionRow } from '@/src/components/ui';

/** Profildeki bir bölüm: başlık + tek kart. */
export function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <SectionRow title={title} />
      <Card style={{ gap: 18 }}>{children}</Card>
    </>
  );
}
