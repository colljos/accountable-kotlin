package com.accountable

import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication

@SpringBootApplication
class AccountableApplication

fun main(args: Array<String>) {
    runApplication<AccountableApplication>(*args)
}
