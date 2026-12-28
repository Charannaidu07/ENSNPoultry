import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Path, Circle, Text as SvgText } from 'react-native-svg';
import { COLORS } from '../constants/theme';

export function HistoryChart({
  labels,
  primary,
  secondary,
  primaryLabel = 'Billing',
  secondaryLabel = 'Paper',
  height = 190,
}: {
  labels: string[];
  primary: number[];
  secondary?: number[];
  primaryLabel?: string;
  secondaryLabel?: string;
  height?: number;
}) {
  if (!primary || primary.length < 2) return null;
  const width = 340;
  const padL = 34;
  const padR = 12;
  const padT = 14;
  const padB = 26;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const allVals = secondary ? [...primary, ...secondary] : [...primary];
  const min = Math.floor(Math.min(...allVals) * 0.97);
  const max = Math.ceil(Math.max(...allVals) * 1.03);
  const range = Math.max(1, max - min);

  const toX = (i: number) => padL + (i / (primary.length - 1)) * chartW;
  const toY = (v: number) => padT + chartH - ((v - min) / range) * chartH;

  const primaryPath = primary
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${toX(i).toFixed(1)} ${toY(v).toFixed(1)}`)
    .join(' ');
  const areaPath = `${primaryPath} L${toX(primary.length - 1).toFixed(1)} ${(padT + chartH).toFixed(1)} L${padL} ${(padT + chartH).toFixed(1)} Z`;

  const secondaryPath = secondary
    ? secondary
        .map((v, i) => `${i === 0 ? 'M' : 'L'}${toX(i).toFixed(1)} ${toY(v).toFixed(1)}`)
        .join(' ')
    : '';

  const ticks = [min, Math.round((min + max) / 2), max];
  const lastIdx = primary.length - 1;

  return (
    <View>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: COLORS.primary }]} />
          <Text style={styles.legendText}>{primaryLabel}</Text>
        </View>
        {secondary ? (
          <View style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: COLORS.accent }]} />
            <Text style={styles.legendText}>{secondaryLabel}</Text>
          </View>
        ) : null}
      </View>
      <Svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height}>
        {ticks.map((tk) => (
          <React.Fragment key={tk}>
            <Line
              x1={padL}
              y1={toY(tk)}
              x2={width - padR}
              y2={toY(tk)}
              stroke="#e2e8f0"
              strokeDasharray="4 4"
              strokeWidth={1}
            />
            <SvgText x={2} y={toY(tk) + 4} fill="#64748b" fontSize={10}>
              {tk}
            </SvgText>
          </React.Fragment>
        ))}

        <Path d={areaPath} fill={COLORS.primary} opacity={0.1} />
        <Path d={primaryPath} stroke={COLORS.primary} strokeWidth={2.5} fill="none" />
        {secondary ? (
          <Path d={secondaryPath} stroke={COLORS.accent} strokeWidth={2} strokeDasharray="5 3" fill="none" />
        ) : null}
        <Circle cx={toX(lastIdx)} cy={toY(primary[lastIdx])} r={4} fill={COLORS.primary} />

        <SvgText x={padL} y={height - 6} fill="#64748b" fontSize={9}>
          {labels[0]?.slice(5)}
        </SvgText>
        <SvgText x={width / 2 - 14} y={height - 6} fill="#64748b" fontSize={9}>
          {labels[Math.floor(lastIdx / 2)]?.slice(5)}
        </SvgText>
        <SvgText x={width - padR - 30} y={height - 6} fill="#64748b" fontSize={9}>
          {labels[lastIdx]?.slice(5)}
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', gap: 16, marginBottom: 4, paddingHorizontal: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 12, height: 4, borderRadius: 2 },
  legendText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
});
