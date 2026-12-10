import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api, errorMessage } from '../api/client';
import { queryKeys, usePipeline, useSaveMutation } from '../api/queries';
import type { Deal, PipelineBoard, Stage } from '../api/types';
import { DealForm } from '../components/forms/DealForm';
import { PageHeader } from '../components/PageHeader';
import { ErrorState, LoadingState } from '../components/StateViews';
import { plural, STAGE_BY_KEY, STAGES, type StageInfo } from '../lib/domain';
import { formatShortDate, formatUsd } from '../lib/format';
import {
  boardColumns,
  findStageOf,
  moveDeal,
  openTotals,
  totalsOf,
  type BoardColumns,
} from '../lib/pipeline';

const cardId = (dealId: number) => `deal-${dealId}`;
const dealIdOf = (id: UniqueIdentifier) =>
  Number(String(id).replace('deal-', ''));
const isStage = (id: UniqueIdentifier): id is Stage =>
  STAGES.some((info) => info.stage === id);

function DealCardContent({ deal }: { deal: Deal }) {
  const late = deal.overdue && STAGE_BY_KEY[deal.stage].open;
  return (
    <>
      <h4>
        <Link
          to={`/deals/${deal.id}`}
          onPointerDown={(event) => event.stopPropagation()}
        >
          {deal.name}
        </Link>
      </h4>
      <p>
        {[deal.organizationName, deal.mainContactName]
          .filter(Boolean)
          .join(' · ') || 'No organization'}
      </p>
      <b className="deal-value">{formatUsd(deal.valueUsd)}</b>
      <div className="deal-foot">
        <span className={late ? 'late' : undefined}>
          {formatShortDate(deal.closeDate)}
          {late && ' · late'}
        </span>
        <span className="prob">{deal.probability}%</span>
      </div>
    </>
  );
}

function SortableDealCard({ deal }: { deal: Deal }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: cardId(deal.id) });
  return (
    <article
      ref={setNodeRef}
      className={isDragging ? 'deal-card placeholder' : 'deal-card'}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      data-deal-id={deal.id}
      aria-label={`${deal.name}, ${formatUsd(deal.valueUsd)}, ${deal.probability}%`}
      {...attributes}
      {...listeners}
    >
      <DealCardContent deal={deal} />
    </article>
  );
}

function Lane({
  info,
  deals,
  expanded,
  onAdd,
  onToggleExpanded,
}: {
  info: StageInfo;
  deals: Deal[];
  expanded: boolean;
  onAdd: () => void;
  onToggleExpanded: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: info.stage });
  const totals = totalsOf(deals);
  const visibleCount = info.open ? 3 : 2;
  const visibleDeals = expanded ? deals : deals.slice(0, visibleCount);
  const moreCount = deals.length - visibleDeals.length;
  const moreValue = deals
    .slice(visibleDeals.length)
    .reduce((total, deal) => total + deal.valueUsd, 0);
  return (
    <section
      className="lane"
      aria-label={`${info.label} column`}
      data-stage={info.stage}
    >
      <header className="lane-head">
        <span className="lane-title">
          <i
            className="dot"
            style={{ background: info.color }}
            aria-hidden="true"
          />
          {info.label}
        </span>
        <span className="count" aria-label={plural(deals.length, 'deal')}>
          {String(deals.length).padStart(2, '0')}
        </span>
      </header>
      <div className="lane-total" data-testid={`lane-total-${info.stage}`}>
        <span>
          {formatUsd(totals.valueUsd)} {info.open ? 'open' : 'closed'}
        </span>
        {info.open && (
          <span>Expected {formatUsd(totals.expectedRevenueUsd)}</span>
        )}
      </div>
      <SortableContext
        id={info.stage}
        items={deals.map((deal) => cardId(deal.id))}
        strategy={verticalListSortingStrategy}
      >
        <div
          ref={setNodeRef}
          className={isOver ? 'lane-cards over' : 'lane-cards'}
        >
          {visibleDeals.map((deal) => (
            <SortableDealCard key={deal.id} deal={deal} />
          ))}
          {deals.length === 0 && <p className="lane-empty">Drop a deal here</p>}
        </div>
      </SortableContext>
      {deals.length > visibleCount && (
        <button
          type="button"
          className="extra"
          aria-expanded={expanded}
          onClick={onToggleExpanded}
        >
          {expanded
            ? '− Show fewer deals'
            : `+ ${plural(moreCount, 'more deal')}${info.open ? ` · ${formatUsd(moreValue)}` : ''}`}
        </button>
      )}
      <button
        type="button"
        className="add"
        onClick={onAdd}
        aria-label={`Add a deal to ${info.label}`}
      >
        ＋ Add a deal
      </button>
    </section>
  );
}

