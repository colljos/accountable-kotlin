import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { dashboard } from '../test/fixtures';
import { StageBarChart, WinsLineChart } from './Charts';

vi.mock('recharts', () => {
  const Container = ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  );
  const Chart = ({
    data,
    children,
  }: {
    data?: unknown[];
    children?: ReactNode;
  }) => (
    <div data-testid="chart-data">
      {JSON.stringify(data)}
      {children}
    </div>
  );
  const Tooltip = ({
    formatter,
  }: {
    formatter: (value: number, name: string) => unknown;
  }) => (
    <div data-testid="tooltip">
      {String(formatter(38_400, 'Revenue won'))}
      {' | '}
      {String(formatter(2, 'Deals won'))}
    </div>
  );
  const Cell = ({ fill }: { fill: string }) => (
    <span data-testid="chart-cell" data-fill={fill} />
  );
  const LabelList = ({
    formatter,
  }: {
    formatter: (value: number) => unknown;
  }) => <span data-testid="chart-label">{String(formatter(16_400))}</span>;

  return {
    Bar: Container,
    BarChart: Chart,
    CartesianGrid: () => null,
    Cell,
    LabelList,
    Line: () => null,
    LineChart: Chart,
    ResponsiveContainer: Container,
    Tooltip,
    XAxis: () => null,
    YAxis: () => null,
  };
});

describe('Charts', () => {
  it('formats both revenue and deal-count tooltip values', () => {
    render(<WinsLineChart months={dashboard().monthlyWins} />);

    expect(screen.getByRole('img')).toHaveAccessibleName(
      'Line chart of revenue won and deals won by month over the last 12 months',
    );
    expect(screen.getByTestId('chart-data')).toHaveTextContent('2026-12');
    expect(screen.getByTestId('tooltip')).toHaveTextContent('$38,400 | 2');
  });

  it('maps stage labels and formats bar values', () => {
    render(<StageBarChart stageTotals={dashboard().stageTotals} />);

    expect(screen.getByTestId('chart-data')).toHaveTextContent('New');
    expect(screen.getAllByTestId('chart-cell')).toHaveLength(6);
    expect(screen.getByTestId('tooltip')).toHaveTextContent('$38,400,Value');
    expect(screen.getByTestId('chart-label')).toHaveTextContent('$16.4K');
  });
});
