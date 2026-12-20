import React from 'react';
import { Search, MapPin, Megaphone, Target, Workflow, BarChart3 } from 'lucide-react';
import { CommercialDivisionPage } from './CommercialDivisionPage';
import { GROW360 } from '../data/grow360';

const icons = [Search, MapPin, Megaphone, Target, Workflow, BarChart3];

export function GrowPage({ onReview }: { onReview: (brief: string) => void }) {
  return <CommercialDivisionPage division={GROW360} onReview={onReview} icons={icons} />;
}
