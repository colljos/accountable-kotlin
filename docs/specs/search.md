# Search

Part of the [Accountable product specification](../spec.md), which holds the rules that apply across the product.

## Search box

- **Where:** The top bar has a search box on every page while someone is signed in.
- **What it finds:** Organizations, contacts, and deals whose name contains the text typed, anywhere in the name and in any case. It searches every record the team has, whoever added it.
- **Matching:** Spaces at the start and end are ignored, and an empty box shows no results. Every character matches itself, including `%` and `_`. Matching gives the same results on the H2 test databases as on Postgres.
- **Results:** Results show as the person types, grouped under Organizations, Contacts, and Deals, with up to five of each, sorted by name from A to Z. Contacts and deals show their organization beside the name. Choosing a result opens its detail view and clears the box.
- **States:** While results load it shows "Searching…". With no matches it shows "No organizations, contacts, or deals match" followed by the text typed. If the search fails it shows "Search isn't available. Try again."
- **Keyboard:** The arrow keys move through the results, Enter opens the one highlighted, and Escape closes the results.

## Related

- [Organizations](organizations.md), [Contacts](contacts.md), and [Deals](deals.md): the detail views a result opens.
- [Design and theme](design.md): how the search box looks in the top bar.
