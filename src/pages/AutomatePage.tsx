import React from 'react';
import { MessageSquare, Brain, CalendarDays, Workflow, Bot, ShieldCheck } from 'lucide-react';
import { CommercialDivisionPage } from './CommercialDivisionPage';
import { AUTOMATE360 } from '../data/automate360';

const icons = [MessageSquare, Brain, CalendarDays, Workflow, Bot, ShieldCheck];

export function AutomatePage({ onReview }: { onReview: (brief: string) => void }) {
  return <CommercialDivisionPage division={AUTOMATE360} onReview={onReview} icons={icons} />;
}
