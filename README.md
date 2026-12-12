# Defense Contract Corrections

Trace a defense contract from its original announcement to the official correction. Compare both with the federal award record and see which figures describe a spending limit or a commitment.

[Read the ledger](https://loopfunder.github.io/defense-contract-corrections/) · [Choose a task on LoopFunder](https://loopfunder.com/help-build/defense-contract-corrections) · [Recheck the public data](REPRODUCE.md)

Announcement changes describe the public record. A contract ceiling is a limit on potential spending. The 16 cases are a selected sample. Frequency in this set cannot estimate prevalence.

## Contribute a comparison

1. Claim a case through the Desk. Read the corresponding [task](tasks/) and [evidence extract](evidence/). Follow its source locators and the reproduction notes.
2. Compute the fields independently. Use signed integers for money in the specified unit. Missing data stays unknown. Stop and report any contradiction with the saved snapshot through a repository issue. Include the source locator and calculation without personal details.
3. Write one compact UTF-8 JSON object and one trailing LF at the assigned path. Sort the keys at both levels. The example below uses a fictitious task.

```json
{"attested_original":true,"item":"d000","licence":"CC0-1.0","values":{"rows":42,"total_cents":-1200}}
```

4. With Node 22, run `node tools/desk-check/local.mjs data/d001/data.json` using your own case ID. Submit the exact bytes through the Desk. Keep the single-file submission free of commentary.

## What gets published

A trusted base checkout restricts each contribution to its slot. The verifier checks the content, units, licence and SHA-256 digests in [the reference manifest](desk/checks.json). The digests bind each task, evidence extract and comparison to a version. They cannot establish that the government data or our interpretation is correct. Creator review checks source identity, arithmetic, field definitions and limits. Silence leaves work on hold. Unsupported allegations, private details and unresolved source disagreements block publication. Correct errors by documenting a new source version and reviewing the affected comparisons.

The launch team runs the **lf-records-pilot** account for initial trials. Its submissions use the same gate and are separate from community participation. The reader displays only merged comparisons. Run `npm test` and `npm run build` locally to check the manifest and rebuild the reader without installing dependencies.

## Reuse

The original comparison records and original artwork use [CC0-1.0](LICENSE-ASSETS). The code uses [Apache-2.0](LICENSE). External publications retain their own terms. The evidence extracts contain selected factual fields for verification. Consult the linked publishers before redistributing source files.
