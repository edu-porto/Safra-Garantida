import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Replay } from '../data/backtest';
import { formatDate } from '../lib/format';
import { CHART } from '../lib/chartTheme';

const shortDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** Cumulative rainfall through the critical window against a normal season and the trigger. */
export function ReplayChart({ replay }: { replay: Replay }) {
  const peak = Math.max(
    replay.strike_mm,
    ...replay.daily.map((d) => Math.max(d.cumulative_mm, d.median_cumulative_mm)),
  );
  const yMax = Math.ceil((peak * 1.05) / 50) * 50; // round up to a clean 50 mm gridline
  return (
    <div className="chart" role="img" aria-label={`Cumulative rainfall in ${replay.location} during ${replay.season}`}>
      <ResponsiveContainer width="100%" height={380}>
        <LineChart data={replay.daily} margin={{ top: 24, right: 24, bottom: 0, left: 8 }}>
          <CartesianGrid vertical={false} stroke={CHART.grid} />
          <XAxis
            dataKey="date"
            tickFormatter={shortDate}
            tick={{ fontSize: 11, fill: CHART.muted }}
            tickLine={false}
            minTickGap={40}
          />
          <YAxis
            unit=" mm"
            tick={{ fontSize: 11, fill: CHART.muted }}
            tickLine={false}
            axisLine={false}
            width={64}
            domain={[0, yMax]}
            allowDecimals={false}
          />
          <Tooltip
            labelFormatter={(iso: string) => formatDate(iso)}
            formatter={(value: number, name: string) => [`${value} mm`, name]}
          />
          <Legend verticalAlign="top" height={32} iconType="plainline" wrapperStyle={{ fontSize: 13 }} />
          <ReferenceLine
            y={replay.strike_mm}
            stroke={CHART.payout}
            strokeDasharray="6 4"
            strokeWidth={2}
            label={{
              value: `Trigger ${Math.round(replay.strike_mm)} mm`,
              position: 'insideTopLeft',
              fill: CHART.ink,
              fontSize: 12,
            }}
          />
          <ReferenceLine
            y={replay.exit_mm}
            stroke={CHART.payout}
            strokeDasharray="2 4"
            label={{
              value: `100% payout ${Math.round(replay.exit_mm)} mm`,
              position: 'insideBottomLeft',
              fill: CHART.ink,
              fontSize: 12,
            }}
          />
          {replay.drought_confirmed_on && (
            <ReferenceLine
              x={replay.drought_confirmed_on}
              stroke={CHART.ink}
              strokeDasharray="3 3"
              label={{ value: 'Drought locked in', position: 'top', fill: CHART.ink, fontSize: 12 }}
            />
          )}
          <Line
            name="Normal season (median 1991–2020)"
            dataKey="median_cumulative_mm"
            stroke={CHART.median}
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={false}
            isAnimationActive={false}
          />
          <Line
            name={`${replay.season} rainfall so far`}
            dataKey="cumulative_mm"
            stroke={CHART.rain}
            strokeWidth={2.5}
            dot={false}
            isAnimationActive={false}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
