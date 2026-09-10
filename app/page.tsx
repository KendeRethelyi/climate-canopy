"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Check,
  CircleDollarSign,
  CloudSun,
  Earth,
  ExternalLink,
  FileCheck2,
  Flame,
  HandHeart,
  HeartHandshake,
  Home as HomeIcon,
  Info,
  Leaf,
  ReceiptText,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sprout,
  TrainFront,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Toaster } from "@/components/ui/sonner";

type View = "footprint" | "impact" | "policies" | "act";
type QuickKey = "home" | "mobility" | "flights" | "food" | "consumption";
type FootprintCategory = { label: string; tonnes: number; color: string };
type Baseline = {
  total: number;
  categories: FootprintCategory[];
  mode: "Quick" | "Detailed";
  savedAt: string;
};
type Contribution = {
  id: string;
  organisation: string;
  amount: number;
  date: string;
  certificateName: string;
  quantifiedKg: number | null;
  status: "Self-reported" | "Evidence attached";
};
type DeepAnswers = {
  people: number;
  electricityKwh: number;
  heating: string;
  heatingKwh: number;
  carKm: number;
  carType: string;
  transitKm: number;
  shortFlights: number;
  longFlights: number;
  diet: string;
  monthlySpend: number;
};
type PolicyKey = "power" | "efficiency" | "transport" | "methane" | "nature";

const categoryColors = ["#c9f45a", "#f2b35f", "#e4775f", "#77c7b6", "#9b8be8", "#d8d2b7"];

const quickQuestions: Array<{
  key: QuickKey;
  label: string;
  prompt: string;
  options: Array<{ value: string; label: string; tonnes: number }>;
}> = [
  {
    key: "home",
    label: "Home",
    prompt: "How energy-intensive is your home?",
    options: [
      { value: "low", label: "Efficient", tonnes: 1.1 },
      { value: "average", label: "Average", tonnes: 2.2 },
      { value: "high", label: "Energy-heavy", tonnes: 4.1 },
    ],
  },
  {
    key: "mobility",
    label: "Mobility",
    prompt: "How do you usually get around?",
    options: [
      { value: "low", label: "Bike + transit", tonnes: 0.5 },
      { value: "average", label: "Mixed", tonnes: 1.9 },
      { value: "high", label: "Mostly car", tonnes: 4.2 },
    ],
  },
  {
    key: "flights",
    label: "Flights",
    prompt: "How often do you fly in a year?",
    options: [
      { value: "low", label: "Rarely", tonnes: 0.1 },
      { value: "average", label: "1 to 2 trips", tonnes: 1.1 },
      { value: "high", label: "Often", tonnes: 3.6 },
    ],
  },
  {
    key: "food",
    label: "Food",
    prompt: "Which eating pattern is closest?",
    options: [
      { value: "low", label: "Mostly plants", tonnes: 1.1 },
      { value: "average", label: "Mixed diet", tonnes: 1.8 },
      { value: "high", label: "Meat-heavy", tonnes: 2.6 },
    ],
  },
  {
    key: "consumption",
    label: "Things",
    prompt: "How much do you buy new?",
    options: [
      { value: "low", label: "Only essentials", tonnes: 1.0 },
      { value: "average", label: "Sometimes", tonnes: 2.4 },
      { value: "high", label: "Frequently", tonnes: 4.4 },
    ],
  },
];

const navItems: Array<{ id: View; label: string; icon: typeof Activity }> = [
  { id: "footprint", label: "Footprint", icon: Activity },
  { id: "impact", label: "Impact", icon: BarChart3 },
  { id: "policies", label: "Policies", icon: Scale },
  { id: "act", label: "Act", icon: HandHeart },
];

const organisationOptions = ["Atmosfair", "Greenpeace", "Ecosia", "Other"];

const petitions = [
  {
    id: "water",
    title: "Protect clean water",
    description: "Ask Germany to strengthen fertilizer rules and protect groundwater and the Baltic Sea.",
    href: "https://act.greenpeace.de/wasser-schuetzen",
    theme: "Water + agriculture",
  },
  {
    id: "wealth-tax",
    title: "Tax extreme wealth for climate action",
    description: "Support a German billionaire tax designed to help finance climate protection and public services.",
    href: "https://act.greenpeace.de/milliardaerssteuer",
    theme: "Climate finance",
  },
  {
    id: "vw-case",
    title: "Support the climate case against VW",
    description: "Back the call for Volkswagen to move faster away from combustion-engine vehicles.",
    href: "https://act.greenpeace.de/vw-klage",
    theme: "Clean transport",
  },
];

const countryPolicies: Record<string, Array<{ title: string; sector: string; impact: string; detail: string }>> = {
  Global: [
    { title: "Clean power buildout", sector: "Energy", impact: "Very high", detail: "Scale zero-carbon electricity while retiring unabated coal." },
    { title: "Methane action", sector: "Short-lived gases", impact: "Very high", detail: "Cut fossil leaks, waste emissions and agricultural methane." },
    { title: "Efficiency first", sector: "Demand", impact: "High", detail: "Use less energy in buildings, industry and transport." },
  ],
  Germany: [
    { title: "Grid, wind and solar", sector: "Power", impact: "High", detail: "Accelerate permits, storage and transmission for clean electricity." },
    { title: "Clean heat at scale", sector: "Buildings", impact: "High", detail: "Renovate buildings and replace fossil heating with efficient systems." },
    { title: "Shift everyday travel", sector: "Transport", impact: "High", detail: "Combine electrification with rail, transit, cycling and fewer vehicle kilometres." },
  ],
  "United States": [
    { title: "Clean electricity standard", sector: "Power", impact: "Very high", detail: "Replace coal and gas generation with clean supply and firm capacity." },
    { title: "Methane leak controls", sector: "Oil + gas", impact: "High", detail: "Detect and repair leaks throughout fossil-fuel infrastructure." },
    { title: "Vehicle efficiency + EVs", sector: "Transport", impact: "High", detail: "Tighten standards while expanding charging and public transport." },
  ],
  India: [
    { title: "Clean grids for growth", sector: "Power", impact: "Very high", detail: "Meet rising electricity demand with renewables, storage and stronger grids." },
    { title: "Low-carbon industry", sector: "Industry", impact: "High", detail: "Improve material efficiency and deploy cleaner steel and cement processes." },
    { title: "Efficient cooling", sector: "Buildings", impact: "High", detail: "Pair efficient equipment with passive cooling and low-impact refrigerants." },
  ],
  Brazil: [
    { title: "End deforestation", sector: "Land", impact: "Very high", detail: "Enforce forest protection while supporting Indigenous and local stewardship." },
    { title: "Restore ecosystems", sector: "Land", impact: "High", detail: "Recover native forests and degraded land without weakening food security." },
    { title: "Lower agricultural methane", sector: "Food", impact: "High", detail: "Improve livestock, manure and rice practices while reducing waste." },
  ],
};

