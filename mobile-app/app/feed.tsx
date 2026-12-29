import React from 'react';
import { CategoryRatesView } from '../components/CategoryRatesView';

export default function FeedScreen() {
  return (
    <CategoryRatesView
      title="Feed & Raw Material Rates"
      subtitle="Soya DOC (46%), maize, rice bran & commercial feed bags where publicly available."
      categorySlugs={['feed']}
    />
  );
}
