import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MonthlyWins, StageTotal } from '../api/types';
import { STAGE_BY_KEY } from '../lib/domain';
import { formatMonth, formatUsd, formatUsdCompact } from '../lib/format';

const MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

/** Deals won and revenue won by month, drawn on the dark hero panel. */
export function WinsLineChart({ months }: { months: MonthlyWins[] }) {
  const data = months.map((month) => ({
    ...month,
    label: formatMonth(month.month),
  }));
  return (
    <div
      className="chart"
      role="img"
      aria-label="Line chart of revenue won and deals won by month over the last 12 months"
    >
      <ResponsiveContainer
        width="100%"
        height={150}
        initialDimension={{ width: 560, height: 150 }}
      >
        <LineChart
          data={data}
          margin={{ top: 10, right: 8, bottom: 0, left: 8 }}
        >
          <CartesianGrid vertical={false} stroke="var(--hero-chart-grid)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{
              fill: 'var(--chart-hero-axis)',
              fontSize: 10,
              fontFamily: MONO,
            }}
            interval={0}
          />
          <YAxis yAxisId="revenue" hide domain={[0, 'auto']} />
          <YAxis
            yAxisId="deals"
            hide
            orientation="right"
            allowDecimals={false}
            domain={[0, (max: number) => Math.max(max * 1.6, 2)]}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 10,
              border: 0,
              fontFamily: MONO,
              fontSize: 11,
              backgroundColor: 'var(--chart-tooltip-bg)',
              color: 'var(--chart-tooltip-ink)',
            }}
            formatter={(value, name) =>
              name === 'Revenue won' ? formatUsd(Number(value)) : String(value)
            }
          />
          <Line
            yAxisId="revenue"
            type="monotone"
            dataKey="revenueUsd"
            name="Revenue won"
            stroke="var(--green)"
            strokeWidth={3}
            dot={false}
            activeDot={{ r: 4 }}
            isAnimationActive={false}
          />
          <Line
            yAxisId="deals"
            type="monotone"
            dataKey="dealsWon"
            name="Deals won"
            stroke="var(--yellow)"
            strokeWidth={2}
            strokeDasharray="4 5"
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** The value of the deals currently in each stage, including closed ones. */
export function StageBarChart({ stageTotals }: { stageTotals: StageTotal[] }) {
  const data = stageTotals.map((total) => ({
    ...total,
    label: STAGE_BY_KEY[total.stage].label,
  }));
  return (
    <div
      className="chart"
      role="img"
      aria-label="Bar chart of deal value by stage"
    >
      <ResponsiveContainer
        width="100%"
        height={200}
        initialDimension={{ width: 560, height: 200 }}
      >
        <BarChart
          data={data}
          margin={{ top: 22, right: 4, bottom: 0, left: 4 }}
        >
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
          />
          <YAxis hide />
          <Tooltip
            cursor={{ fill: 'var(--chart-cursor)' }}
            contentStyle={{
              borderRadius: 10,
              border: 0,
              fontSize: 11,
              backgroundColor: 'var(--chart-tooltip-bg)',
              color: 'var(--chart-tooltip-ink)',
            }}
            formatter={(value) => [formatUsd(Number(value)), 'Value']}
          />
          <Bar
            dataKey="valueUsd"
            radius={[7, 7, 2, 2]}
            maxBarSize={46}
            isAnimationActive={false}
          >
            {data.map((entry) => (
              <Cell key={entry.stage} fill={STAGE_BY_KEY[entry.stage].color} />
            ))}
            <LabelList
              dataKey="valueUsd"
              position="top"
              formatter={(value) => formatUsdCompact(Number(value))}
              style={{
                fill: 'var(--chart-label)',
                fontSize: 10,
                fontFamily: MONO,
              }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
