export type MonthData = {
  period: string; days: number; investment: number; target: number; projection: number;
  purchases: number; revenue: number; cpa: number; roas: number; dailyAverage: number;
  status?: string;
};

export type ChannelData = {
  name: string; key: "META" | "GOOGLE"; investment: number; share: number;
  projection: number; purchases: number; revenue: number; cpa: number; roas: number;
};

export type DecisionData = {
  priority: string; level: string; platform: string; campaign: string; item: string;
  reason: string; action: string; spend3: number; spend30: number; roas30: number;
  spend7?: number; purchases3?: number; purchases7?: number; purchases30?: number;
  revenue3?: number; revenue7?: number; revenue30?: number; cpa3?: number; cpa7?: number; cpa30?: number;
  roas3?: number; roas7?: number; ctr3?: number; ctr7?: number; ctr30?: number;
  frequency3?: number; frequency7?: number; frequency30?: number;
  cpaTarget?: number; roasTarget?: number; minimumSpend?: number;
  cpaVariation3?: number; roasVariation3?: number; ctrVariation3?: number;
  cpaVariation7?: number; roasVariation7?: number; ctrVariation7?: number;
  trend3?: string; trend7?: string; trendDiagnosis?: string; decision30?: string;
  status?: string; entityId?: string; analyzedAt?: string; referenceDate?: string;
};

export type PlacementData = {
  name: string; spend: number; share: number; purchases: number; revenue: number;
  cpa: number; roas: number; ctr: number; reading: string;
};

export type WeekData = {
  week: string; period: string; days: number; investment: number; dailyAverage: number;
  purchases: number; revenue: number; cpa: number; roas: number; conversionRate: number;
  averageTicket: number; costPerSession: number; linkClicks: number; sessions: number;
  conversionPurchases?: number; status?: string;
};

export type ForecastWeekData = {
  week: string; period: string; days: number; projectedDaily: number; neededDaily: number;
  projectedInvestment: number; neededInvestment: number;
};

export type DashboardSnapshot = {
  clientId: string;
  clientName: string;
  spreadsheetId: string;
  spreadsheetTitle: string;
  sheetUrl: string;
  month: MonthData;
  channels: ChannelData[];
  weeks?: WeekData[];
  forecastWeeks?: ForecastWeekData[];
  decisions: DecisionData[];
  placements: PlacementData[];
  dataWarning?: string;
  sourceMode?: "live" | "snapshot";
  refreshedAt?: string;
};

export type ClientOption = {
  id: string;
  name: string;
  spreadsheetId: string;
  spreadsheetTitle: string;
};

const month: MonthData = {
  period: "01–18 JUL 2026", days: 18, investment: 7282.9858, target: 13000,
  projection: 12542.91999, purchases: 85.6311, revenue: 39133.7141,
  cpa: 85.0507, roas: 5.3733, dailyAverage: 404.6103, status: "No ritmo da meta",
};

const channels: ChannelData[] = [
  { name: "Meta Ads", key: "META", investment: 6448.2798, share: 88.54, projection: 11105.3708, purchases: 63, revenue: 28425.11, cpa: 102.3536, roas: 4.4082 },
  { name: "Google Ads", key: "GOOGLE", investment: 834.706, share: 11.46, projection: 1437.5492, purchases: 22.6311, revenue: 10708.6041, cpa: 36.883, roas: 12.8292 },
];

