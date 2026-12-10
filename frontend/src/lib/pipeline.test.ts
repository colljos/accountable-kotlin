import { describe, expect, it } from 'vitest';
import { deals, pipelineBoard } from '../test/fixtures';
import { boardColumns, moveDeal, openTotals, totalsOf } from './pipeline';

describe('pipeline totals', () => {
  it('weights each deal by its probability and rounds once, like the server', () => {
    const threeDeals = [1, 2, 3].map((id) => ({
      ...deals[0],
      id,
      valueUsd: 1_001,
      probability: 25,
    }));
    expect(totalsOf(threeDeals)).toEqual({
      dealCount: 3,
      valueUsd: 3_003,
      expectedRevenueUsd: 751,
    });
  });

  it('leaves Won and Lost out of the open pipeline', () => {
    const columns = boardColumns(pipelineBoard());
    expect(openTotals(columns)).toEqual({
      dealCount: 4,
      valueUsd: 100_000,
      expectedRevenueUsd: 4_000 + 14_000 + 24_000,
    });
  });
});

describe('moving cards', () => {
  it('reorders within a column without changing stage or probability', () => {
    const columns = boardColumns(pipelineBoard());
    const moved = moveDeal(columns, 24, 'NEW', 0);
    expect(moved.NEW.map((deal) => deal.id)).toEqual([24, 23]);
    expect(
      moved.NEW.every(
        (deal) => deal.stage === 'NEW' && deal.probability === 10,
      ),
    ).toBe(true);
  });

  it('moves a card to the dropped place in another column and applies that stage probability', () => {
    const columns = boardColumns(pipelineBoard());
    const moved = moveDeal(columns, 23, 'NEGOTIATION', 0);
    expect(moved.NEW.map((deal) => deal.id)).toEqual([24]);
    expect(moved.NEGOTIATION.map((deal) => deal.id)).toEqual([23, 22]);
    expect(moved.NEGOTIATION[0]).toMatchObject({
      stage: 'NEGOTIATION',
      probability: 75,
    });
    expect(openTotals(moved).expectedRevenueUsd).toBe(
      2_200 + 14_000 + 24_000 + 13_500,
    );
  });

  it('updates the open totals as soon as a card moves to Won', () => {
    const columns = boardColumns(pipelineBoard());
    const moved = moveDeal(columns, 21, 'WON', 0);
    expect(openTotals(moved).valueUsd).toBe(72_000);
    expect(moved.WON[0]).toMatchObject({ id: 21, probability: 100 });
  });
});
