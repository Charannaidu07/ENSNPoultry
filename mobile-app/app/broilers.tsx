import React from 'react';
import { CategoryRatesView } from '../components/CategoryRatesView';

export default function BroilersScreen() {
  return (
    <CategoryRatesView
      title="Broiler Paper, Billing & Live Rates"
      subtitle="Shows each real rate type independently — billing is never derived from paper rate."
      categorySlugs={['broilers']}
    />
  );
}