const decisions: DecisionData[] = [
  { priority: "NORMAL", level: "CRIATIVO", platform: "GOOGLE", campaign: "[CONVERSÃO] [YOUTUBE] Fullgás", item: "AD01 - [VIDEO] [YT] FULLGÁS | Fashion Film by Parko | Surf, Lifestyle & Menswear.", reason: "ROAS 0,00 versus meta 4,00", action: "Revisar e considerar pausa ou substituição do criativo.", spend3: 54.2304, spend30: 757.2362, roas30: 3.6060 },
  { priority: "MONITORAR", level: "CONJUNTO", platform: "META", campaign: "[CBO] [CONVERSÃO] [PQ] Somente criativos outlet", item: "Público de visitantes, engajados e clientes · exclusão de compradores 30D", reason: "ROAS e CPA 3D em 0,00. Gasto de R$ 119,49 nos últimos 30 dias, abaixo do mínimo de R$ 160,00.", action: "Monitorar ROAS e CPA; aguardar o gasto de 30 dias atingir o mínimo antes de pausar ou escalar.", spend3: 55.81, spend30: 119.49, roas30: 0 },
  { priority: "MONITORAR", level: "CRIATIVO", platform: "GOOGLE", campaign: "[CONVERSÃO] [YOUTUBE] Fullgás", item: "AD01 - [VIDEO] [YT] FULLGÁS · Surfing clouth", reason: "ROAS e CPA 3D em 0,00. Gasto de R$ 40,93 nos últimos 30 dias, abaixo do mínimo de R$ 400,00.", action: "Monitorar ROAS e CPA; aguardar o gasto de 30 dias atingir o mínimo antes de pausar ou escalar.", spend3: 23.7511, spend30: 40.9257, roas30: 0 },
  { priority: "MONITORAR", level: "CRIATIVO", platform: "META", campaign: "[ABO] [CONVERSÃO] [PQ] [R$] Funil principal", item: "AD17 - [GIF] [LIFESTYLE] [BOARDSHORT]", reason: "ROAS e CPA 3D em 0,00. Gasto de R$ 45,87 nos últimos 30 dias, abaixo do mínimo de R$ 160,00.", action: "Monitorar ROAS e CPA; aguardar o gasto de 30 dias atingir o mínimo antes de pausar ou escalar.", spend3: 6.15, spend30: 45.87, roas30: 0 },
  { priority: "MONITORAR", level: "CRIATIVO", platform: "META", campaign: "[ABO] [CONVERSÃO] [PQ] [R$] Funil principal", item: "AD16 - [REELS] [WALKSHORT] [ACABOU DE CHEGAR.©️]", reason: "ROAS e CPA 3D em 0,00. Gasto de R$ 55,83 nos últimos 30 dias, abaixo do mínimo de R$ 160,00.", action: "Monitorar ROAS e CPA; aguardar o gasto de 30 dias atingir o mínimo antes de pausar ou escalar.", spend3: 5.71, spend30: 55.83, roas30: 0 },
];

const placements: PlacementData[] = [
  { name: "Instagram Stories", spend: 4707.67, share: 42.49, purchases: 53, revenue: 22886.32, cpa: 88.82, roas: 4.86, ctr: 1.02, reading: "Destaque de retorno" },
  { name: "Feed", spend: 4159.78, share: 37.55, purchases: 38, revenue: 17488.99, cpa: 109.47, roas: 4.20, ctr: 1.16, reading: "Destaque de retorno" },
  { name: "Instagram Reels", spend: 2041.07, share: 18.42, purchases: 23, revenue: 9265.68, cpa: 88.74, roas: 4.54, ctr: 2.09, reading: "Destaque de retorno" },
  { name: "Facebook Reels", spend: 85.56, share: 0.77, purchases: 1, revenue: 226.93, cpa: 85.56, roas: 2.65, ctr: 1.75, reading: "Retorno intermediário" },
  { name: "Facebook Stories", spend: 36.58, share: 0.33, purchases: 1, revenue: 182, cpa: 36.58, roas: 4.98, ctr: 1.33, reading: "Destaque de retorno" },
  { name: "In-stream video", spend: 13.58, share: 0.12, purchases: 0, revenue: 0, cpa: 0, roas: 0, ctr: 1.31, reading: "Gasto sem compra" },
  { name: "Explore grid", spend: 13.58, share: 0.12, purchases: 0, revenue: 0, cpa: 0, roas: 0, ctr: 0.37, reading: "Gasto sem compra" },
  { name: "Threads Feed", spend: 5.41, share: 0.05, purchases: 0, revenue: 0, cpa: 0, roas: 0, ctr: 0.78, reading: "Gasto sem compra" },
  { name: "Right hand column", spend: 4.97, share: 0.04, purchases: 0, revenue: 0, cpa: 0, roas: 0, ctr: 0.72, reading: "Gasto sem compra" },
  { name: "Marketplace", spend: 3.52, share: 0.03, purchases: 0, revenue: 0, cpa: 0, roas: 0, ctr: 0.80, reading: "Gasto sem compra" },
];

export const clientSnapshots: Record<string, DashboardSnapshot> = {
  "1dpUyRBKGfNaxShvnWHTUNXtvpztRgzt-duynqN_z35s": {
    clientId: "1dpUyRBKGfNaxShvnWHTUNXtvpztRgzt-duynqN_z35s", clientName: "PARKO",
    spreadsheetId: "1dpUyRBKGfNaxShvnWHTUNXtvpztRgzt-duynqN_z35s", spreadsheetTitle: "[PARKO] Base Meta Ads 30 dias",
    sheetUrl: "https://docs.google.com/spreadsheets/d/1dpUyRBKGfNaxShvnWHTUNXtvpztRgzt-duynqN_z35s/edit",
    month, channels, decisions, placements, sourceMode: "snapshot",
  },
};

export const clientOptions: ClientOption[] = Object.values(clientSnapshots).map(({clientId, clientName, spreadsheetId, spreadsheetTitle}) => ({
  id: clientId, name: clientName, spreadsheetId, spreadsheetTitle,
}));