const policyLabels: Record<PolicyKey, { label: string; hint: string; coefficient: number }> = {
  power: { label: "Clean electricity", hint: "Renewables, grids and coal phase-down", coefficient: 0.34 },
  efficiency: { label: "Energy efficiency", hint: "Buildings, industry and appliances", coefficient: 0.18 },
  transport: { label: "Clean transport", hint: "Electrification and fewer car kilometres", coefficient: 0.15 },
  methane: { label: "Methane reduction", hint: "Energy leaks, waste and agriculture", coefficient: 0.24 },
  nature: { label: "Protect ecosystems", hint: "End deforestation and restore land", coefficient: 0.12 },
};

const actionLibrary: Record<string, Array<{ id: string; title: string; detail: string }>> = {
  Home: [
    { id: "home-heat", title: "Turn heating down by 1°C", detail: "A small temperature change can reduce heating demand." },
    { id: "home-power", title: "Choose verified green power", detail: "Check whether your tariff adds renewable capacity." },
    { id: "home-audit", title: "Find your biggest heat leak", detail: "Inspect windows, roof and heating controls before buying technology." },
  ],
  Mobility: [
    { id: "mobility-carfree", title: "Plan one car-free day each week", detail: "Replace the easiest repeat journey first." },
    { id: "mobility-rail", title: "Compare rail before driving", detail: "Use time, cost and emissions together when choosing." },
    { id: "mobility-bike", title: "Try an e-bike route", detail: "Test a practical commute before changing your routine." },
  ],
  Flights: [
    { id: "flight-rail", title: "Replace one short flight", detail: "Check overnight and high-speed rail alternatives." },
    { id: "flight-combine", title: "Combine distant trips", detail: "Fewer, longer visits can reduce repeated flights." },
    { id: "flight-budget", title: "Set an annual flight budget", detail: "Decide before booking pressure appears." },
  ],
  Food: [
    { id: "food-plant", title: "Make five meals plant-first", detail: "Change repeat meals instead of chasing perfection." },
    { id: "food-beef", title: "Swap one beef meal", detail: "Target higher-impact foods first." },
    { id: "food-waste", title: "Plan a leftovers evening", detail: "Prevent avoidable food waste each week." },
  ],
  Things: [
    { id: "things-pause", title: "Use a 7-day purchase pause", detail: "Wait before buying non-essential new items." },
    { id: "things-repair", title: "Repair one item", detail: "Extend the life of something you already own." },
    { id: "things-used", title: "Search second-hand first", detail: "Try used markets before purchasing new." },
  ],
  "Shared services": [
    { id: "shared-policy", title: "Support one structural policy", detail: "Public systems shape choices available to everyone." },
    { id: "shared-local", title: "Join a local climate group", detail: "Collective action can change institutions." },
    { id: "shared-vote", title: "Check representatives' climate records", detail: "Track promises and implementation separately." },
  ],
};

const defaultQuick: Record<QuickKey, string> = {
  home: "average",
  mobility: "average",
  flights: "average",
  food: "average",
  consumption: "average",
};

const defaultDeep: DeepAnswers = {
  people: 2,
  electricityKwh: 2800,
  heating: "gas",
  heatingKwh: 10000,
  carKm: 8000,
  carType: "petrol",
  transitKm: 2500,
  shortFlights: 1,
  longFlights: 0,
  diet: "mixed",
  monthlySpend: 450,
};

function quickFootprint(answers: Record<QuickKey, string>): FootprintCategory[] {
  const calculated = quickQuestions.map((question, index) => ({
    label: question.label,
    tonnes: question.options.find((option) => option.value === answers[question.key])?.tonnes ?? 0,
    color: categoryColors[index],
  }));
  return [...calculated, { label: "Shared services", tonnes: 0.9, color: categoryColors[5] }];
}

function detailedFootprint(values: DeepAnswers): FootprintCategory[] {
  const people = Math.max(1, values.people || 1);
  const heatingFactors: Record<string, number> = { gas: 0.202, oil: 0.266, district: 0.18, heatpump: 0.09, none: 0 };
  const carFactors: Record<string, number> = { petrol: 0.192, diesel: 0.171, electric: 0.07, none: 0 };
  const dietFactors: Record<string, number> = { vegan: 1.1, vegetarian: 1.35, mixed: 1.8, meat: 2.5 };
  const home = ((Math.max(0, values.electricityKwh) * 0.344) + (Math.max(0, values.heatingKwh) * (heatingFactors[values.heating] ?? 0.202))) / people / 1000 + 0.25;
  const mobility = (Math.max(0, values.carKm) * (carFactors[values.carType] ?? 0.192) + Math.max(0, values.transitKm) * 0.041) / 1000;
  const flights = Math.max(0, values.shortFlights) * 0.45 + Math.max(0, values.longFlights) * 2.2;
  const food = dietFactors[values.diet] ?? 1.8;
  const things = Math.max(0, values.monthlySpend) * 12 * 0.32 / 1000 + 0.6;
  return [
    { label: "Home", tonnes: home, color: categoryColors[0] },
    { label: "Mobility", tonnes: mobility, color: categoryColors[1] },
    { label: "Flights", tonnes: flights, color: categoryColors[2] },
    { label: "Food", tonnes: food, color: categoryColors[3] },
    { label: "Things", tonnes: things, color: categoryColors[4] },
    { label: "Shared services", tonnes: 0.9, color: categoryColors[5] },
  ];
}

function totalOf(categories: FootprintCategory[]) {
  return categories.reduce((sum, item) => sum + item.tonnes, 0);
}

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(`${value}T12:00:00`));
  } catch {
    return value;
  }
}

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}

