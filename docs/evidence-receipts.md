# Offline evidence receipts (experimental)

The existing PermissionCourt prototype records a mandate, proposed action, signature evidence and consensus verdict. This companion tool creates a portable SHA-256 integrity receipt from an independently collected case record. It does not change the deployed contract or move funds.

## Reproduce

Requires Node.js 20+; no packages or network connection.

```sh
node tools/evidence-receipt.mjs --self-test
node tools/evidence-receipt.mjs create case.json > receipt.json
node tools/evidence-receipt.mjs verify receipt.json
```

The input object must contain exactly: network (genlayer-studionet-61999), contract, case_id, owner, mandate, action, signature, verdict, adjudication_tx. Use the actual observed values, not the synthetic self-test fixture, for real case evidence. Verdict must be ALLOW, DENY or UNCERTAIN. Independently confirm transaction finality and compare every field against the deployed contract's read methods before trusting the receipt.

## Verification boundary

A matching digest establishes internal consistency, not provenance or authenticity. An attacker who edits the record and recalculates its digest can produce a new valid receipt. To detect that substitution, compare the digest against an independently trusted reference. The tool does not verify blockchain state, finality, wallet ownership or EVM signatures. Signature-shaped strings are not proof of authorship. The existing Studio placeholder remains explicitly unverified. No real wallet data is needed for the self-test.

## Local test record

2026-12-08: Node.js v22.16.0, 13/13 offline checks passed on synthetic evidence. The checks cover stable field order, preservation of evidence text, identifier normalization, tampered actions and verdicts, schema validation, invalid network/transaction, and explicit authenticity limitations.

No new contract deployment or on-chain transaction is claimed. This work is separate from the previously accepted PermissionCourt prototype and is not a claim of eligibility for additional Portal rewards.

Reference: https://docs.genlayer.com/developers/intelligent-contracts/equivalence-principle (independent validation and stable decision fields).
