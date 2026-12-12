# Replaying the eight correction cases

These selected chains illustrate record linkage, field definitions and arithmetic. They do not measure how often announcements contain errors. The evidence files contain observations from the sources. Their dollar amounts are in dollars as published. Use decimal arithmetic and submit monetary answers as integer cents. A missing field is unknown. A reported zero is a separate observation.

## Announcement sources

The release links in each task are the original public URLs. Some clients receive HTTP 403 at those URLs. To verify the exact announcement text used for the December 11, 2026 review, use the [pinned public archive](https://huggingface.co/datasets/abigailhaddad/dod-daily-contracts/tree/eda1afa33be6fd02b8aef3a28685f1046c7abc0e) by Abigail Haddad. Each announcement locator gives the file number, date and zero-based row_index. The hash covers the UTF-8 bytes of that row’s text alone. The archive is another copy of the same government releases.

Download just the relevant file into a temporary folder. Use 00000, 00001 or 00002 as indicated.

```sh
part=00000
curl -fsSL "https://huggingface.co/datasets/abigailhaddad/dod-daily-contracts/resolve/eda1afa33be6fd02b8aef3a28685f1046c7abc0e/data/shard-$part.parquet" -o "shard-$part.parquet"
shasum -a 256 "shard-$part.parquet"
```

| File number | SHA-256 for the complete file |
|---|---|
| 00000 | `b082ecc752233ddb2f3e6b168bb8ad634fe99525e6df7dd8101734bb316b75fd` |
| 00001 | `c25e516129f77868887ecbdcda70ebc87e64c3463113cf16307181b4ae3114fd` |
| 00002 | `82e4b76777472fbea91af292a0fb0496d5e883edd60ba914779e36e2c23a4c60` |

Use the locator values in this DuckDB query. The example points to the first source of d001. Confirm that the link, row and paragraph digest all agree before comparing numbers.

```sql
SELECT link, row_index, sha256(text) AS paragraph_sha256, text
FROM 'shard-00000.parquet'
WHERE date = '2026-02-09' AND row_index = 0;
```

Each CSV row names its source and record. Publication dates are release dates. A reference date is the earlier date cited by a later notice and may refer to an announcement or award. A replacement amount applies only to the ID specified in the correction. Dollar strings preserve source grouping even when the punctuation is suspect. Dates use ISO format. Recipient names may omit business-location suffixes or punctuation.

## Federal records

The federal evidence captures selected fields on December 11, 2026. For awards and order totals, issue an HTTP GET to the API URL in the task. The order figures describe direct child awards. For actions use HTTP POST to [USAspending transactions](https://api.usaspending.gov/api/v2/transactions/) with Content-Type application/json. Replace the award ID below with the full generated ID in the task locator. Use limit 50 for d003 and d004, and 100 for d008.

```json
{"award_id":"REPLACE_WITH_FULL_GENERATED_ID","page":1,"limit":50,"sort":"action_date","order":"asc"}
```

Verify that the first transaction has modification_number equal to the string "0". The federal source hashes cover the full decoded HTTP response body before parsing JSON. The live API can change, including when an agency records new orders or edits metadata. Use the task CSV for a stable calculation. Document a changed source separately.

Across all cases, the base plus options value is an award field. An obligation is a different measure. Compare like fields where possible and label apparent differences conservatively when amounts cover different scopes.


## Recheck d009 through d016

These eight comparisons use seventeen announcement paragraphs and nine federal action rows. For each item, read the two release records and the transaction data in the corresponding `fresh-dNNN.csv`. The entries are public facts. Empty fields mean the column does not apply or the source did not provide the value.

### Find each announcement

The release links are the official pages. Automated requests may receive HTTP 403. For a stable alternative use the [pinned daily archive](https://huggingface.co/datasets/abigailhaddad/dod-daily-contracts/tree/eda1afa33be6fd02b8aef3a28685f1046c7abc0e/data) compiled by Abigail Haddad. Choose the file in `archive_shard`, then filter by `date` equal to `publication`, `row_index` equal to the supplied integer and `link` equal to the listed URL. Each selection should return exactly one record. Its SHA-256 is computed over the UTF-8 bytes of the stored `text` field with no added newline or whitespace changes. A matching hash identifies the paragraph in this snapshot. Fresh versions may differ.

```sql
-- Substitute the relevant shard, publication date, row index and article URL.
SELECT date, row_index, link, sha256(text) AS text_sha256
FROM read_parquet('shard-00000.parquet')
WHERE date = '2026-06-01' AND row_index = 3
  AND link = 'https://www.war.gov/News/Contracts/Contract/Article/4505747/contracts-for-june-1-2026/';
```

In the evidence CSV, `article_piid` preserves the printed identifier. `usd_in_print_order` gives dollars in reading order, including repeats. `dates_in_print_order` contains full calendar dates. A vertical bar separates individual tokens. The grouped Petroleum Traders notice includes other suppliers, so only that company’s ID and price are extracted. Publication dates can differ from dates of signature and performance.

Read the paragraph to identify what each amount measures. When the website is unavailable the following positions specify how to interpret the numerical extracts. Positions count from one.

| Case | Figure to compare |
|---|---|
| d009 | Take the first amount in each June release. Compare IDs against both transaction recipients. The separate April release supplies an additional identity check. |
| d010 | Compare the date at the end of the correction to the transaction date. The earlier notice names multiple companies. |
| d011 | Use the second amount in each paragraph for obligations. Use the first complete date in the original and the last date in the correction for service ends. |
| d012 | Use the first figure in each notice. The correction repeats the old figure after giving the revision. |
| d013 | Compare the original headline with the second figure in the correction. Inspect all three action measures. |
| d014 | Compare the second amount in each paragraph and the first full date in the correction against the initial federal action. |
| d015 | Compare the first amount in the original with the second amount in the correction. |
| d016 | Use the last amount and last full date in the correction. |

### Find each federal action

[USAspending’s API](https://api.usaspending.gov/docs/endpoints) provides both award summaries and transaction exports. The award links identify the contract. Current totals can include later modifications. To reproduce the individual rows, send the two JSON request files `fresh-contracts.json` and `fresh-idvs.json` separately as POST bodies with content type `application/json` to [the transaction download service](https://api.usaspending.gov/api/v2/download/transactions/). Poll each returned `status_url` and download its `file_url` once finished. Unzip the prime transaction CSV. Our December 11, 2026 Chicago retrieval contained 171 contract and 8 vehicle transactions. Match by `contract_transaction_unique_key` and verify `award_id_piid` and `modification_number`. Every case uses action 0 except d011, which uses P00004. The evidence files retain only the selected actions.

Use the action fields as labeled. `federal_action_obligation` is a commitment of funds. The two option columns distinguish what was exercised from what was possible. Treat empty option fields as absent. Convert printed USD to integer cents using decimal arithmetic. Round only as requested. Report the comparison even when neither notice agrees. An unexplained difference is a reason to inspect the signed agreement. It does not establish improper spending.

Public figures and wording can be revised. Retain the dated baseline and record differences separately. The [Treasury publication schedule](https://www.usaspending.gov/data/about-the-data-download.pdf#page=9) explains the 90-day delay for defense awards.
