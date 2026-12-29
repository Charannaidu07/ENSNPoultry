import React from 'react';
import { CategoryRatesView } from '../components/CategoryRatesView';

export default function LayersScreen() {
  return (
    <CategoryRatesView
      title="Layer, Spent Hen & Cull Bird Prices"
      subtitle="Real cull bird rates collected daily where published."
      categorySlugs={['layers']}
    />
  );
}
