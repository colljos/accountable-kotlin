package com.accountable

import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication

/**
 * The profile for local test mode: an H2 database and a stand-in for Supabase Auth with a made-up test user,
 * for the end-to-end tests, ui-check and `npm run dev:local`. Without it, the app runs against Supabase.
 */
const val LOCAL_PROFILE = "local"

@SpringBootApplication
class AccountableApplication

fun main(args: Array<String>) {
    runApplication<AccountableApplication>(*args)
}
