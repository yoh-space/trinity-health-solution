# Food-composition import contract and runbook

Audit item #1, Phase A. The importer is built; production data is not.
No values in this document are nutrition data.

## Source first

Every import belongs to a `nutritionSources` record: exact name,
version, and jurisdiction of the official table supplied by the
founder/clinical governance. Sources land as `draft`. Guideline PDFs
in `AIReasources/` are reference guidance, not a composition table.

## CSV contract

One row per food, header row required:

```csv
canonicalName,nameAm,aliases,foodGroup,basis,servingLabel,servingGrams,energyKcal,proteinG,carbohydrateG,fatG,fiberG,sodiumMg,addedSugarG,allergens,ncdTags
```

- `aliases`, `allergens`, `ncdTags`: `|`-separated lists.
- `basis`: `per100g` or `perServing`; per-serving rows require
  `servingGrams > 0` and should carry a `servingLabel`.
- `nameAm` is required. Rows without an Amharic name are rejected;
  Amharic values are never invented or machine-filled.
- Allergens (controlled): egg, nuts, dairy, sesame, soy, gluten,
  fish, shellfish.
- NCD tags (controlled): balanced, highFiber, lowerSodium,
  lowerAddedSugar.
- Unknown tags, negative/impossible nutrients, added sugar above
  carbohydrate, and duplicate normalized names reject the row.
  Atwater energy mismatch is a warning for reviewer attention.

Validation lives in `packages/nutrition/src/foodImport.ts` and is
shared by the Convex importer and the future admin CSV preview.

## Import behaviour

- Admin-only (`requireActiveStaff admin`); batches cap at 200 rows.
- Identity is source + normalized canonical name. Re-import is
  idempotent and reports inserted / updated / unchanged / rejected
  per row with reasons and warnings.
- Import always lands `draft`. A changed approved/archived row is
  reported and **not** applied.
- Approval is a separate admin action (`setFoodEntryStatus`,
  `setNutritionSourceStatus`) stamping reviewer and date.
  Clinicians can list sources/entries for review; approval stays
  admin-only until clinical governance decides otherwise.

## Runbook (Phase C, when the table is supplied)

1. Create the source record (draft) with exact name/version/
   jurisdiction and source URL if any.
2. Convert the table to the CSV contract; keep the original file
   unchanged as provenance.
3. Import in batches of at most 200; save every import report.
4. Fix rejected rows at the source conversion, never by editing
   values to pass validation.
5. Clinical review of warnings, allergens, and Amharic names.
6. Approve source and entries explicitly; only then seed recipes.

## Admin Nutrition Studio (Phase B)

Admin → Catalog & Content Studio → Nutrition Studio:

1. Create/select the source (exact name, version, jurisdiction).
2. Upload the CSV; preview shows valid/rejected rows with the same
   validator the server runs. Fix rejected rows in the file.
3. Import valid rows — they land as draft in chunks of at most 200.
   The aggregated report can be downloaded; re-running the same file
   is safe because import is idempotent.
4. Review entries (status + source filters, search), then approve
   per entry or bulk-approve the selected page. Approval stamps the
   reviewer. Changed approved rows are reported on re-import, never
   silently applied.

## EFCT 2025 Phase C (2026-12-23)

Source: EPHI and FAO (2025), Ethiopian Food Composition Table 2025
(condensed table, per 100 g edible portion). Commercial use is
permitted with EPHI acknowledgement and no implied endorsement —
attribution must show wherever values are displayed.

The import contract now also carries optional `sourceCode`,
`ediblePortion`, `includesNonAfricanData`, and a `micronutrients`
object (33 components: minerals, vitamins, fatty-acid fractions,
water/ash, phytate, cholesterol). CSV columns use the same names.
Trace/<LOD source cells import as blank, never zero. Rows without
a Ge'ez Amharic name are held out of the draft import until the
naming pass; allergen/NCD annotation is a separate clinical step.
