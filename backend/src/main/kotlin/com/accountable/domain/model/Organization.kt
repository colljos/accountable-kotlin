package com.accountable.domain.model

data class Organization(
    val id: Long? = null,
    val name: String,
    val website: String = "",
    val industry: String = "",
    val notes: String = "",
    val authorship: Authorship,
) {
    fun validate(): Map<String, String> = buildMap {
        if (name.isBlank()) put("name", "Enter a name.")
    }
}
