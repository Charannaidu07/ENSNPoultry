import React from 'react';
import { CategoryRatesView } from '../components/CategoryRatesView';

export default function EggsScreen() {
  return (
    <CategoryRatesView
      title="Egg Prices (NECC Official & Cross-Check)"
      subtitle="Real daily prices from e2necc.com & eggandchickenrates.in (INR/egg)."
      categorySlugs={['eggs']}
    />
  );
}
