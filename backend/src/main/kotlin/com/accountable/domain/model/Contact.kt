package com.accountable.domain.model

enum class ContactStatus { LEAD, QUALIFIED, CUSTOMER }

data class Contact(
    val id: Long? = null,
    val name: String,
    val email: String = "",
    val phone: String = "",
    val jobTitle: String = "",
    val organizationId: Long? = null,
    val status: ContactStatus = ContactStatus.LEAD,
    val authorship: Authorship,
) {
    fun validate(): Map<String, String> = buildMap {
        if (name.isBlank()) put("name", "Enter a name.")
        if (email.isNotBlank() && !EMAIL_PATTERN.matches(email)) put("email", "Enter a valid email address.")
    }

    private companion object {
        val EMAIL_PATTERN = Regex("""^[^@\s]+@[^@\s]+\.[^@\s]+$""")
    }
}
