# Selected brands for Add Car

## Confirmed requirement
2026-10-23: The operator chose administrator-managed allowed brands in Brands & Models. Add Car must show only that saved list, rather than the full India catalogue or an Other make bypass.

## Behaviour
Authorised inventory staff open Choose brands for Add Car, search/check brand names and save. Suggestions combine the existing India catalogue with existing database brands; selecting a brand does not create brand records. The operator-wide list persists across sessions. No initial brands are guessed or selected. An empty list disables the Make dropdown and links to setup.

Saved selection controls only new car creation. Existing cars, public inventory, brand/model records and edit workflows remain available. New-car model choices still follow the chosen make. The configurator and legacy creation endpoints reject unselected makes before creation; selected names are matched case-insensitively with whitespace normalization. The check is admission policy, not retroactive deletion or cancellation of an already-admitted in-flight create.

## Permissions and validation
SUPER_ADMIN/ADMIN/INVENTORY_MANAGER may read/save selection. Save rechecks current active persisted role in a serializable transaction, compares expectedVersion, and writes an atomic audit entry. Stale concurrent saves return409. Names must be distinct after normalization, nonempty strings up to60characters; at most100entries. Empty list is a supported deliberate setting. Unknown fields/numeric-string coercion are rejected. Read routes are private/no-store.
