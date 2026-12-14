# Contacts

Part of the [Accountable product specification](../spec.md), which holds the rules that apply across the product.

## Contacts section

- **Contacts:** Searchable, sortable table, filterable by Lead, Qualified, or Customer, with add, edit, and delete actions. The detail view shows its organization, deals where it is the main contact, and a newest-first activity timeline.

## Contact record

- **Contact:** Name, email, phone, job title, optional organization, and status (Lead, Qualified, Customer). A lead is a contact with Lead status. Deleting requires confirmation and is blocked while any deal names the contact as its main contact. Once unlinked from those deals, deleting the contact also deletes its activities.

## Related

- [Organizations](organizations.md): what happens to a contact when its organization is deleted.
- [Deals](deals.md): a deal's main contact.
- [Activities](activities.md): the entries in a contact's timeline.
