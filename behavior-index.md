# Behavior index

Generated from the acceptance tests with `pnpm behavior:index`. Do not edit by hand.

| AC | Behavior | Test |
| --- | --- | --- |
| AC-001-1 | the Spanish home page is in Spanish and links to the blog | `tests/acceptance/F-001-base.spec.ts` |
| AC-001-2 | the English home page is in English and links to the English blog | `tests/acceptance/F-001-base.spec.ts` |
| AC-001-3 | the blog lists only published posts of its language, newest first | `tests/acceptance/F-001-base.spec.ts` |
| AC-001-4 | switching language on a translated post leads to its translation | `tests/acceptance/F-001-base.spec.ts` |
| AC-001-5 | switching language on an untranslated post leads to the home page of the other language | `tests/acceptance/F-001-base.spec.ts` |
| AC-001-6 | a missing route shows the not-found page | `tests/acceptance/F-001-base.spec.ts` |
