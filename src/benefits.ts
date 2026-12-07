// Federal German social benefits: who they're for, where to apply, official sources.
// No euro amounts on purpose: they change yearly (e.g. Bürgergeld -> Grundsicherungsgeld on 2026-07-01).
// Official pages and calculators stay current; this file doesn't have to.

export const LAST_VERIFIED = "2026-12-07";

export type Profile = {
  age?: number;
  children_ages?: number[];
  single_parent?: boolean;
  employment?: "employed" | "self_employed" | "unemployed" | "student" | "apprentice" | "retired" | "unable_to_work";
  insured_work_months_last_30?: number;
  housing?: "rent" | "own" | "with_parents" | "other";
  low_income?: boolean; // income doesn't (fully) cover living + housing costs
  receives?: string[]; // benefit ids already received
  pregnant?: boolean;
  other_parent_pays_child_support?: boolean;
  care_grade?: number; // Pflegegrad 0-5
  permanently_unable_to_work?: boolean;
};

export type Match = { status: "likely" | "possible"; reasons: string[] };

export type Benefit = {
  id: string;
  name: string;
  name_en: string;
  summary: string;
  who: string;
  apply_at: string;
  official_url: string;
  calculator_url?: string;
  check: (p: Profile) => Match | null;
};

const kids = (p: Profile) => p.children_ages ?? [];
const gets = (p: Profile, id: string) => p.receives?.includes(id) ?? false;
const onBasicIncome = (p: Profile) => gets(p, "grundsicherungsgeld") || gets(p, "grundsicherung_alter");
const PENSION_AGE = 67; // ponytail: real Regelaltersgrenze depends on birth year (65-67); fine for screening

