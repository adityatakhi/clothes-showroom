# Verification report

## Passed

- Production build completed.
- All three automated tests passed against both source and built applications.
- Public pages, catalogue filtering, scoped live search, homepage spotlight placement and discount calculations were checked.
- Owner workflow covered product creation, editing, publishing and removal, category and collection changes, image uploads and persistence after restarting.
- SEO checks covered canonical metadata, product structured data and excluding fictional products from indexing.
- Browser checks confirmed desktop homepage, live search results, wishlist saving and the featured product details. A 390px mobile preview confirmed the menu, collection navigation and colour filtering.
- Demo product images referenced by the catalogue were present locally.

## Local response sample

One localhost request per resource, including reading the response body, returned the following. These are single samples and do not represent a performance score.

| Resource | Status | Bytes | Time |
| --- | --- | --- | --- |
| Home | 200 | 20,925 | 147 ms |
| Collections | 200 | 7,126 | 14 ms |
| Search | 200 | 11,089 | 11 ms |
| Featured product | 200 | 11,071 | 9 ms |
| Campaign image | 200 | 215,290 | 31 ms |

## Launch checks

Real business contact information, approved product photographs and actual prices remain to be supplied. Verify the public HTTPS address, persistent storage and backup restoration on the chosen host before launch. No external enquiry was sent during testing.
