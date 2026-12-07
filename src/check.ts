// Run: node src/check.ts  (Node 22.18+). Fails loudly if screening logic breaks.
import assert from "node:assert/strict";
import { BENEFITS, findBenefits } from "./benefits.ts";

const ids = (p: Parameters<typeof findBenefits>[0]) => findBenefits(p).map((m) => m.id);

// Low-income single parent renting, working, toddler, no child support
const sp = ids({ age: 31, children_ages: [2], single_parent: true, employment: "employed", housing: "rent", low_income: true, other_parent_pays_child_support: false });
for (const id of ["kindergeld", "kinderzuschlag", "wohngeld", "unterhaltsvorschuss", "grundsicherungsgeld"]) assert.ok(sp.includes(id), id);

// On Grundsicherungsgeld: no Wohngeld/KiZ, but BuT + Rundfunk exemption
const gs = ids({ children_ages: [8], housing: "rent", low_income: true, receives: ["grundsicherungsgeld"] });
assert.ok(!gs.includes("wohngeld") && !gs.includes("kinderzuschlag"));
assert.ok(gs.includes("bildung_und_teilhabe") && gs.includes("rundfunkbeitrag_befreiung"));

// ALG I needs 12 insured months
assert.ok(ids({ employment: "unemployed", insured_work_months_last_30: 14 }).includes("arbeitslosengeld"));
assert.ok(!ids({ employment: "unemployed", insured_work_months_last_30: 6 }).includes("arbeitslosengeld"));

// Pensioner with low income -> old-age basic income, not jobseeker support
const old = ids({ age: 72, employment: "retired", low_income: true });
assert.ok(old.includes("grundsicherung_alter") && !old.includes("grundsicherungsgeld"));

// Empty profile matches nothing; likely sorts before possible
assert.deepEqual(ids({}), []);
const s = findBenefits({ children_ages: [3, 20] }).map((m) => m.status);
assert.deepEqual(s, [...s].sort((a, b) => (a === b ? 0 : a === "likely" ? -1 : 1)));

assert.equal(new Set(BENEFITS.map((b) => b.id)).size, BENEFITS.length, "duplicate ids");
console.log("ok");