export const BENEFITS: Benefit[] = [
  {
    id: "kindergeld",
    name: "Kindergeld",
    name_en: "Child benefit",
    summary: "Monthly payment per child, regardless of parents' income.",
    who: "Parents of children under 18, or under 25 while the child is in school, training or university.",
    apply_at: "Familienkasse der Bundesagentur für Arbeit (online application available).",
    official_url: "https://www.arbeitsagentur.de/familie-und-kinder/kindergeld",
    check: (p) => {
      const minors = kids(p).filter((a) => a < 18).length;
      const young = kids(p).filter((a) => a >= 18 && a < 25).length;
      if (minors) return { status: "likely", reasons: [`${minors} child(ren) under 18`] };
      if (young) return { status: "possible", reasons: [`${young} child(ren) 18-24: eligible if in education or training`] };
      return null;
    },
  },
  {
    id: "kinderzuschlag",
    name: "Kinderzuschlag (KiZ)",
    name_en: "Child supplement for low-income families",
    summary: "Top-up for working parents whose income covers themselves but not their children. Opens access to Bildung und Teilhabe.",
    who: "Parents with children under 25 in the household who earn a minimum income but not enough for the whole family, and don't receive Grundsicherungsgeld.",
    apply_at: "Familienkasse der Bundesagentur für Arbeit.",
    official_url: "https://www.arbeitsagentur.de/familie-und-kinder/kinderzuschlag-verstehen",
    calculator_url: "https://www.arbeitsagentur.de/familie-und-kinder/kiz-lotse",
    check: (p) => {
      if (!kids(p).some((a) => a < 25) || onBasicIncome(p)) return null;
      if (p.low_income && (p.employment === "employed" || p.employment === "self_employed"))
        return { status: "likely", reasons: ["has children", "working but low income"] };
      if (p.low_income || p.low_income === undefined) return { status: "possible", reasons: ["has children; depends on income - check with the KiZ-Lotse"] };
      return null;
    },
  },
  {
    id: "wohngeld",
    name: "Wohngeld",
    name_en: "Housing benefit",
    summary: "Subsidy toward rent (Mietzuschuss) or owner housing costs (Lastenzuschuss).",
    who: "Renters and owner-occupiers with low income who do not receive Grundsicherungsgeld or Sozialhilfe (those already cover housing).",
    apply_at: "Wohngeldbehörde of your city or district.",
    official_url: "https://www.bmwsb.bund.de/DE/wohnen/wohngeld/wohngeld_node.html",
    calculator_url: "https://www.bmwsb.bund.de/Webs/BMWSB/DE/themen/stadt-wohnen/wohnraumfoerderung/wohngeld/wohngeldrechner-2025-artikel.html",
    check: (p) => {
      if (onBasicIncome(p) || (p.housing !== "rent" && p.housing !== "own")) return null;
      if (p.low_income) return { status: "likely", reasons: [`${p.housing === "rent" ? "renting" : "owner-occupier"} with low income`] };
      if (p.low_income === undefined) return { status: "possible", reasons: ["depends on income, rent and household size - use the Wohngeldrechner"] };
      return null;
    },
  },
  {
    id: "grundsicherungsgeld",
    name: "Grundsicherungsgeld (formerly Bürgergeld)",
    name_en: "Basic income support for jobseekers",
    summary: "Covers living costs plus rent and heating when income and savings are not enough. Replaced Bürgergeld on 2026-07-01.",
    who: "People aged 15 to pension age who are able to work at least 3 hours a day and cannot cover their needs themselves. Also usable as a top-up to low wages.",
    apply_at: "Your local Jobcenter (online application available).",
    official_url: "https://www.arbeitsagentur.de/arbeitslos-arbeit-finden/buergergeld",
    check: (p) => {
      if (gets(p, "grundsicherungsgeld") || p.permanently_unable_to_work) return null;
      if (p.age !== undefined && (p.age < 15 || p.age >= PENSION_AGE)) return null;
      if (p.employment === "student") return null; // ponytail: students are mostly excluded (BAföG instead); exceptions exist
      if (p.low_income) return { status: "likely", reasons: ["working age", "income does not cover needs"] };
      if (p.employment === "unemployed") return { status: "possible", reasons: ["unemployed; depends on income, savings and household"] };
      return null;
    },
  },
  {
    id: "arbeitslosengeld",
    name: "Arbeitslosengeld (ALG I)",
    name_en: "Unemployment insurance benefit",
    summary: "Insurance benefit based on your previous salary. Register as jobseeking as early as possible to avoid a waiting period.",
    who: "People who lost (or will lose) their job and had at least 12 months of insured employment in the last 30 months.",
    apply_at: "Agentur für Arbeit. Register 3 months before the job ends, or within 3 days of learning about it.",
    official_url: "https://www.arbeitsagentur.de/arbeitslos-arbeit-finden/arbeitslosengeld",
    check: (p) => {
      if (p.employment !== "unemployed" || gets(p, "arbeitslosengeld")) return null;
      const m = p.insured_work_months_last_30;
      if (m === undefined) return { status: "possible", reasons: ["unemployed; needs 12+ months insured work in the last 30 months"] };
      return m >= 12 ? { status: "likely", reasons: [`${m} insured work months in the last 30`] } : null;
    },
  },
  {
    id: "bafoeg",
    name: "BAföG",
    name_en: "Student and pupil financial aid",
    summary: "Support for university students and some pupils; for students partly a grant, partly an interest-free loan.",
    who: "Students in eligible programmes (and some pupils not living with parents); age limit at start of studies applies.",
    apply_at: "Amt für Ausbildungsförderung, online via BAföG Digital.",
    official_url: "https://www.xn--bafg-7qa.de/bafoeg/de/home/home_node.html",
    calculator_url: "https://www.bafoeg-digital.de",
    check: (p) => {
      if (p.employment !== "student" || gets(p, "bafoeg")) return null;
      return { status: p.age !== undefined && p.age >= 45 ? "possible" : "likely", reasons: ["student; amount depends on own and parents' income"] };
    },
  },
  {
    id: "berufsausbildungsbeihilfe",
    name: "Berufsausbildungsbeihilfe (BAB)",
    name_en: "Vocational training allowance",
    summary: "Support for apprentices whose training pay doesn't cover living costs.",
    who: "Apprentices in a first vocational training who generally don't live with their parents.",
    apply_at: "Agentur für Arbeit.",
    official_url: "https://www.arbeitsagentur.de/bildung/ausbildung/berufsausbildungsbeihilfe-bab",
    check: (p) => {
      if (p.employment !== "apprentice" || gets(p, "berufsausbildungsbeihilfe")) return null;
      if (p.housing === "with_parents") return { status: "possible", reasons: ["apprentice; living with parents only qualifies in exceptions"] };
      return { status: "likely", reasons: ["apprentice not living with parents"] };
    },
  },
  {
    id: "elterngeld",
    name: "Elterngeld",
    name_en: "Parental allowance",
    summary: "Replaces part of lost income while caring for a newborn. Apply within the first 3 months after birth - it is paid at most 3 months retroactively.",
    who: "Parents caring for their own baby who work less than 32 hours a week; a household income ceiling applies.",
    apply_at: "Elterngeldstelle of your federal state (many states accept ElterngeldDigital).",
    official_url: "https://familienportal.de/familienportal/familienleistungen/elterngeld",
    calculator_url: "https://familienportal.de/familienportal/rechner-antraege/elterngeldrechner",
    check: (p) => {
      if (gets(p, "elterngeld")) return null;
      if (kids(p).some((a) => a < 1)) return { status: "likely", reasons: ["child under 1"] };
      if (p.pregnant) return { status: "likely", reasons: ["expecting a baby - apply after birth"] };
      return null;
    },
  },
  {
    id: "unterhaltsvorschuss",
    name: "Unterhaltsvorschuss",
    name_en: "Child maintenance advance",
    summary: "The state pays child maintenance when the other parent doesn't, and claims it back from them.",
    who: "Single parents with a child under 18 who receives no or too little maintenance. For ages 12-17 extra conditions apply.",
    apply_at: "Unterhaltsvorschussstelle of your Jugendamt.",
    official_url: "https://familienportal.de/familienportal/familienleistungen/unterhaltsvorschuss",
    check: (p) => {
      if (!p.single_parent || p.other_parent_pays_child_support || gets(p, "unterhaltsvorschuss")) return null;
      const under12 = kids(p).some((a) => a < 12);
      const teen = kids(p).some((a) => a >= 12 && a < 18);
      if (under12) return { status: p.other_parent_pays_child_support === false ? "likely" : "possible", reasons: ["single parent with child under 12"] };
      if (teen) return { status: "possible", reasons: ["single parent with child 12-17; extra conditions apply"] };
      return null;
    },
  },
  {
    id: "mutterschaftsleistungen",
    name: "Mutterschaftsgeld",
    name_en: "Maternity pay",
    summary: "Income replacement during maternity protection (6 weeks before, 8 weeks after birth), topped up by the employer.",
    who: "Pregnant employees; amount depends on health insurance status.",
    apply_at: "Your statutory health insurance (Krankenkasse); otherwise the Bundesamt für Soziale Sicherung.",
    official_url: "https://familienportal.de/familienportal/familienleistungen/mutterschaftsleistungen",
    check: (p) => (p.pregnant && p.employment === "employed" ? { status: "likely", reasons: ["pregnant and employed"] } : null),
  },
  {
    id: "grundsicherung_alter",
    name: "Grundsicherung im Alter und bei Erwerbsminderung",
    name_en: "Basic income support in old age / for people unable to work",
    summary: "Covers living and housing costs when pension and other income are not enough. Children's income is only counted above a high threshold.",
    who: "People at pension age, or adults permanently unable to work, whose income and savings don't cover their needs.",
    apply_at: "Sozialamt of your city or district (the pension insurance also advises).",
    official_url: "https://www.bmas.de/DE/Soziales/Sozialhilfe/Leistungen-der-Sozialhilfe/leistungen-der-sozialhilfe.html",
    check: (p) => {
      if (gets(p, "grundsicherung_alter")) return null;
      const old = (p.age ?? 0) >= PENSION_AGE || p.employment === "retired";
      const unable = p.permanently_unable_to_work && (p.age ?? 18) >= 18;
      if (!old && !unable) return null;
      const why = old ? "pension age" : "permanently unable to work";
      if (p.low_income) return { status: "likely", reasons: [why, "low income"] };
      if (p.low_income === undefined) return { status: "possible", reasons: [why, "depends on income and savings"] };
      return null;
    },
  },
  {
    id: "bildung_und_teilhabe",
    name: "Bildung und Teilhabe (BuT)",
    name_en: "Education and participation package",
    summary: "School supplies, school trips, lunch, tutoring and club fees for children.",
    who: "Children and young people under 25 in households receiving Grundsicherungsgeld, Sozialhilfe, Kinderzuschlag or Wohngeld.",
    apply_at: "Jobcenter (for Grundsicherungsgeld) or the municipal BuT office.",
    official_url: "https://familienportal.de/familienportal/familienleistungen/bildung-und-teilhabe",
    check: (p) => {
      if (!kids(p).some((a) => a < 25)) return null;
      const via = ["grundsicherungsgeld", "grundsicherung_alter", "kinderzuschlag", "wohngeld"].filter((b) => gets(p, b));
      if (via.length) return { status: "likely", reasons: [`children and receives ${via.join(", ")}`] };
      if (p.low_income) return { status: "possible", reasons: ["children and low income; unlocked by KiZ or Wohngeld"] };
      return null;
    },
  },
  {
    id: "pflegegeld",
    name: "Pflegegeld",
    name_en: "Care allowance",
    summary: "Monthly payment when a person needing care is cared for at home by family or friends.",
    who: "People with Pflegegrad 2 or higher cared for at home. No Pflegegrad yet? Apply for an assessment.",
    apply_at: "Pflegekasse (part of the health insurance).",
    official_url: "https://www.bundesgesundheitsministerium.de/pflegegeld.html",
    check: (p) => {
      if (gets(p, "pflegegeld") || p.care_grade === undefined || p.care_grade < 1) return null;
      return p.care_grade >= 2
        ? { status: "likely", reasons: [`Pflegegrad ${p.care_grade}`] }
        : { status: "possible", reasons: ["Pflegegrad 1: no Pflegegeld, but a reassessment may raise the grade"] };
    },
  },
  {
    id: "rundfunkbeitrag_befreiung",
    name: "Befreiung vom Rundfunkbeitrag",
    name_en: "TV/radio licence fee exemption",
    summary: "Exemption from the household broadcasting fee for recipients of certain social benefits.",
    who: "Among others: recipients of Grundsicherungsgeld, Sozialhilfe / Grundsicherung im Alter, and BAföG or BAB if not living with parents.",
    apply_at: "Beitragsservice von ARD, ZDF und Deutschlandradio (online form).",
    official_url: "https://www.rundfunkbeitrag.de/buergerinnen_und_buerger/formulare/befreiung_oder_ermaessigung_beantragen/index_ger.html",
    check: (p) => {
      const via = ["grundsicherungsgeld", "grundsicherung_alter"].filter((b) => gets(p, b));
      if ((gets(p, "bafoeg") || gets(p, "berufsausbildungsbeihilfe")) && p.housing !== "with_parents") via.push("BAföG/BAB");
      return via.length ? { status: "likely", reasons: [`receives ${via.join(", ")}`] } : null;
    },
  },
];

export function findBenefits(p: Profile) {
  return BENEFITS.flatMap((b) => {
    const m = b.check(p);
    return m ? [{ id: b.id, name: b.name, name_en: b.name_en, ...m, apply_at: b.apply_at, official_url: b.official_url, calculator_url: b.calculator_url }] : [];
  }).sort((a, b) => (a.status === b.status ? 0 : a.status === "likely" ? -1 : 1));
}
