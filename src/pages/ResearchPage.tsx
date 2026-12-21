import React from 'react';
import { Search, ChartColumn, Users, Calculator, Compass } from 'lucide-react';
import { CommercialDivisionPage } from './CommercialDivisionPage';
import { RESEARCH360 } from '../data/research360';

const icons = [Search, ChartColumn, Users, Calculator, Compass];

export function ResearchPage({ onReview }: { onReview: (brief: string) => void }) {
  return <CommercialDivisionPage division={RESEARCH360} onReview={onReview} icons={icons} />;
}