export function PipelinePage() {
  const board = usePipeline();
  const queryClient = useQueryClient();
  const [optimisticColumns, setOptimisticColumns] =
    useState<BoardColumns | null>(null);
  const savedColumns = useMemo(
    () => (board.data ? boardColumns(board.data) : null),
    [board.data],
  );
  const columns = optimisticColumns ?? savedColumns;
  const [expandedStages, setExpandedStages] = useState<Set<Stage>>(
    () => new Set(),
  );
  const [activeDealId, setActiveDealId] = useState<number | null>(null);
  const [addingTo, setAddingTo] = useState<Stage | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);
  const dragOrigin = useRef<{ stage: Stage; index: number } | null>(null);
  const move = useSaveMutation(
    ({
      dealId,
      stage,
      index,
    }: {
      dealId: number;
      stage: Stage;
      index: number;
    }) => api.pipeline.move(dealId, stage, index),
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  if (board.isPending || (!columns && !board.error))
    return <LoadingState label="Loading the pipeline" />;
  if (board.error || !columns)
    return (
      <ErrorState error={board.error} onRetry={() => void board.refetch()} />
    );

  const stageOf = (id: UniqueIdentifier): Stage | undefined =>
    isStage(id) ? id : findStageOf(columns, dealIdOf(id));
  const restoreSavedBoard = () => setOptimisticColumns(null);
  const toggleExpanded = (stage: Stage) => {
    setExpandedStages((current) => {
      const next = new Set(current);
      if (next.has(stage)) next.delete(stage);
      else next.add(stage);
      return next;
    });
  };

  const handleDragStart = ({ active }: DragStartEvent) => {
    const dealId = dealIdOf(active.id);
    const stage = findStageOf(columns, dealId);
    if (!stage) return;
    setMoveError(null);
    setActiveDealId(dealId);
    dragOrigin.current = {
      stage,
      index: columns[stage].findIndex((deal) => deal.id === dealId),
    };
  };

  // Moving over another column shows the card there straight away, so every total updates as it moves.
  const handleDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return;
    const fromStage = stageOf(active.id);
    const toStage = stageOf(over.id);
    if (!fromStage || !toStage || fromStage === toStage) return;
    const targetDeals = columns[toStage];
    let index = targetDeals.length;
    if (!isStage(over.id)) {
      const overIndex = targetDeals.findIndex(
        (deal) => cardId(deal.id) === over.id,
      );
      const translated = active.rect.current.translated;
      const below = translated
        ? translated.top > over.rect.top + over.rect.height / 2
        : false;
      index = overIndex + (below ? 1 : 0);
    }
    setOptimisticColumns(
      moveDeal(columns, dealIdOf(active.id), toStage, index),
    );
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    const dealId = dealIdOf(active.id);
    const origin = dragOrigin.current;
    dragOrigin.current = null;
    setActiveDealId(null);
    const stage = stageOf(active.id);
    if (!over || !origin || !stage) {
      restoreSavedBoard();
      return;
    }
    let next = columns;
    if (!isStage(over.id) && stageOf(over.id) === stage) {
      const targetIndex = columns[stage].findIndex(
        (deal) => cardId(deal.id) === over.id,
      );
      if (targetIndex >= 0)
        next = moveDeal(columns, dealId, stage, targetIndex);
    }
    const index = next[stage].findIndex((deal) => deal.id === dealId);
    if (stage === origin.stage && index === origin.index) {
      restoreSavedBoard();
      return;
    }
    setOptimisticColumns(next);
    move.mutate(
      { dealId, stage, index },
      {
        onSuccess: (saved: PipelineBoard) => {
          queryClient.setQueryData(queryKeys.pipeline, saved);
          restoreSavedBoard();
        },
        onError: (error) => {
          setMoveError(`The move could not be saved. ${errorMessage(error)}`);
          restoreSavedBoard();
        },
      },
    );
  };

  const handleDragCancel = () => {
    dragOrigin.current = null;
    setActiveDealId(null);
    restoreSavedBoard();
  };

  const open = openTotals(columns);
  const activeDeal =
    activeDealId === null
      ? null
      : STAGES.flatMap((info) => columns[info.stage]).find(
          (deal) => deal.id === activeDealId,
        );

  return (
    <>
      <PageHeader
        eyebrow="Sales workspace / forecast"
        title="Pipeline"
        subtitle="Keep the next move clear, stage by stage."
        actions={
          <button
            type="button"
            className="button"
            onClick={() => setAddingTo('NEW')}
          >
            ＋ New deal
          </button>
        }
      />
      <section className="board-total" aria-label="Open pipeline totals">
        <div>
          <small>Open pipeline</small>
          <strong data-testid="board-open-value">
            {formatUsd(open.valueUsd)}
          </strong>
        </div>
        <div>
          <small>Expected revenue</small>
          <strong data-testid="board-expected-revenue">
            {formatUsd(open.expectedRevenueUsd)}
          </strong>
        </div>
        <div className="board-total-note">
          {plural(open.dealCount, 'open deal')} ·{' '}
          {move.isPending ? 'Saving…' : 'Saved locally'}
        </div>
      </section>
      {moveError && (
        <p className="form-error" role="alert">
          {moveError}
        </p>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <section className="board" aria-label="Pipeline board">
          {STAGES.map((info) => (
            <Lane
              key={info.stage}
              info={info}
              deals={columns[info.stage]}
              expanded={expandedStages.has(info.stage)}
              onToggleExpanded={() => toggleExpanded(info.stage)}
              onAdd={() => {
                setExpandedStages((current) =>
                  new Set(current).add(info.stage),
                );
                setAddingTo(info.stage);
              }}
            />
          ))}
        </section>
        <DragOverlay>
          {activeDeal ? (
            <article className="deal-card dragging">
              <DealCardContent deal={activeDeal} />
            </article>
          ) : null}
        </DragOverlay>
      </DndContext>
      <footer className="board-note">
        <span>Drag a card to change its stage or its place in a column.</span>
        <strong>Won and Lost are not part of the open forecast.</strong>
      </footer>
      {addingTo && (
        <DealForm
          key={addingTo}
          defaultStage={addingTo}
          onClose={() => setAddingTo(null)}
        />
      )}
    </>
  );
}
