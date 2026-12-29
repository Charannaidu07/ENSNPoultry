import React from 'react';
import { CategoryRatesView } from '../components/CategoryRatesView';

export default function ChicksScreen() {
  return (
    <CategoryRatesView
      title="Chick Prices (DOC & Company-Wise)"
      subtitle="Day-old broiler chicks, hatchery-wise & state-wise quotes (real published dates shown)."
      categorySlugs={['broiler-chicks']}
    />
  );
}
