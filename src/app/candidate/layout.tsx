
'use client';

import type { ReactNode } from 'react';

/**
 * Candidate Layout
 * 
 * This is a nested layout for candidate pages.
 * The main sidebar and header are provided by the root layout.tsx.
 * This file now simply passes through the children to avoid duplication.
 */
export default function CandidateLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
