import React from 'react';
import { ShieldCheck, Bug, Database, Lock, Cloud, LifeBuoy } from 'lucide-react';
import { CommercialDivisionPage } from './CommercialDivisionPage';
import { SECURE360 } from '../data/secure360';

const icons = [ShieldCheck, Bug, Database, Lock, Cloud, LifeBuoy];

export function SecurePage({ onReview }: { onReview: (brief: string) => void }) {
  return <CommercialDivisionPage division={SECURE360} onReview={onReview} icons={icons} />;
}
