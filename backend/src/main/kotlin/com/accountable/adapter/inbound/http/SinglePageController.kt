package com.accountable.adapter.inbound.http

import org.springframework.context.annotation.Configuration
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer

/**
 * Serves the frontend's page for every page address, such as `/deals/5`, so a reload or a shared link opens the
 * page and the frontend shows the right view. Addresses under `/api`, and files such as `/assets/app.js`, which
 * have a dot in their last part, are left alone.
 */
@Configuration(proxyBeanMethods = false)
class SinglePageController : WebMvcConfigurer {
    override fun addViewControllers(registry: ViewControllerRegistry) {
        listOf("/", "/{page:(?!api$)[a-z-]+}", "/{page:(?!api$)[a-z-]+}/{id:[^.]+}").forEach { address ->
            registry.addViewController(address).setViewName("forward:/index.html")
        }
    }
}
