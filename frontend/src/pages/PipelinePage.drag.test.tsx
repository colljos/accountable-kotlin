import type { ReactNode } from 'react';
import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Stage } from '../api/types';
import { deals, pipelineBoard } from '../test/fixtures';
import { fakeApi, renderApp, reply } from '../test/support';
import { STAGE_BY_KEY } from '../lib/domain';

vi.mock('@dnd-kit/core', () => {
  type Active = {
    id: string;
    rect: { current: { translated: { top: number } | null } };
  };
  type Over = { id: string; rect: { top: number; height: number } };
  type DndProps = {
    children: ReactNode;
    onDragStart: (event: { active: Active }) => void;
    onDragOver: (event: { active: Active; over: Over | null }) => void;
    onDragEnd: (event: { active: Active; over: Over | null }) => void;
    onDragCancel: () => void;
  };
  const DndContext = ({
    children,
    onDragStart,
    onDragOver,
    onDragEnd,
    onDragCancel,
  }: DndProps) => {
    const active: Active = {
      id: 'deal-21',
      rect: { current: { translated: null } },
    };
    const qualified: Over = { id: 'QUALIFIED', rect: { top: 0, height: 100 } };
    return (
      <div>
        {children}
        <button
          type="button"
          onClick={() => {
            onDragStart({ active });
            onDragOver({ active, over: qualified });
          }}
        >
          Start and hover
        </button>
        <button
          type="button"
          onClick={() => onDragEnd({ active, over: qualified })}
        >
          Drop in qualified
        </button>
        <button type="button" onClick={() => onDragEnd({ active, over: null })}>
          Drop outside
        </button>
        <button type="button" onClick={onDragCancel}>
          Cancel drag
        </button>
      </div>
    );
  };

  return {
    closestCorners: vi.fn(),
    DndContext,
    DragOverlay: ({ children }: { children?: ReactNode }) => <>{children}</>,
    KeyboardSensor: vi.fn(),
    PointerSensor: vi.fn(),
    useDroppable: () => ({ setNodeRef: vi.fn(), isOver: false }),
    useSensor: vi.fn(),
    useSensors: vi.fn((...sensors: unknown[]) => sensors),
  };
});

vi.mock('@dnd-kit/sortable', () => ({
  SortableContext: ({ children }: { children?: ReactNode }) => <>{children}</>,
  sortableKeyboardCoordinates: vi.fn(),
  useSortable: () => ({
    attributes: { role: 'button', tabIndex: 0 },
    listeners: {},
    setNodeRef: vi.fn(),
    transform: null,
    transition: undefined,
    isDragging: false,
  }),
  verticalListSortingStrategy: vi.fn(),
}));

vi.mock('@dnd-kit/utilities', () => ({
  CSS: { Transform: { toString: vi.fn() } },
}));

describe('Pipeline drag handling', () => {
  it('moves a deal across columns and persists the new stage', async () => {
    let savedBoard = pipelineBoard();
    const api = fakeApi([
      { method: 'GET', path: '/pipeline', respond: () => savedBoard },
      {
        method: 'POST',
        path: '/pipeline/moves',
        respond: (body) => {
          const move = body as { dealId: number; stage: Stage; index: number };
          savedBoard = pipelineBoard(
            deals.map((deal) =>
              deal.id === move.dealId
                ? {
                    ...deal,
                    stage: move.stage,
                    probability: STAGE_BY_KEY[move.stage].defaultProbability,
                    position: move.index,
                  }
                : deal,
            ),
          );
          return savedBoard;
        },
      },
    ]);
    const { user } = renderApp('/pipeline');

    await screen.findByRole('region', { name: 'Pipeline board' });
    await user.click(screen.getByRole('button', { name: 'Start and hover' }));
    expect(
      withinQualified().getByRole('link', {
        name: 'Analytics platform expansion',
      }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Drop in qualified' }));

    await waitFor(() =>
      expect(api.callsTo('POST', '/pipeline/moves')).toHaveLength(1),
    );
    expect(api.callsTo('POST', '/pipeline/moves')[0].body).toMatchObject({
      dealId: 21,
      stage: 'QUALIFIED',
    });
    expect(
      withinQualified().getByRole('link', {
        name: 'Analytics platform expansion',
      }),
    ).toBeInTheDocument();
  });

  it('restores the saved board when a move fails or is cancelled', async () => {
    const api = fakeApi([
      {
        method: 'GET',
        path: '/pipeline',
        respond: () => pipelineBoard(),
      },
      {
        method: 'POST',
        path: '/pipeline/moves',
        respond: () => reply(500, { message: 'Save failed.' }),
      },
    ]);
    const { user } = renderApp('/pipeline');

    await screen.findByRole('region', { name: 'Pipeline board' });
    await user.click(screen.getByRole('button', { name: 'Start and hover' }));
    await user.click(screen.getByRole('button', { name: 'Drop in qualified' }));
    expect(
      await screen.findByText(/move could not be saved/i),
    ).toBeInTheDocument();
    expect(
      withinQualified().queryByRole('link', {
        name: 'Analytics platform expansion',
      }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Start and hover' }));
    await user.click(screen.getByRole('button', { name: 'Cancel drag' }));
    expect(api.callsTo('POST', '/pipeline/moves')).toHaveLength(1);
  });
});

function withinQualified() {
  return within(screen.getByRole('region', { name: 'Qualified column' }));
}
