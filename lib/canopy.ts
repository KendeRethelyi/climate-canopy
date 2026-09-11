import { z } from "zod";

export const MODEL_VERSION = "0.2.0";
export const REVIEWED = "2026-09-11";
export const REPOSITORY = "https://github.com/LivingPixel-pixel/climate-canopy";
export const CONTACT = "kendedanielrethelyi@gmail.com";
export const ATMOSFAIR_RATE = 30;
export const MAX_RECEIPT_DATA = 20 * 1024 * 1024;
export const SOURCES = {
  electricity: "https://www.umweltbundesamt.de/themen/co2-emissionen-pro-kilowattstunde-strom-2025-nur",
  methodology: "https://www.umweltbundesamt.de/publikationen/der-uba-co2-rechner-fuer-privatpersonen",
  calculator: "https://uba.co2-rechner.de/en_GB/",
  atmosfair: "https://www.atmosfair.de/en/faqs/on_co2_calculation/",
  registry: "https://www.goldstandard.org/impact-registry",
  climate: "https://www.unep.org/resources/emissions-gap-report-2025",
  enroads: "https://en-roads.climateinteractive.org/",
};

// Only electricity and the contribution price have a directly matched published
// value. The other factors are explicit prototype assumptions, not UBA factors.
export const FACTORS = {
  electricity: 0.344,
  heating: { gas: 0.202, oil: 0.266, district: 0.18, heatpump: 0.344 / 3, none: 0 } as Record<string, number>,
  car: { petrol: 0.192, diesel: 0.171, electric: 0.07, none: 0 } as Record<string, number>,
  transit: 0.041,
  shortFlight: 0.45,
  longFlight: 2.2,
  diet: { vegan: 1.1, vegetarian: 1.35, mixed: 1.8, meat: 2.5 } as Record<string, number>,
  spending: 0.32,
  homeAllowance: 0.25,
  thingsAllowance: 0.6,
  shared: 0.9,
};
export const QUICK_BANDS = [
  { key: "home", label: "Home", values: [1.1, 2.2, 4.1] },
  { key: "mobility", label: "Mobility", values: [0.5, 1.9, 4.2] },
  { key: "flights", label: "Flights", values: [0.1, 1.1, 3.6] },
  { key: "food", label: "Food", values: [1.1, 1.8, 2.6] },
  { key: "consumption", label: "Things", values: [1, 2.4, 4.4] },
] as const;
export const COLORS = ["#b1cf72", "#f2b35f", "#e4775f", "#77c7b6", "#9b8be8", "#d8d2b7"];
const finite = (max = 1_000_000) => z.number().finite().min(0).max(max);
export const daySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s => !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s, "Enter a valid date.");
const httpsLink = z.string().max(1500).refine(s => {
  if (!s) return true;
  try { const u = new URL(s); return u.protocol === "https:" && !u.username && !u.password; } catch { return false; }
}, "Use a full https:// link.");
export const receiptSchema = z.object({
  name: z.string().min(1).max(200),
  data: z.string().max(2_800_000).regex(/^data:(application\/pdf|image\/png|image\/jpeg);base64,[A-Za-z0-9+/=]+$/),
});
export type Receipt = z.infer<typeof receiptSchema>;
export const contributionSchema = z.object({
  id: z.string().min(1).max(100), organisation: z.enum(["Atmosfair", "Greenpeace", "Ecosia", "Other"]),
  amount: z.number().finite().positive().max(1_000_000), date: daySchema,
  certificateName: z.string().max(200).default(""),
  quantifiedKg: finite(100_000_000).nullable(),
  status: z.enum(["Self-reported", "Evidence attached", "Receipt saved", "Retirement reference", "Filename only"]),
  receipt: receiptSchema.optional(), reference: z.string().max(200).default(""),
  registryUrl: httpsLink.default(""), project: z.string().max(200).default(""),
  rateEuroPerTonne: z.number().finite().positive().max(100000).optional(),
}).transform(c => ({ ...c,
  // A browser entry cannot grant provider-confirmed verification.
  status: c.registryUrl ? "Retirement reference" as const : c.receipt ? "Receipt saved" as const : c.certificateName ? "Filename only" as const : "Self-reported" as const,
  quantifiedKg: c.organisation === "Atmosfair" ? c.amount / (c.rateEuroPerTonne ?? ATMOSFAIR_RATE) * 1000 : null,
}));
export type Contribution = z.infer<typeof contributionSchema>;
export const baselineSchema = z.object({
  total: finite(100000), categories: z.array(z.object({label: z.string().max(50), tonnes: finite(100000), color: z.string().regex(/^#[a-fA-F0-9]{6}$/)})).length(6),
  mode: z.enum(["Quick", "Detailed"]), savedAt: z.string().datetime(), modelVersion: z.string().max(30).optional(),
}).refine(b => Math.abs(b.categories.reduce((s,c)=>s+c.tonnes,0) - b.total) < 0.0001, "Baseline total does not match its categories.");
export type Baseline = z.infer<typeof baselineSchema>;
export type FootprintCategory = Baseline["categories"][number];
export const quickSchema = z.object({home:z.enum(["low","average","high"]),mobility:z.enum(["low","average","high"]),flights:z.enum(["low","average","high"]),food:z.enum(["low","average","high"]),consumption:z.enum(["low","average","high"])});
export type QuickAnswers = z.infer<typeof quickSchema>;
export type QuickKey = keyof QuickAnswers;
export const deepSchema = z.object({
  people:z.number().int().min(1).max(20), electricityKwh:finite(), heating:z.enum(["gas","oil","district","heatpump","none"]), heatingKwh:finite(),
  carKm:finite(), carType:z.enum(["petrol","diesel","electric","none"]), transitKm:finite(), shortFlights:finite(1000).int(), longFlights:finite(1000).int(),
  diet:z.enum(["vegan","vegetarian","mixed","meat"]), monthlySpend:finite(100000),
});
export type DeepAnswers = z.infer<typeof deepSchema>;
export const experimentSchema = z.object({
  id:z.string().min(1).max(100), actionId:z.string().max(100), title:z.string().min(1).max(200),
  target:z.number().finite().positive().max(1_000_000), unit:z.string().trim().min(1).max(60),
  direction:z.enum(["at-least","at-most"]), due:daySchema, started:daySchema,
  measurement:finite().nullable(), note:z.string().max(2000), status:z.enum(["active","completed"]),
  completedAt:daySchema.optional(),
}).refine(e => e.due >= e.started, "Review date must be on or after the start date.")
  .refine(e => e.status !== "completed" || (e.measurement !== null && e.note.trim().length >= 5 && !!e.completedAt && e.completedAt >= e.started && (e.direction === "at-least" ? e.measurement >= e.target : e.measurement <= e.target)), "A completed action needs a measured result that meets its target and a short evidence note.");
export type Experiment = z.infer<typeof experimentSchema>;
export type SuggestedAction = {id:string;title:string;horizon:string;why:string;firstStep:string;signal:string};
export const storeSchema = z.object({
  version:z.literal(4), baseline:baselineSchema.nullable(), history:z.array(baselineSchema).max(200),
  contributions:z.array(contributionSchema).max(200), experiments:z.array(experimentSchema).max(300),
  completedActions:z.array(z.string().max(100)).max(100), signedPetitions:z.array(z.string().max(100)).max(200),
  quickAnswers:quickSchema.optional(), deepAnswers:deepSchema.optional(),
}).refine(s => new Set(s.contributions.map(c=>c.id)).size === s.contributions.length && new Set(s.experiments.map(e=>e.id)).size === s.experiments.length, "Duplicate record IDs.")
  .refine(s => s.contributions.reduce((sum,c)=>sum+(c.receipt?.data.length??0),0)<=MAX_RECEIPT_DATA, "Receipt storage exceeds the 20 MB beta limit.");
export type CanopyStore = z.infer<typeof storeSchema>;
export function emptyStore():CanopyStore { return {version:4,baseline:null,history:[],contributions:[],experiments:[],completedActions:[],signedPetitions:[]}; }
export const today = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
export const totalOf = (categories:FootprintCategory[])=>categories.reduce((sum,c)=>sum+c.tonnes,0);
export function quickFootprint(answers:Record<QuickKey,string>):FootprintCategory[] {
  const valid=quickSchema.parse(answers);
  return [...QUICK_BANDS.map((q,i)=>({label:q.label,tonnes:q.values[["low","average","high"].indexOf(valid[q.key])],color:COLORS[i]})),{label:"Shared services",tonnes:FACTORS.shared,color:COLORS[5]}];
}
export function detailedFootprint(input:DeepAnswers):FootprintCategory[] {
  const v=deepSchema.parse(input);
  const values=[(v.electricityKwh*FACTORS.electricity+v.heatingKwh*FACTORS.heating[v.heating])/v.people/1000+FACTORS.homeAllowance,
    (v.carKm*FACTORS.car[v.carType]+v.transitKm*FACTORS.transit)/1000,
    v.shortFlights*FACTORS.shortFlight+v.longFlights*FACTORS.longFlight,FACTORS.diet[v.diet],v.monthlySpend*12*FACTORS.spending/1000+FACTORS.thingsAllowance,FACTORS.shared];
  return ["Home","Mobility","Flights","Food","Things","Shared services"].map((label,i)=>({label,tonnes:values[i],color:COLORS[i]}));
}
export function fundingBudget(tonnes:number, contributions:Contribution[], year:number) {
  const fundedKg=contributions.filter(c=>Number(c.date.slice(0,4))===year).reduce((sum,c)=>sum+(c.quantifiedKg??0),0);
  return {one:tonnes*ATMOSFAIR_RATE,two:tonnes*ATMOSFAIR_RATE*2,fundedKg,remaining:Math.max(0,tonnes-fundedKg/1000)*ATMOSFAIR_RATE};
}
export function duplicateContribution(items:Contribution[],candidate:Pick<Contribution,"organisation"|"reference"|"registryUrl">) {
  return items.some(c => (candidate.reference.trim() && c.organisation === candidate.organisation && c.reference.trim().toLowerCase() === candidate.reference.trim().toLowerCase()) || (candidate.registryUrl && c.registryUrl === candidate.registryUrl));
}
export function gardenStage(experiments:Experiment[]) { const count=experiments.filter(e=>e.status==="completed").length; return {count,stage:count>=5?2:count>=1?1:0}; }