export default function Home() {
  const [activeView, setActiveView] = useState<View>("footprint");
  const [testMode, setTestMode] = useState("quick");
  const [quickAnswers, setQuickAnswers] = useState(defaultQuick);
  const [deepAnswers, setDeepAnswers] = useState(defaultDeep);
  const [baseline, setBaseline] = useState<Baseline | null>(null);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [completedActions, setCompletedActions] = useState<string[]>([]);
  const [signedPetitions, setSignedPetitions] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [contributionOpen, setContributionOpen] = useState(false);
  const [organisation, setOrganisation] = useState("Atmosfair");
  const [amount, setAmount] = useState(15);
  const [contributionDate, setContributionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [certificateName, setCertificateName] = useState("");
  const [policyCountry, setPolicyCountry] = useState("Global");
  const [policyLevels, setPolicyLevels] = useState<Record<PolicyKey, number>>({
    power: 35,
    efficiency: 25,
    transport: 20,
    methane: 20,
    nature: 25,
  });

  const quickCategories = useMemo(() => quickFootprint(quickAnswers), [quickAnswers]);
  const detailedCategories = useMemo(() => detailedFootprint(deepAnswers), [deepAnswers]);
  const visibleCategories = testMode === "quick" ? quickCategories : detailedCategories;
  const visibleTotal = totalOf(visibleCategories);
  const workingBaseline = baseline ?? {
    total: totalOf(quickCategories),
    categories: quickCategories,
    mode: "Quick" as const,
    savedAt: "Not saved yet",
  };
  const largestCategory = [...workingBaseline.categories].sort((a, b) => b.tonnes - a.tonnes)[0];
  const suggestedActions = actionLibrary[largestCategory.label] ?? actionLibrary.Home;
  const totalDonated = contributions.reduce((sum, item) => sum + item.amount, 0);
  const quantifiedKg = contributions.reduce((sum, item) => sum + (item.quantifiedKg ?? 0), 0);
  const evidenceCount = contributions.filter((item) => item.certificateName).length;
  const scenarioTemperature = Math.max(
    1.5,
    2.8 - (Object.keys(policyLevels) as PolicyKey[]).reduce(
      (sum, key) => sum + (policyLevels[key] / 100) * policyLabels[key].coefficient,
      0,
    ),
  );
  const scenarioScore = Math.round(Object.values(policyLevels).reduce((sum, value) => sum + value, 0) / 5);

  const changeView = useCallback((view: View) => {
    setActiveView(view);
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const storedBaseline = localStorage.getItem("climate-canopy-v3-baseline");
        const storedContributions = localStorage.getItem("climate-canopy-v3-contributions");
        const storedActions = localStorage.getItem("climate-canopy-v3-actions");
        const storedPetitions = localStorage.getItem("climate-canopy-v3-petitions");
        if (storedBaseline) setBaseline(JSON.parse(storedBaseline));
        if (storedContributions) setContributions(JSON.parse(storedContributions));
        if (storedActions) setCompletedActions(JSON.parse(storedActions));
        if (storedPetitions) setSignedPetitions(JSON.parse(storedPetitions));
      } catch {
        toast.error("Some saved device data could not be read.");
      } finally {
        setHydrated(true);
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (baseline) localStorage.setItem("climate-canopy-v3-baseline", JSON.stringify(baseline));
    localStorage.setItem("climate-canopy-v3-contributions", JSON.stringify(contributions));
    localStorage.setItem("climate-canopy-v3-actions", JSON.stringify(completedActions));
    localStorage.setItem("climate-canopy-v3-petitions", JSON.stringify(signedPetitions));
  }, [baseline, completedActions, contributions, hydrated, signedPetitions]);

  const saveBaseline = useCallback((mode: "Quick" | "Detailed", categories: FootprintCategory[]) => {
    const next: Baseline = {
      total: totalOf(categories),
      categories,
      mode,
      savedAt: new Date().toISOString(),
    };
    setBaseline(next);
    toast.success(`${mode} baseline saved on this device.`);
  }, []);

  const addContributionRecord = useCallback((record: Omit<Contribution, "id">) => {
    const next = { ...record, id: makeId() };
    setContributions((current) => [next, ...current]);
    return next;
  }, []);

  const handleContribution = (event: FormEvent) => {
    event.preventDefault();
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter an amount greater than zero.");
      return;
    }
    addContributionRecord({
      organisation,
      amount,
      date: contributionDate,
      certificateName,
      quantifiedKg: organisation === "Atmosfair" ? (amount / 30) * 1000 : null,
      status: certificateName ? "Evidence attached" : "Self-reported",
    });
    setContributionOpen(false);
    setCertificateName("");
    toast.success("Climate contribution added to your ledger.");
  };

  const toggleCompleted = useCallback((id: string, checked: boolean) => {
    setCompletedActions((current) => checked ? Array.from(new Set([...current, id])) : current.filter((item) => item !== id));
  }, []);

  const togglePetition = useCallback((id: string, checked: boolean) => {
    setSignedPetitions((current) => checked ? Array.from(new Set([...current, id])) : current.filter((item) => item !== id));
  }, []);

  useEffect(() => {
    type ModelTool = {
      name: string;
      title: string;
      description: string;
      inputSchema: Record<string, unknown>;
      annotations?: Record<string, boolean>;
      execute: (input: Record<string, unknown>) => Promise<Record<string, unknown>>;
    };
    type ModelContext = { registerTool: (tool: ModelTool, options?: { signal?: AbortSignal }) => void | Promise<void> };
    const context = (document as Document & { modelContext?: ModelContext }).modelContext;
    if (!context?.registerTool) return;
    const lifecycle = new AbortController();
    const register = (tool: ModelTool) => {
      try {
        void Promise.resolve(context.registerTool(tool, { signal: lifecycle.signal })).catch(() => undefined);
      } catch {
        return;
      }
    };
    register({
      name: "calculate_quick_footprint",
      title: "Calculate quick footprint",
      description: "Calculate and save the visible quick annual footprint estimate from five lifestyle answers.",
      inputSchema: {
        type: "object",
        properties: {
          home: { type: "string", enum: ["low", "average", "high"] },
          mobility: { type: "string", enum: ["low", "average", "high"] },
          flights: { type: "string", enum: ["low", "average", "high"] },
          food: { type: "string", enum: ["low", "average", "high"] },
          consumption: { type: "string", enum: ["low", "average", "high"] },
        },
        required: ["home", "mobility", "flights", "food", "consumption"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false, untrustedContentHint: false },
      async execute(input) {
        const allowed = ["low", "average", "high"];
        const next = input as Record<QuickKey, string>;
        if ((Object.keys(defaultQuick) as QuickKey[]).some((key) => !allowed.includes(next[key]))) throw new Error("Invalid quick footprint answer.");
        const categories = quickFootprint(next);
        setQuickAnswers(next);
        setTestMode("quick");
        changeView("footprint");
        saveBaseline("Quick", categories);
        return { annualTonnesCo2e: Number(totalOf(categories).toFixed(1)), method: "quick", status: "saved" };
      },
    });
    register({
      name: "add_climate_contribution",
      title: "Add climate contribution",
      description: "Add a donation or climate contribution to the same device-local ledger shown in the Impact view.",
      inputSchema: {
        type: "object",
        properties: {
          organisation: { type: "string", enum: organisationOptions },
          amountEuro: { type: "number", exclusiveMinimum: 0 },
          date: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
          certificateName: { type: "string" },
        },
        required: ["organisation", "amountEuro", "date"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false, untrustedContentHint: true },
      async execute(input) {
        const org = String(input.organisation ?? "");
        const euro = Number(input.amountEuro);
        const date = String(input.date ?? "");
        const certificate = String(input.certificateName ?? "");
        if (!organisationOptions.includes(org) || !Number.isFinite(euro) || euro <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Invalid contribution details.");
        const record = addContributionRecord({
          organisation: org,
          amount: euro,
          date,
          certificateName: certificate,
          quantifiedKg: org === "Atmosfair" ? (euro / 30) * 1000 : null,
          status: certificate ? "Evidence attached" : "Self-reported",
        });
        changeView("impact");
        return { id: record.id, status: record.status, quantifiedKgCo2e: record.quantifiedKg };
      },
    });
    register({
      name: "record_civic_action",
      title: "Record civic action",
      description: "Mark one of the visible Greenpeace petition links as completed or incomplete without assigning carbon savings.",
      inputSchema: {
        type: "object",
        properties: {
          petitionId: { type: "string", enum: petitions.map((petition) => petition.id) },
          completed: { type: "boolean" },
        },
        required: ["petitionId", "completed"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false, untrustedContentHint: false },
      async execute(input) {
        const id = String(input.petitionId ?? "");
        const checked = Boolean(input.completed);
        if (!petitions.some((petition) => petition.id === id)) throw new Error("Unknown petition.");
        togglePetition(id, checked);
        changeView("act");
        return { petitionId: id, completed: checked, carbonSavingsAssigned: false };
      },
    });
    return () => lifecycle.abort();
  }, [addContributionRecord, changeView, saveBaseline, togglePetition]);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="canopy-grid min-h-screen">
        <Header />
        <Navigation activeView={activeView} onChange={changeView} />
        <section className="workspace">
          {activeView === "footprint" && (
            <FootprintView
              testMode={testMode}
              setTestMode={setTestMode}
              quickAnswers={quickAnswers}
              setQuickAnswers={setQuickAnswers}
              deepAnswers={deepAnswers}
              setDeepAnswers={setDeepAnswers}
              visibleCategories={visibleCategories}
              visibleTotal={visibleTotal}
              onSaveQuick={() => saveBaseline("Quick", quickCategories)}
              onSaveDetailed={() => saveBaseline("Detailed", detailedCategories)}
            />
          )}
          {activeView === "impact" && (
            <ImpactView
              baseline={workingBaseline}
              baselineSaved={Boolean(baseline)}
              contributions={contributions}
              totalDonated={totalDonated}
              quantifiedKg={quantifiedKg}
              evidenceCount={evidenceCount}
              suggestedActions={suggestedActions}
              completedActions={completedActions}
              onToggleAction={toggleCompleted}
              onOpenContribution={() => setContributionOpen(true)}
              onRemoveContribution={(id) => {
                setContributions((current) => current.filter((item) => item.id !== id));
                toast.success("Contribution removed from this device.");
              }}
              onGoToFootprint={() => changeView("footprint")}
            />
          )}
          {activeView === "policies" && (
            <PoliciesView
              country={policyCountry}
              onCountryChange={setPolicyCountry}
              levels={policyLevels}
              onLevelChange={(key, value) => setPolicyLevels((current) => ({ ...current, [key]: value }))}
              temperature={scenarioTemperature}
              score={scenarioScore}
            />
          )}
          {activeView === "act" && (
            <ActView
              signedPetitions={signedPetitions}
              onTogglePetition={togglePetition}
              completedActions={completedActions}
              onToggleAction={toggleCompleted}
            />
          )}
        </section>
        <MobileNavigation activeView={activeView} onChange={changeView} />
      </div>

      <ContributionDialog
        open={contributionOpen}
        onOpenChange={setContributionOpen}
        organisation={organisation}
        setOrganisation={setOrganisation}
        amount={amount}
        setAmount={setAmount}
        date={contributionDate}
        setDate={setContributionDate}
        certificateName={certificateName}
        setCertificateName={setCertificateName}
        onSubmit={handleContribution}
      />
      <Toaster position="bottom-right" />
    </main>
  );
}

function Header() {
  return (
    <header className="topbar">
      <div className="brand-mark"><Sprout aria-hidden="true" /></div>
      <div>
        <p className="eyebrow">Personal climate ledger</p>
        <h1 className="brand-name">Climate Canopy</h1>
      </div>
      <div className="ml-auto hidden items-center gap-2 sm:flex">
        <span className="status-pulse" />
        <span className="text-sm text-[var(--muted-foreground)]">Private on this device</span>
      </div>
      <MethodDialog />
    </header>
  );
}

function MethodDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="ml-auto border-[var(--border)] text-[var(--foreground)]" variant="outline" size="sm" aria-label="Open method and sources">
          <Info /> <span className="hidden sm:inline">Method</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="method-dialog max-h-[86vh] overflow-y-auto border-[var(--border)] bg-[var(--popover)] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>What these numbers mean</DialogTitle>
          <DialogDescription className="text-[var(--muted-foreground)]">
            Climate Canopy is an educational prototype. It makes assumptions visible and keeps different kinds of impact separate.
          </DialogDescription>
        </DialogHeader>
        <div className="method-sections">
          <section>
            <h3>Footprint estimate</h3>
            <p>The quick check uses category-level ranges. The detailed check applies transparent activity factors. Results include CO₂ and other greenhouse gases where the source factor does, but they are not a certified personal inventory.</p>
          </section>
          <section>
            <h3>Contributions</h3>
            <p>Only Atmosfair receives a money-to-CO₂ estimate because it currently publishes €30 per tonne. The app labels this as funded climate impact and never subtracts it from your footprint.</p>
          </section>
          <section>
            <h3>Policy scenario</h3>
            <p>The sliders are a simplified educational sketch around UNEP&apos;s 2.8°C current-policy projection. Real policies interact, so the result is not a forecast. Use En-ROADS for a scientific systems model.</p>
          </section>
          <div className="source-list">
            <SourceLink label="German Environment Agency calculator" href="https://uba.co2-rechner.de/en_GB/" />
            <SourceLink label="Germany electricity factor, 2025" href="https://www.umweltbundesamt.de/themen/co2-emissionen-pro-kilowattstunde-strom-2025-nur" />
            <SourceLink label="UK Government conversion factors, 2026" href="https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting" />
            <SourceLink label="UNEP Emissions Gap Report 2025" href="https://www.unep.org/resources/emissions-gap-report-2025" />
            <SourceLink label="Atmosfair CO₂ calculation" href="https://www.atmosfair.de/en/faqs/on_co2_calculation/" />
            <SourceLink label="En-ROADS scientific simulator" href="https://en-roads.climateinteractive.org/" />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SourceLink({ label, href }: { label: string; href: string }) {
  return <a href={href} target="_blank" rel="noreferrer">{label}<ArrowUpRight /></a>;
}

function Navigation({ activeView, onChange }: { activeView: View; onChange: (view: View) => void }) {
  return (
    <aside className="side-rail" aria-label="Primary navigation">
      <nav className="space-y-2">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button key={id} className={`nav-item ${activeView === id ? "active" : ""}`} type="button" onClick={() => onChange(id)} aria-current={activeView === id ? "page" : undefined}>
            <Icon aria-hidden="true" /><span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="rail-note">
        <Leaf aria-hidden="true" />
        <p>Measure honestly. Act where it matters.</p>
      </div>
    </aside>
  );
}

function MobileNavigation({ activeView, onChange }: { activeView: View; onChange: (view: View) => void }) {
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {navItems.map(({ id, label, icon: Icon }) => (
        <button key={id} className={activeView === id ? "active" : ""} type="button" onClick={() => onChange(id)} aria-current={activeView === id ? "page" : undefined}>
          <Icon /><span>{label}</span>
        </button>
      ))}
    </nav>
  );
}

function WorkspaceHeading({ eyebrow, title, copy, aside }: { eyebrow: string; title: string; copy: string; aside?: React.ReactNode }) {
  return (
    <div className="workspace-heading">
      <div>
        <p className="eyebrow text-[var(--leaf)]">{eyebrow}</p>
        <h2>{title}</h2>
        <p>{copy}</p>
      </div>
      {aside}
    </div>
  );
}

function FootprintView({
  testMode,
  setTestMode,
  quickAnswers,
  setQuickAnswers,
  deepAnswers,
  setDeepAnswers,
  visibleCategories,
  visibleTotal,
  onSaveQuick,
  onSaveDetailed,
}: {
  testMode: string;
  setTestMode: (mode: string) => void;
  quickAnswers: Record<QuickKey, string>;
  setQuickAnswers: React.Dispatch<React.SetStateAction<Record<QuickKey, string>>>;
  deepAnswers: DeepAnswers;
  setDeepAnswers: React.Dispatch<React.SetStateAction<DeepAnswers>>;
  visibleCategories: FootprintCategory[];
  visibleTotal: number;
  onSaveQuick: () => void;
  onSaveDetailed: () => void;
}) {
  return (
    <>
      <WorkspaceHeading
        eyebrow="Start with a baseline"
        title="Your annual footprint"
        copy="Use the fast estimate now, then refine it when you have energy bills and travel numbers."
        aside={<div className="method-chip"><Earth /> Germany baseline</div>}
      />
      <div className="calculator-layout">
        <section className="panel calculator-panel">
          <Tabs value={testMode} onValueChange={setTestMode}>
            <TabsList className="test-tabs" aria-label="Footprint test length">
              <TabsTrigger value="quick">Quick check · 2 min</TabsTrigger>
              <TabsTrigger value="deep">Deep check · 10 min</TabsTrigger>
            </TabsList>
            <TabsContent value="quick" className="pt-6">
              <div className="question-list">
                {quickQuestions.map((question, index) => (
                  <fieldset className="question-block" key={question.key}>
                    <legend><span>{String(index + 1).padStart(2, "0")}</span>{question.prompt}</legend>
                    <RadioGroup
                      value={quickAnswers[question.key]}
                      onValueChange={(value) => setQuickAnswers((current) => ({ ...current, [question.key]: value }))}
                      className="option-grid"
                      aria-label={question.prompt}
                    >
                      {question.options.map((option) => (
                        <label className={`option-card ${quickAnswers[question.key] === option.value ? "selected" : ""}`} key={option.value}>
                          <RadioGroupItem value={option.value} /><span>{option.label}</span>
                        </label>
                      ))}
                    </RadioGroup>
                  </fieldset>
                ))}
              </div>
              <div className="form-footer">
                <p>Fast estimates use broad lifestyle bands and carry more uncertainty.</p>
                <Button onClick={onSaveQuick}><Check /> Save quick baseline</Button>
              </div>
            </TabsContent>
            <TabsContent value="deep" className="pt-6">
              <DetailedForm values={deepAnswers} onChange={setDeepAnswers} onSave={onSaveDetailed} />
            </TabsContent>
          </Tabs>
        </section>
        <ResultPanel categories={visibleCategories} total={visibleTotal} confidence={testMode === "quick" ? "± 25%" : "± 15%"} />
      </div>
    </>
  );
}

function DetailedForm({ values, onChange, onSave }: { values: DeepAnswers; onChange: React.Dispatch<React.SetStateAction<DeepAnswers>>; onSave: () => void }) {
  const numberField = (key: keyof DeepAnswers, value: string) => onChange((current) => ({ ...current, [key]: Math.max(0, Number(value) || 0) }));
  return (
    <form className="deep-form" onSubmit={(event) => { event.preventDefault(); onSave(); }}>
      <div className="deep-section">
        <div className="deep-section-heading"><HomeIcon /><div><h3>Home energy</h3><p>Annual household totals</p></div></div>
        <div className="field-grid">
          <Field label="People in household"><Input type="number" min="1" max="20" value={values.people} onChange={(event) => numberField("people", event.target.value)} /></Field>
          <Field label="Electricity, kWh/year"><Input type="number" min="0" value={values.electricityKwh} onChange={(event) => numberField("electricityKwh", event.target.value)} /></Field>
          <Field label="Heating system">
            <Select value={values.heating} onValueChange={(value) => onChange((current) => ({ ...current, heating: value }))}>
              <SelectTrigger><SelectValue /></SelectTrigger><SelectContent>
                <SelectItem value="gas">Natural gas</SelectItem><SelectItem value="oil">Heating oil</SelectItem><SelectItem value="district">District heating</SelectItem><SelectItem value="heatpump">Heat pump</SelectItem><SelectItem value="none">No direct heating</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Heating, kWh/year"><Input type="number" min="0" value={values.heatingKwh} onChange={(event) => numberField("heatingKwh", event.target.value)} /></Field>
        </div>
      </div>
      <div className="deep-section">
        <div className="deep-section-heading"><TrainFront /><div><h3>Mobility + travel</h3><p>Distance over a typical year</p></div></div>
        <div className="field-grid">
          <Field label="Car, km/year"><Input type="number" min="0" value={values.carKm} onChange={(event) => numberField("carKm", event.target.value)} /></Field>
          <Field label="Car type">
            <Select value={values.carType} onValueChange={(value) => onChange((current) => ({ ...current, carType: value }))}>
              <SelectTrigger><SelectValue /></SelectTrigger><SelectContent>
                <SelectItem value="petrol">Petrol</SelectItem><SelectItem value="diesel">Diesel</SelectItem><SelectItem value="electric">Electric</SelectItem><SelectItem value="none">No car</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Public transit, km/year"><Input type="number" min="0" value={values.transitKm} onChange={(event) => numberField("transitKm", event.target.value)} /></Field>
          <div className="dual-field">
            <Field label="Short return flights"><Input type="number" min="0" value={values.shortFlights} onChange={(event) => numberField("shortFlights", event.target.value)} /></Field>
            <Field label="Long return flights"><Input type="number" min="0" value={values.longFlights} onChange={(event) => numberField("longFlights", event.target.value)} /></Field>
          </div>
        </div>
      </div>
      <div className="deep-section">
        <div className="deep-section-heading"><ShoppingBag /><div><h3>Food + things</h3><p>Consumption patterns</p></div></div>
        <div className="field-grid">
          <Field label="Diet">
            <Select value={values.diet} onValueChange={(value) => onChange((current) => ({ ...current, diet: value }))}>
              <SelectTrigger><SelectValue /></SelectTrigger><SelectContent>
                <SelectItem value="vegan">Vegan</SelectItem><SelectItem value="vegetarian">Vegetarian</SelectItem><SelectItem value="mixed">Mixed diet</SelectItem><SelectItem value="meat">Meat-heavy</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Non-essential spending, €/month"><Input type="number" min="0" value={values.monthlySpend} onChange={(event) => numberField("monthlySpend", event.target.value)} /></Field>
        </div>
      </div>
      <div className="form-footer">
        <p>This model is transparent but still approximate. Recalculate when your routine changes.</p>
        <Button type="submit"><Check /> Save detailed baseline</Button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="field"><Label>{label}</Label>{children}</div>;
}

function ResultPanel({ categories, total, confidence }: { categories: FootprintCategory[]; total: number; confidence: string }) {
  const largest = [...categories].sort((a, b) => b.tonnes - a.tonnes)[0];
  const gauge = Math.min(100, (total / 15) * 100);
  return (
    <aside className="panel result-panel" aria-live="polite">
      <div className="result-topline"><span className="eyebrow">Live estimate</span><span className="confidence">{confidence}</span></div>
      <div className="footprint-gauge" style={{ "--gauge": `${gauge}%` } as CSSProperties}>
        <div><strong>{total.toFixed(1)}</strong><span>t CO₂e / year</span></div>
      </div>
      <p className="result-copy">Your largest estimated source is <strong>{largest.label.toLowerCase()}</strong>. Start there for the clearest reduction path.</p>
      <CategoryBars categories={categories} />
      <p className="fine-print">Educational estimate, not a verified emissions inventory. Shared services are shown separately from lifestyle choices.</p>
    </aside>
  );
}

function CategoryBars({ categories, compact = false }: { categories: FootprintCategory[]; compact?: boolean }) {
  const max = Math.max(...categories.map((item) => item.tonnes), 1);
  return (
    <div className={`category-bars ${compact ? "compact" : ""}`}>
      {categories.map((item) => (
        <div className="bar-row" key={item.label}>
          <div><span>{item.label}</span><b>{item.tonnes.toFixed(1)} t</b></div>
          <span className="bar-track"><i style={{ width: `${Math.min(100, (item.tonnes / max) * 100)}%`, background: item.color }} /></span>
        </div>
      ))}
    </div>
  );
}

function ImpactView({
  baseline,
  baselineSaved,
  contributions,
  totalDonated,
  quantifiedKg,
  evidenceCount,
  suggestedActions,
  completedActions,
  onToggleAction,
  onOpenContribution,
  onRemoveContribution,
  onGoToFootprint,
}: {
  baseline: Baseline;
  baselineSaved: boolean;
  contributions: Contribution[];
  totalDonated: number;
  quantifiedKg: number;
  evidenceCount: number;
  suggestedActions: Array<{ id: string; title: string; detail: string }>;
  completedActions: string[];
  onToggleAction: (id: string, checked: boolean) => void;
  onOpenContribution: () => void;
  onRemoveContribution: (id: string) => void;
  onGoToFootprint: () => void;
}) {
  return (
    <>
      <WorkspaceHeading
        eyebrow="Keep claims separate"
        title="Your impact ledger"
        copy="Track your footprint, behaviour changes and climate contributions without turning unlike actions into one misleading number."
        aside={<Button onClick={onOpenContribution}><CircleDollarSign /> Add contribution</Button>}
      />
      <div className="metric-grid">
        <MetricCard icon={Activity} label="Footprint baseline" value={`${baseline.total.toFixed(1)} t`} note={`${baseline.mode} estimate · CO₂e/year`} tone="lime" />
        <MetricCard icon={HeartHandshake} label="Contributed" value={`€${totalDonated.toFixed(0)}`} note={`${contributions.length} ledger ${contributions.length === 1 ? "entry" : "entries"}`} tone="amber" />
        <MetricCard icon={ShieldCheck} label="Quantified funding" value={`${Math.round(quantifiedKg).toLocaleString()} kg`} note="Funded CO₂e estimate, not subtracted" tone="clay" />
        <MetricCard icon={FileCheck2} label="Evidence attached" value={String(evidenceCount)} note="Filename recorded locally" tone="blue" />
      </div>
      <div className="impact-grid">
        <section className="panel ledger-panel">
          <div className="section-heading">
            <div><p className="eyebrow">Baseline profile</p><h3>Your emissions map</h3></div>
            {!baselineSaved && <Button variant="outline" size="sm" onClick={onGoToFootprint}>Save baseline</Button>}
          </div>
          <CategoryBars categories={baseline.categories} />
          <div className="saved-note"><span className={baselineSaved ? "status-pulse" : "status-pulse pending"} />{baselineSaved ? `Saved ${formatDate(baseline.savedAt.slice(0, 10))}` : "Preview only, not saved"}</div>
        </section>
        <section className="panel actions-panel">
          <div className="section-heading"><div><p className="eyebrow">Next best moves</p><h3>Start with {([...baseline.categories].sort((a,b) => b.tonnes - a.tonnes)[0]?.label ?? "your largest source").toLowerCase()}</h3></div></div>
          <div className="check-list">
            {suggestedActions.map((action) => (
              <label key={action.id} className={`check-card ${completedActions.includes(action.id) ? "completed" : ""}`}>
                <Checkbox checked={completedActions.includes(action.id)} onCheckedChange={(checked) => onToggleAction(action.id, checked === true)} />
                <span><b>{action.title}</b><small>{action.detail}</small></span>
              </label>
            ))}
          </div>
          <p className="fine-print">Completed actions are tracked as actions, not automatically converted into avoided emissions.</p>
        </section>
      </div>
      <section className="panel contributions-panel">
        <div className="section-heading">
          <div><p className="eyebrow">Contribution history</p><h3>Money, evidence and claim status</h3></div>
          <Button variant="outline" size="sm" onClick={onOpenContribution}><ReceiptText /> Add record</Button>
        </div>
        {contributions.length === 0 ? (
          <div className="empty-ledger"><div className="brand-mark"><ReceiptText /></div><h4>No contribution records yet</h4><p>Add a donation, certificate or climate-project contribution. Nothing is counted as a personal emissions reduction.</p><Button onClick={onOpenContribution}>Add your first record</Button></div>
        ) : (
          <div className="contribution-list">
            {contributions.map((item) => (
              <article className="contribution-row" key={item.id}>
                <div className="contribution-icon"><Sprout /></div>
                <div><b>{item.organisation}</b><span>{formatDate(item.date)}</span></div>
                <div><b>€{item.amount.toFixed(2)}</b><span>Contribution</span></div>
                <div><b>{item.quantifiedKg === null ? "Not quantified" : `${Math.round(item.quantifiedKg).toLocaleString()} kg CO₂e`}</b><span>{item.quantifiedKg === null ? "No reliable money conversion" : "Estimated funded reduction"}</span></div>
                <div><span className={`ledger-status ${item.certificateName ? "verified" : ""}`}>{item.status}</span>{item.certificateName && <small title={item.certificateName}>{item.certificateName}</small>}</div>
                <Button variant="ghost" size="icon-sm" aria-label={`Remove ${item.organisation} contribution`} onClick={() => onRemoveContribution(item.id)}><X /></Button>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function MetricCard({ icon: Icon, label, value, note, tone }: { icon: typeof Activity; label: string; value: string; note: string; tone: string }) {
  return <article className={`metric-card tone-${tone}`}><div className="metric-icon"><Icon /></div><p>{label}</p><strong>{value}</strong><span>{note}</span></article>;
}

function ContributionDialog({
  open,
  onOpenChange,
  organisation,
  setOrganisation,
  amount,
  setAmount,
  date,
  setDate,
  certificateName,
  setCertificateName,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organisation: string;
  setOrganisation: (value: string) => void;
  amount: number;
  setAmount: (value: number) => void;
  date: string;
  setDate: (value: string) => void;
  certificateName: string;
  setCertificateName: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
}) {
  const previewKg = organisation === "Atmosfair" && amount > 0 ? (amount / 30) * 1000 : null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="contribution-dialog border-[var(--border)] bg-[var(--popover)] sm:max-w-xl">
        <form onSubmit={onSubmit}>
          <DialogHeader>
            <DialogTitle>Add a climate contribution</DialogTitle>
            <DialogDescription className="text-[var(--muted-foreground)]">Record what you funded. This entry stays in this browser and is never treated as a footprint reduction.</DialogDescription>
          </DialogHeader>
          <div className="dialog-fields">
            <Field label="Organisation">
              <Select value={organisation} onValueChange={setOrganisation}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{organisationOptions.map((option) => <SelectItem value={option} key={option}>{option}</SelectItem>)}</SelectContent></Select>
            </Field>
            <div className="dual-field">
              <Field label="Amount, €"><Input type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(Number(event.target.value))} /></Field>
              <Field label="Date"><Input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></Field>
            </div>
            <Field label="Certificate or receipt">
              <Input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(event) => setCertificateName(event.target.files?.[0]?.name ?? "")} />
            </Field>
            {certificateName && <div className="file-note"><FileCheck2 /> Ready to record filename: <b>{certificateName}</b></div>}
            <div className="impact-preview">
              <div><p className="eyebrow">Quantification</p><strong>{previewKg === null ? "Money only" : `${Math.round(previewKg).toLocaleString()} kg CO₂e funded`}</strong></div>
              <p>{previewKg === null ? "This organisation does not provide a reliable euro-to-CO₂ conversion used by this prototype." : "Based on Atmosfair's current published rate of €30 per tonne. Funding is not the same as immediate verification or removal."}</p>
            </div>
          </div>
          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit"><Sprout /> Add to ledger</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PoliciesView({
  country,
  onCountryChange,
  levels,
  onLevelChange,
  temperature,
  score,
}: {
  country: string;
  onCountryChange: (value: string) => void;
  levels: Record<PolicyKey, number>;
  onLevelChange: (key: PolicyKey, value: number) => void;
  temperature: number;
  score: number;
}) {
  return (
    <>
      <WorkspaceHeading
        eyebrow="Global climate status"
        title="Where the world is heading"
        copy="Compare the current-policy path with national pledges, then explore which policy families create the strongest leverage."
        aside={<div className="method-chip"><CloudSun /> UNEP 2025 snapshot</div>}
      />
      <section className="trajectory-panel">
        <div className="trajectory-copy">
          <p className="eyebrow">Projected warming this century</p>
          <strong>2.8°C</strong>
          <span>under current policies</span>
        </div>
        <div className="warming-scale" role="img" aria-label="Warming pathways: 1.5 degree Paris goal, 2.3 to 2.5 degree national pledges, and 2.8 degree current policies">
          <div className="scale-line" />
          <ScalePoint value="1.5°C" label="Paris goal" left="8%" tone="goal" />
          <ScalePoint value="2.3-2.5°C" label="Full NDCs" left="58%" tone="pledge" />
          <ScalePoint value="2.8°C" label="Current policies" left="88%" tone="current" />
        </div>
        <div className="trajectory-callout"><Flame /><p><b>55% lower annual emissions by 2035</b><span>Compared with 2019, UNEP estimates this is needed for a 1.5°C-aligned pathway.</span></p></div>
      </section>
      <div className="scenario-grid">
        <section className="panel policy-controls">
          <div className="section-heading"><div><p className="eyebrow">Educational scenario lab</p><h3>Turn policy ambition up</h3></div><span className="ledger-status">Illustrative</span></div>
          <div className="slider-list">
            {(Object.keys(policyLabels) as PolicyKey[]).map((key) => (
              <div className="policy-slider" key={key}>
                <div><span><b>{policyLabels[key].label}</b><small>{policyLabels[key].hint}</small></span><output>{levels[key]}%</output></div>
                <Slider value={[levels[key]]} min={0} max={100} step={5} onValueChange={(value) => onLevelChange(key, value[0])} aria-label={`${policyLabels[key].label} ambition`} />
              </div>
            ))}
          </div>
        </section>
        <aside className="panel scenario-result">
          <p className="eyebrow">Illustrative pathway</p>
          <div className="scenario-temp"><strong>{temperature.toFixed(2)}°</strong><span>estimated 2100 warming</span></div>
          <div className="scenario-meter"><span style={{ width: `${score}%` }} /></div>
          <div className="scenario-stats"><span><b>{score}%</b>combined ambition</span><span><b>{(2.8 - temperature).toFixed(2)}°</b>below current-policy path</span></div>
          <p className="fine-print">This simplified sketch demonstrates direction, not a scientific forecast. Policies overlap and depend on timing, design and enforcement.</p>
          <Button asChild variant="outline" className="w-full"><a href="https://en-roads.climateinteractive.org/" target="_blank" rel="noreferrer">Open En-ROADS model <ExternalLink /></a></Button>
        </aside>
      </div>
      <section className="country-section">
        <div className="section-heading country-heading">
          <div><p className="eyebrow">Country policy explorer</p><h3>High-leverage policy families</h3><p>Directional priorities only. National impact needs a country model and current policy detail.</p></div>
          <Select value={country} onValueChange={onCountryChange}><SelectTrigger className="country-select"><SelectValue /></SelectTrigger><SelectContent>{Object.keys(countryPolicies).map((item) => <SelectItem value={item} key={item}>{item}</SelectItem>)}</SelectContent></Select>
        </div>
        <div className="policy-card-grid">
          {countryPolicies[country].map((policy, index) => (
            <article className="policy-card" key={policy.title}>
              <span className="policy-index">0{index + 1}</span><div className="policy-badges"><span>{policy.sector}</span><b>{policy.impact} leverage</b></div><h4>{policy.title}</h4><p>{policy.detail}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

function ScalePoint({ value, label, left, tone }: { value: string; label: string; left: string; tone: string }) {
  return <div className={`scale-point ${tone}`} style={{ left }}><i /><strong>{value}</strong><span>{label}</span></div>;
}

function ActView({
  signedPetitions,
  onTogglePetition,
  completedActions,
  onToggleAction,
}: {
  signedPetitions: string[];
  onTogglePetition: (id: string, checked: boolean) => void;
  completedActions: string[];
  onToggleAction: (id: string, checked: boolean) => void;
}) {
  const ecosystemId = "ecosia-search";
  const actionProgress = Math.round(((signedPetitions.length + (completedActions.includes(ecosystemId) ? 1 : 0)) / 4) * 100);
  return (
    <>
      <WorkspaceHeading
        eyebrow="Civic + everyday action"
        title="Change more than your shopping"
        copy="Personal choices matter, but institutions and shared infrastructure shape everyone's options. Track both without inventing carbon savings."
        aside={<div className="method-chip"><HandHeart /> {signedPetitions.length} civic actions recorded</div>}
      />
      <div className="action-progress panel">
        <div className="action-progress-icon"><Sparkles /></div>
        <div><p className="eyebrow">This device</p><h3>Your action trail</h3><p>{signedPetitions.length} petitions and {completedActions.includes(ecosystemId) ? 1 : 0} digital habit recorded.</p></div>
        <div className="progress-block"><span>{actionProgress}%</span><Progress value={actionProgress} /></div>
      </div>
      <section className="petitions-section">
        <div className="section-heading"><div><p className="eyebrow">Current Greenpeace actions</p><h3>Petitions worth inspecting</h3><p>Links checked 10 September 2026. Read each demand before signing.</p></div><SourceLink label="All Greenpeace actions" href="https://www.greenpeace.de/engagieren/aktionen" /></div>
        <div className="petition-grid">
          {petitions.map((petition, index) => {
            const complete = signedPetitions.includes(petition.id);
            return (
              <article className={`petition-card ${complete ? "completed" : ""}`} key={petition.id}>
                <div className="petition-top"><span>Action 0{index + 1}</span><span>{petition.theme}</span></div>
                <h4>{petition.title}</h4><p>{petition.description}</p>
                <div className="petition-actions">
                  <Button asChild><a href={petition.href} target="_blank" rel="noreferrer">Read and sign <ExternalLink /></a></Button>
                  <label><Checkbox checked={complete} onCheckedChange={(checked) => onTogglePetition(petition.id, checked === true)} /><span>{complete ? "Recorded" : "I signed"}</span></label>
                </div>
              </article>
            );
          })}
        </div>
        <p className="civic-disclaimer"><Info /> A signature is civic participation. Climate Canopy never converts it into kilograms of CO₂.</p>
      </section>
      <section className="ecosia-panel panel">
        <div className="ecosia-symbol"><Leaf /></div>
        <div><p className="eyebrow">Low-friction digital habit</p><h3>Try Ecosia as your search engine</h3><p>Use its own account metrics as motivation. This prototype records only whether you tried the switch and does not claim a specific personal tree count.</p></div>
        <div className="ecosia-actions"><Button asChild><a href="https://www.ecosia.org/" target="_blank" rel="noreferrer">Open Ecosia <ExternalLink /></a></Button><label><Checkbox checked={completedActions.includes(ecosystemId)} onCheckedChange={(checked) => onToggleAction(ecosystemId, checked === true)} /><span>{completedActions.includes(ecosystemId) ? "Added to trail" : "I switched"}</span></label></div>
      </section>
    </>
  );
}
