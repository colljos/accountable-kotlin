package com.accountable.application.usecase

import com.accountable.application.port.inbound.Outcome
import com.accountable.application.port.inbound.PipelineBoard
import com.accountable.application.port.inbound.PipelineColumn
import com.accountable.application.port.inbound.PipelineUseCases
import com.accountable.application.port.outbound.DealRepository
import com.accountable.application.port.outbound.StageChangeRepository
import com.accountable.application.port.outbound.Transactions
import com.accountable.domain.model.DealStage
import com.accountable.domain.model.StageChange
import com.accountable.domain.service.PipelineOrdering
import com.accountable.domain.service.SalesMetrics

class PipelineService(
    private val deals: DealRepository,
    private val stageChanges: StageChangeRepository,
    private val dealSummaries: DealSummaries,
    private val transactions: Transactions,
    private val calendar: LocalCalendar,
) : PipelineUseCases {
    override fun board(): PipelineBoard {
        val allDeals = deals.findAll()
        val summaries = dealSummaries.summarize(allDeals).associateBy { it.deal.id }
        val stageTotals = SalesMetrics.stageTotals(allDeals).associateBy { it.stage }
        val columns = DealStage.entries.map { stage ->
            PipelineColumn(
                stage = stage,
                deals = PipelineOrdering.column(allDeals, stage).map { summaries.getValue(it.id) },
                totals = stageTotals.getValue(stage),
            )
        }
        return PipelineBoard(columns, SalesMetrics.openPipeline(allDeals))
    }

    override fun move(dealId: Long, stage: DealStage, index: Int): Outcome<PipelineBoard> {
        val deal = deals.findById(dealId) ?: return Outcome.NotFound("Deal $dealId was not found.")
        transactions.inTransaction {
            val changed = PipelineOrdering.move(deals.findAll(), dealId, stage, index, calendar.today())
            deals.saveAll(changed)
            if (deal.stage != stage) {
                stageChanges.save(
                    StageChange(
                        dealId = dealId,
                        fromStage = deal.stage,
                        toStage = stage,
                        occurredAt = calendar.now(),
                    ),
                )
            }
        }
        return Outcome.Success(board())
    }
}
