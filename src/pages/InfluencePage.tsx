import React from 'react';
import { Search, Users, Video, Megaphone, ChartColumn } from 'lucide-react';
import { CommercialDivisionPage } from './CommercialDivisionPage';
import { INFLUENCE360 } from '../data/influence360';

const icons = [Search, Users, Video, Megaphone, ChartColumn];

export function InfluencePage({ onReview }: { onReview: (brief: string) => void }) {
  return <CommercialDivisionPage division={INFLUENCE360} onReview={onReview} icons={icons} />;
}
