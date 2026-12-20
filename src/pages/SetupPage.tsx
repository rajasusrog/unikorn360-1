import React from 'react';
import { ClipboardList, FileText, Store, Workflow, Building2 } from 'lucide-react';
import { CommercialDivisionPage } from './CommercialDivisionPage';
import { SETUP360 } from '../data/setup360';

const icons = [ClipboardList, FileText, Store, Workflow, Building2];

export function SetupPage({ onReview }: { onReview: (brief: string) => void }) {
  return <CommercialDivisionPage division={SETUP360} onReview={onReview} icons={icons} />;
}
