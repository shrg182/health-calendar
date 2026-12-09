# Reviewed rules and demo profiles — 2026-12-09

Release: 0.1.0-dev.50. See `four-pillar-shensha.md` for the reviewed rule table and the README for behavior and transfer limitations.

## Verification

Passed locally:
- Reviewed rule engine: monthly stem/branch targets, source-column exclusion, stem self-matches, all six independent 旬 mappings, missing-hour behavior, fixed natal day rules, generated targets, and Calendar182 conversion validation.
- Twelve-profile browser suite: four three-pillar examples, regular calendar/notes, isolated storage, separate real workspace, matching explanations, target preview/application, save/reload, settings and note import previews, manual origin/effect preservation, and 320–1280 px layout.
- Offline demo query URL reload with cached checker and unknown hour preserved.
- Two simulated cloud devices: profile/旬/origin round-trip; existing account separation, offline retry, dirty-edit and pending sign-out guards; unrelated metadata preserved.
- Existing note save/reload, export/delete/import, malformed import rejection, install help, offline reload, and mobile fit.
- Existing time-zone suite and five-language Kongwang color/repeat/hour tests.
- Versioned assets and offline cached results.
- JavaScript syntax, translation catalog, callback-token cleanup, and whitespace checks.

Two older suites (`shensha.cjs`, `shensha-pillars.cjs`) still target removed `#shensha-matches` / `#shensha-detail` markup and selected-hour controls. They fail at those obsolete selectors. Current matching/hour behavior is covered by `shensha-kongwang.cjs`, `shensha-timezone.cjs`, and the new browser suite; those legacy suites were not represented as passing.

## Personal data and cloud limits

A private Calendar182 computer-service export was captured outside this repository. It contains 48 active notes, one deleted current record, 115 retained older versions, and saved Shensha settings. Conversion validates without exposing contents. Private records are not included in this website release. Daymark imports only active current notes, reports omitted deletion/history counts, and keeps conflicts by default. The full original archive remains necessary for history/recovery. The source service has capture timestamps rather than original note timestamps; provenance in the archive states this.

The connected Health Calendar Supabase project was INACTIVE during this work. No production account import, real sign-in, cross-device sync, cloud restore, or credential changes were performed. Mock cloud checks do not establish live acceptance. Demo profiles are browser-local pseudo accounts, explicitly labeled; they do not simulate real credential recovery or claim cloud parity.
