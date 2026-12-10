import type { Deal, PipelineBoard, Stage, Totals } from '../api/types';
import { STAGE_BY_KEY, STAGES } from './domain';

export type BoardColumns = Record<Stage, Deal[]>;

export const boardColumns = (board: PipelineBoard): BoardColumns =>
  Object.fromEntries(
    STAGES.map(({ stage }) => [
      stage,
      board.columns.find((column) => column.stage === stage)?.deals ?? [],
    ]),
  ) as BoardColumns;

/** The same arithmetic as the backend: value × probability summed exactly, then rounded to whole dollars once. */
export function totalsOf(deals: Deal[]): Totals {
  const weightedCents = deals.reduce(
    (sum, deal) => sum + deal.valueUsd * deal.probability,
    0,
  );
  return {
    dealCount: deals.length,
    valueUsd: deals.reduce((sum, deal) => sum + deal.valueUsd, 0),
    expectedRevenueUsd: Math.floor((weightedCents + 50) / 100),
  };
}

/** Open pipeline totals: Won and Lost never count. */
export const openTotals = (columns: BoardColumns): Totals =>
  totalsOf(
    STAGES.filter((info) => info.open).flatMap((info) => columns[info.stage]),
  );

/** Moves a deal to a position in a column, applying the new stage's probability, as the server will. */
export function moveDeal(
  columns: BoardColumns,
  dealId: number,
  toStage: Stage,
  toIndex: number,
): BoardColumns {
  const fromStage = (Object.keys(columns) as Stage[]).find((stage) =>
    columns[stage].some((deal) => deal.id === dealId),
  );
  if (!fromStage) return columns;
  const deal = columns[fromStage].find((item) => item.id === dealId)!;
  const moved =
    fromStage === toStage
      ? deal
      : {
          ...deal,
          stage: toStage,
          probability: STAGE_BY_KEY[toStage].defaultProbability,
        };
  const source = columns[fromStage].filter((item) => item.id !== dealId);
  const target = fromStage === toStage ? source : [...columns[toStage]];
  const index = Math.max(0, Math.min(toIndex, target.length));
  target.splice(index, 0, moved);
  return { ...columns, [fromStage]: source, [toStage]: target };
}

export const findStageOf = (
  columns: BoardColumns,
  dealId: number,
): Stage | undefined =>
  (Object.keys(columns) as Stage[]).find((stage) =>
    columns[stage].some((deal) => deal.id === dealId),
  );
