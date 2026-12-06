import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { SeasonPayout } from '@safra/engine';
import { formatBRL, formatBRLCompact, formatPct } from '../lib/format';
import { CHART } from '../lib/chartTheme';

interface Props {
  history: SeasonPayout[];
}

/** What a cover would have paid in each historical season. One series, so no legend. */
export function PayoutHistoryChart({ history }: Props) {
  return (
    <div className="chart" role="img" aria-label="Bar chart of the payout this cover would have made in each season">
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={history} margin={{ top: 8, right: 8, bottom: 0, left: 8 }} barCategoryGap={2}>
          <CartesianGrid vertical={false} stroke={CHART.grid} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: CHART.muted }} tickLine={false} interval={4} />
          <YAxis
            tickFormatter={(v: number) => formatBRLCompact(v)}
            tick={{ fontSize: 11, fill: CHART.muted }}
            tickLine={false}
            axisLine={false}
            width={64}
          />
          <Tooltip
            cursor={{ fill: CHART.cursor }}
            formatter={(value: number, _name: string, item: { payload?: unknown }): [string, string] => [
              `${formatBRL(value)} (${formatPct((item.payload as SeasonPayout).fraction)} of cover)`,
              'Payout',
            ]}
            labelFormatter={(label: string, payload: readonly { payload?: unknown }[]) => {
              const p = payload?.[0]?.payload as SeasonPayout | undefined;
              return p ? `${label} season · ${p.rainfallMm} mm of rain` : label;
            }}
          />
          <Bar isAnimationActive={false} dataKey="amountBRL" radius={[4, 4, 0, 0]} minPointSize={0}>
            {history.map((h) => (
              <Cell key={h.label} fill={h.fraction > 0 ? CHART.payout : CHART.neutral} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
