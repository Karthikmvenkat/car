# Contracts
- POST /quotations: {requestKey UUID,vehicleSlug,colourId?,phone,email,consent:true}. Strict whitelist/type/length, publication/colour check, canonical replay or conflict409, persistent quota429; response {reference,message} only.
- GET /quotations?page=1&limit=20&status=: current sales staff only, max50; {items,total,page,limit}. Rows contain snapshot/contact/status/version and revision metadata, never PDF bytes.
- GET /quotations/:id: current sales detail/revisions/snapshots, no binary data.
- POST /quotations/:id/status: {expectedVersion,status:NEW|CONTACTED|CLOSED}; active sales actor/version check plus audit.
- POST /quotations/:id/revisions: {expectedVersion,reviewed:true,customerName,customerLocation,issuerName,issuerAddress,issuerContact,validUntil YYYY-MM-DD,deliveryEstimate?,terms,items:[{label,note?,kind,amountPaise}]}. Server totals/context, PDF generation then atomic immutable revision/audit/version.
- GET /quotations/:id/revisions/:revisionId/pdf: current sales only; verified hash, application/pdf, attachment with server IDs, private/no-store/nosniff. No public artifact route.
- UI: accessible contact dialog with submitting/error/success states; staff table/status/pagination, Prepare -> Review -> Confirm/create PDF -> Download. No account/customer email sending/payment.


### Template v2 optional revision fields
`bankingDetails`: trimmed string, maximum 1000 characters; `companyRegistration`: trimmed string, maximum 300 characters; `vehicleImageDataUrl`: PNG/JPEG data URL, maximum 700000 characters/512 KB decoded/16 megapixels. Empty or omitted values remain valid for legacy clients. Server validates and converts the photo to a bounded metadata-free JPEG. No external URLs are loaded. These fields are included in staff review and the immutable revision; new revisions use templateVersion=2. Existing PDF downloads retain their original bytes.


### Reusable common settings
GET /api/quotations/settings and POST /api/quotations/settings are private/no-store and require current SALES_ROLES. They precede the :id routes. GET returns issuerName/address/contact, bankingDetails, companyRegistration, terms, validForDays, version, configured. POST accepts those common fields plus integer expectedVersion, never configured/version/customer/price/car fields.

Limits: issuerName1..150, issuerAddress1..500, issuerContact1..150, bankingDetails0..1000, companyRegistration0..300, terms1..3000, validForDays integer1..90. Unknown fields/raw numeric-string coercion are rejected. First successful save returns HTTP200/version1; subsequent saves compare the version and return409 if stale. No row returns operator-approved bootstrap suggestions with version0/configured=false; reads do not create records. Updates are audited atomically and never rewrite existing quotation snapshots/PDFs.

Newly prepared revisions now have templateVersion=3 (Option 2 design). Payloads and saved common-settings contract are unchanged; PDF attachments still use stored immutable bytes and verified hashes.
