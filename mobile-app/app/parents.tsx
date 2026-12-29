import React from 'react';
import { CategoryRatesView } from '../components/CategoryRatesView';

export default function ParentsScreen() {
  return (
    <CategoryRatesView
      title="Parent Stock & Hatching Eggs"
      subtitle="Parent chicks, breeder birds, spent parents & hatching eggs."
      categorySlugs={['parents']}
    />
  );
}
