package com.accountable.adapter.inbound.cli

import com.accountable.application.port.inbound.SampleDataUseCases
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.ApplicationArguments
import org.springframework.boot.ApplicationRunner
import org.springframework.boot.SpringApplication
import org.springframework.context.ConfigurableApplicationContext
import org.springframework.stereotype.Component
import kotlin.system.exitProcess

/**
 * Prepares the sample data when the app starts, according to `accountable.sample-data`:
 * - `seed-if-new` (default): fills a new database once and leaves existing data alone.
 * - `reset`: replaces all data with the sample data, then keeps running (used by the end-to-end tests).
 * - `reset-and-exit`: replaces all data with the sample data, then stops (used by `npm run seed`).
 */
@Component
class SampleDataRunner(
    private val sampleData: SampleDataUseCases,
    private val context: ConfigurableApplicationContext,
    @Value("\${accountable.sample-data:seed-if-new}") private val mode: String,
) : ApplicationRunner {
    private val log = LoggerFactory.getLogger(javaClass)

    override fun run(args: ApplicationArguments) {
        when (mode) {
            "seed-if-new" -> if (sampleData.seedIfNew()) log.info("Loaded the sample data into the new database.")
            "reset" -> {
                sampleData.reset()
                log.info("Reset the database to the sample data.")
            }
            "reset-and-exit" -> {
                sampleData.reset()
                println("The database has been reset to the sample data.")
                exitProcess(SpringApplication.exit(context))
            }
            else -> error("Unknown accountable.sample-data mode '$mode'. Use seed-if-new, reset or reset-and-exit.")
        }
    }
}
