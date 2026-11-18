# 상품과 수강 권한

`products` is the common sale record. `catalog_type` selects one of the
`product_physical_details`, `product_vod_details`, `product_digital_details`,
and `product_service_details` subtypes. Their primary keys are also foreign
keys to the parent. Database triggers create the selected subtype and reject
incompatible child rows or removal of the required child. The parent owns common sale/inventory fields only. Shipping flags, class,
weight and dimensions live in `product_physical_details`. `product_catalog`
is a read-only SQL projection for public API field names; it stores no data
and has no synchronization or write triggers. The legacy parent columns and
their synchronization triggers are removed by migration 043.

Courses and lessons are independent learning content. `course_products`
connects one or more courses to each VOD product. Saving a paid course can
create its product in the same database batch. Shared package links survive
ordinary course edits; the editor explicitly labels package-wide pricing.

Checkout records immutable course membership and duration in
`order_item_course_snapshots`. Payment delivery reads this snapshot, verifies
the order's owner and paid state, and creates one independently sourced
`course_access_grants` row per order item and course. Retries cannot duplicate
the grant or reactivate refunded access. VOD checkout requires a member and
one unit without variants, and does not reserve physical inventory.

`enrollments` owns progress and completion history. Its period columns are a
summary for compatibility and reporting, not the authorization decision.
Playback, progress, and assessment writes must check a currently active
grant. A gap between grants must remain inaccessible even if the enrollment
summary spans that gap. Full refunds revoke only grants from that order;
partial monetary refunds retain access pending an explicit administrator
decision because the current refund record does not allocate course items.

Administrators can create an external-payment or complimentary VOD order
without calling a payment provider. The amount, actor, reason, request hash,
course snapshot, payment record and durable paid event are saved atomically.
The UI also supports direct grants without an order and audited changes to
each grant's period and status. New screens use member name/email search.

Migration 041 is additive and retains every old order, enrollment and
progress record. Existing order provenance is kept when it can be joined to
an order item; otherwise the exact existing period is preserved as a legacy
grant. Recorded enrollment history supplies historical snapshots, and only
unpaid legacy orders may infer a snapshot from their current product links.
Paid orders with no recorded access are counted in `commerce_migration_notes`
instead of silently creating new access. Before production migration, retain
a local backup of the affected tables and validate the SQL against each
project's actual schema. Apply 041 before deploying code that queries it.


Digital products reference a private, versioned `digital_files` row from
`product_digital_details`. PDF/ZIP uploads (up to 10MB) go under `downloads/`,
which the public `/media` route does not serve. Checkout requires a member,
one item with no variants and a configured file, and records its file and
period in immutable `order_item_digital_snapshots`. A verified paid event
creates one `digital_access_grants` row per order item. File replacement
only affects new purchases. `/account/downloads` lists purchases; each
file response checks the logged-in owner, current status and dates, and is
served as a private, non-cacheable attachment. Full refunds revoke only
that order's grants; retries cannot reactivate revoked grants. Partial
refunds retain access, as with VOD.

Deploy normalization in this order: back up and shadow-validate both DBs,
apply 042 (expand), deploy and verify the normalized worker, then apply
043 (contract). Do not roll back to a worker requiring removed parent
columns after 043; recovery must use a compatible worker or the database
backup. Existing order item type/shipping fields are historical purchase
snapshots and intentionally remain unchanged.
