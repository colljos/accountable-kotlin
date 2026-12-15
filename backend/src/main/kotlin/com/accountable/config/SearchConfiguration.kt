package com.accountable.config

import com.accountable.application.port.outbound.RecordSearch
import com.accountable.application.usecase.SearchService
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration

/** Wires the search use case to its adapter. */
@Configuration(proxyBeanMethods = false)
class SearchConfiguration {
    @Bean
    fun searchService(records: RecordSearch) = SearchService(records)
}
