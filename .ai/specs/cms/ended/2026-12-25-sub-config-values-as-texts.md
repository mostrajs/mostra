# Config Values as Texts

**Date:** 2026-12-25
**Status:** done
**Task:** MOS-112
**Area:** backend
**Related:** [main-spec](../2026-11-04-main-spec.md) (D19, D29), [sub-admin-ui](../../media/2026-12-25-sub-admin-ui.md)

> Folder: `.ai/specs/cms/ended/`
> Filename: `2026-12-25-sub-config-values-as-texts.md`

## TLDR

A host writes a value of the config as a text, such as `type: "text"`, or as a member of its enum, such as `FieldType.TEXT`. The enums stay the one source of the values. It ships in 0.6.0.

## Problem

A string enum refuses its own texts, so a host had to import an enum for every `type`, `edit` or `stores`, although the config is otherwise plain data.

## Current State and Evidence

- `packages/cms/src/lib/config/admin-shared/types/` - the config types named the enums.
- Medusa does the same as this spec: the types in `@medusajs/types` are unions of texts, and the enums are in `@medusajs/utils`.
- A member of a string enum fits a union of the same texts, and a text does not fit the enum. So a type of texts takes both.

## Decisions

- **T1. A type that a host fills in takes the texts of the enum, written `` `${FieldType}` `` (user, 2026-12-25).** The values are not listed twice. Rejected: a union of texts written by hand, as it could differ from the enum. Rejected: a union in place of the enum, as existing configs use the enum.
- **T2. The texts end where the registry is built (user, 2026-12-25).** The config types, a media provider's `stores` and `by`, and the functions that read the raw config have them. The registry, the Admin, the API and the plugin's own code keep the enums.

## Target Behavior

- `type` of a field, a layout node and a table's action, `edit`, `position`, `validationScope` and `stores` take a text or a member of the enum.
- TypeScript refuses a text outside the set.
- A config written with enums compiles and works as before.

## Proposed Solution

The config types name `` `${Enum}` ``. The functions that build the registry convert a value with `as Enum`, because both are the same text at runtime. `RegistryLayoutSection` omits `position` and `edit` of the config's section and declares them with the enums, as an intersection of a text and an enum is `never`.

**Out of scope:** `mostra_status` in a host's own writes, and the inputs of `@mostrajs/cms/workflows`. They still take enums.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| A text outside the set | The typecheck fails | `@ts-expect-error` in `define-config.unit.spec.ts` |
| Fields in a constant of their own, with no type | TypeScript widens `"text"` to `string` and refuses it in the config. The host adds `satisfies` or `as const` | The docs PR says it |
| Host code that assigns a value of a config type to an enum type | It stops compiling | The changeset gives the new type, and does not call the change breaking (user, 2026-12-25) |
| A media provider that types `stores` and `by` with `MediaReference` | It compiles as before | Typecheck of a sample provider (2026-12-25) |

## Risks, Rollout, and Rollback

The change is in types only, so stored data and answers of the API stay the same. Rollout: with 0.6.0. Rollback: revert the types, which breaks a config already written with texts.

## Dependencies

None.

## Acceptance Criteria

- [x] A config in texts and the same config in enum members both compile and are equal.
- [x] A text outside the set does not compile.

## Phasing

### Phase 1 - Texts in the config

**Goal:** a host writes a config without enums.

**Prerequisites:** None

**Exit gate:** the validation gate passes.

## Implementation Plan

1. **P1.1 - The config types take texts**
   - **Outcome:** the values in "Target Behavior" take both forms.
   - **Areas:** `packages/cms/src/lib/`
   - **Changes:** the types, the checks of the raw config, and the conversion where the registry is built.
   - **Verification:** the gate, with the cases in `lib/config/__tests__/define-config.unit.spec.ts`.
   - **Verified:** the gate and `yarn test:admin` pass (2026-12-25).

After the release, a docs PR from `docs/feat-config-values-as-texts` writes the examples in texts, and a PR to the Mostra skills changes the rule that refuses them.

## Short Tracker

- `done` - P1.1

## Short Changelog

- 2026-12-25 - Created and closed. The docs and the skills moved to the main spec's Implementation Order.
