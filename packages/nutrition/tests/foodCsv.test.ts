import assert from "node:assert/strict";
import test from "node:test";
import {
  parseFoodCompositionCsv,
  validateFoodImportBatch,
} from "../src/index.ts";

// Synthetic fixture only — never production data.
const HEADER =
  "canonicalName,nameAm,aliases,foodGroup,basis,servingLabel,servingGrams,energyKcal,proteinG,carbohydrateG,fatG,fiberG,sodiumMg,addedSugarG,allergens,ncdTags";

test("parses quoted fields, lists, CRLF and BOM", () => {
  const csv =
    "\uFEFF" +
    HEADER +
    "\r\n" +
    '"Test Lentils, dry",የሙከራ ምስር,test lentil|dry lentil,legumes,per100g,,,352,24.6,60.1,1.1,10.7,6,,,"highFiber|balanced"\r\n';
  const parsed = parseFoodCompositionCsv(csv);
  assert.deepEqual(parsed.errors, []);
  assert.equal(parsed.entries.length, 1);
  assert.equal(parsed.entries[0].line, 2);
  assert.equal(parsed.entries[0].row.canonicalName, "Test Lentils, dry");
  assert.deepEqual(parsed.entries[0].row.aliases, ["test lentil", "dry lentil"]);
  assert.deepEqual(parsed.entries[0].row.ncdTags, ["highFiber", "balanced"]);
  const validation = validateFoodImportBatch(parsed.entries.map((e) => e.row));
  assert.equal(validation.valid, 1);
});

test("header mismatch is a fatal, named error", () => {
  const parsed = parseFoodCompositionCsv("name,energy\nTest,10\n");
  assert.equal(parsed.entries.length, 0);
  assert.match(parsed.errors.map((e) => e.message).join(" "), /unknown column: name/);
  assert.match(
    parsed.errors.map((e) => e.message).join(" "),
    /missing required column: canonicalName/,
  );
});

test("numeric and column-count errors carry line numbers", () => {
  const csv = [
    HEADER,
    "Test Food,የሙከራ,,legumes,per100g,,,not-a-number,1,2,3,,,,,",
    "Short Row,የሙከራ,legumes",
  ].join("\n");
  const parsed = parseFoodCompositionCsv(csv);
  assert.equal(parsed.entries.length, 0);
  assert.match(parsed.errors[0].message, /energyKcal is not a number/);
  assert.equal(parsed.errors[0].line, 2);
  assert.match(parsed.errors[1].message, /expected 16 columns, found 3/);
  assert.equal(parsed.errors[1].line, 3);
});

test("missing Amharic name parses, then validator rejects it", () => {
  const csv = [
    HEADER,
    "Test Food,,,legumes,per100g,,,100,5,15,2,,,,,",
  ].join("\n");
  const parsed = parseFoodCompositionCsv(csv);
  assert.equal(parsed.entries.length, 1);
  const validation = validateFoodImportBatch(parsed.entries.map((e) => e.row));
  assert.equal(validation.rejected, 1);
  assert.match(validation.results[0].errors.join(" "), /nameAm is required/);
});
