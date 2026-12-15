package com.accountable.config

import kotlin.test.Test
import kotlin.test.assertContains
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse

class DatabaseUrlTest {
    @Test
    fun `should convert the session pooler's connection string to a JDBC URL that requires SSL`() {
        val url = DatabaseUrl.parse("postgresql://postgres.abcdefgh:s3cret@aws-0-eu-west-2.pooler.supabase.com:5432/postgres")

        assertEquals(
            DatabaseUrl(
                jdbcUrl = "jdbc:postgresql://aws-0-eu-west-2.pooler.supabase.com:5432/postgres?sslmode=require",
                username = "postgres.abcdefgh",
                password = "s3cret",
            ),
            url,
        )
    }

    @Test
    fun `should decode a password with @, colon and percent encoded in it, keeping a plus sign`() {
        val url = DatabaseUrl.parse("postgresql://postgres.abcdefgh:p%40ss%3Aw%25rd+1@db.example.com:5432/postgres")

        assertEquals("p@ss:w%rd+1", url.password)
        assertEquals("jdbc:postgresql://db.example.com:5432/postgres?sslmode=require", url.jdbcUrl)
    }

    @Test
    fun `should use the default port and still require SSL when the string has its own options`() {
        val url = DatabaseUrl.parse("postgres://postgres:secret@db.example.com/postgres?sslmode=disable")

        assertEquals("jdbc:postgresql://db.example.com:5432/postgres?sslmode=require", url.jdbcUrl)
    }

    @Test
    fun `should refuse a malformed value with a message that names DATABASE_URL`() {
        val malformed = listOf(
            "",
            "jdbc:postgresql://db.example.com:5432/postgres",
            "mysql://user:secret@db.example.com:3306/crm",
            "postgresql://db.example.com:5432/postgres",
            "postgresql://postgres:secret@db.example.com:5432/",
            "postgresql://postgres:100%sure@db.example.com:5432/postgres",
        )

        malformed.forEach { value ->
            val error = assertFailsWith<IllegalArgumentException>(value) { DatabaseUrl.parse(value) }
            assertContains(error.message.orEmpty(), "DATABASE_URL")
        }
    }

    @Test
    fun `should keep the password out of its printed form`() {
        val url = DatabaseUrl.parse("postgresql://postgres:s3cret@db.example.com:5432/postgres")

        assertFalse("s3cret" in url.toString())
    }
}
