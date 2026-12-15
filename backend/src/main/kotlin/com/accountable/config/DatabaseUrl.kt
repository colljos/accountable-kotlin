package com.accountable.config

import java.net.URLDecoder
import java.nio.charset.StandardCharsets

/**
 * The JDBC form of the `postgresql://user:password@host:port/database` connection string Supabase gives.
 * The user and password are percent-decoded, and the connection always requires SSL, so any options after `?`
 * in the original are left out.
 */
data class DatabaseUrl(val jdbcUrl: String, val username: String, val password: String) {
    override fun toString(): String = "DatabaseUrl(jdbcUrl=$jdbcUrl, username=$username, password=****)"

    companion object {
        private const val DEFAULT_PORT = "5432"

        // The password is matched greedily, so one that still has a raw @ or / in it is read up to the last @.
        private val CONNECTION_STRING =
            Regex("""^postgres(?:ql)?://([^:@/]+):(.+)@([^@/:?]+)(?::(\d+))?/([^/?]+)(?:\?.*)?$""")

        fun parse(connectionString: String): DatabaseUrl {
            val match = requireNotNull(CONNECTION_STRING.matchEntire(connectionString.trim())) {
                "DATABASE_URL must look like postgresql://user:password@host:5432/postgres. " +
                    "Copy the session pooler's connection string from Supabase's Connect dialog."
            }
            val (user, password, host, port, database) = match.destructured
            return DatabaseUrl(
                jdbcUrl = "jdbc:postgresql://$host:${port.ifEmpty { DEFAULT_PORT }}/$database?sslmode=require",
                username = percentDecode(user),
                password = percentDecode(password),
            )
        }

        // URLDecoder decodes form data, where + means a space; in a connection string it is a plain +.
        private fun percentDecode(text: String): String = try {
            URLDecoder.decode(text.replace("+", "%2B"), StandardCharsets.UTF_8)
        } catch (_: IllegalArgumentException) {
            throw IllegalArgumentException(
                "DATABASE_URL has a % that isn't followed by two hex digits. Write % as %25.",
            )
        }
    }
}
