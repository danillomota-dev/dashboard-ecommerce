const FILE_PATTERN = /^\[(.+?)\]\s+Base Meta Ads 30 dias$/i;
const ECOMMERCE_FOLDER_ID = "1O9s7_k6-70K1WR2rxU3YnALTCriOq3iW";

function doGet(event) {
  try {
    assertAccess_(event);
    const clientId = String((event.parameter && event.parameter.client) || "").trim();
    const view = String((event.parameter && event.parameter.view) || "").trim();
    if (view === "creativeClients") {
      return json_({ clients: listCreativeClients_(), sourceMode: "live" });
    }
    if (view === "creatives") {
      if (!clientId) throw new Error("Selecione um cliente para consultar os criativos.");
      return json_(buildCreativeCatalog_(clientId));
    }
    return json_(clientId ? buildDashboard_(clientId) : { clients: listClients_(), sourceMode: "live" });
  } catch (error) {
    return json_({ error: error.message || String(error) });
  }
}

function listCreativeClients_() {
  return clientFiles_().map(file => {
    const spreadsheet = SpreadsheetApp.openById(file.getId());
    const hasStatic = !!spreadsheet.getSheetByName("ANALISE_CRIATIVOS_ESTATICOS_CARROSSEL_CATALOGO");
    const hasVideo = !!spreadsheet.getSheetByName("ANALISE_CRIATIVOS_VIDEOS");
    if (!hasStatic || !hasVideo) return null;
    const match = file.getName().match(FILE_PATTERN);
    return { id: file.getId(), name: match[1], spreadsheetId: file.getId(), spreadsheetTitle: file.getName() };
  }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

function buildCreativeCatalog_(spreadsheetId) {
  const file = clientFiles_().find(item => item.getId() === spreadsheetId);
  if (!file) throw new Error("Cliente não encontrado na pasta 02 - BI E-COMMERCE.");
  const spreadsheet = SpreadsheetApp.openById(file.getId());
  const match = spreadsheet.getName().match(FILE_PATTERN);
  if (!match) throw new Error("A planilha não segue o padrão [CLIENTE] Base Meta Ads 30 dias.");

  const staticRows = rows_(spreadsheet, "ANALISE_CRIATIVOS_ESTATICOS_CARROSSEL_CATALOGO");
  const videoRows = rows_(spreadsheet, "ANALISE_CRIATIVOS_VIDEOS");
  const creatives = staticRows.concat(videoRows).map(creativeModel_);

  return {
    clientId: spreadsheetId,
    clientName: match[1],
    spreadsheetId: spreadsheetId,
    spreadsheetTitle: spreadsheet.getName(),
    sheetUrl: spreadsheet.getUrl(),
    sourceMode: "live",
    refreshedAt: new Date().toISOString(),
    creatives: creatives,
  };
}

function creativeModel_(row) {
  const fields = [
    "nome_criativo", "tipo_criativo", "status_atual", "quantidade_anuncios",
    "url_criativo", "texto_criativo", "titulo_criativo", "investimento_30d",
    "impressoes_30d", "alcance_somado_30d", "frequencia_media_ponderada",
    "cliques_30d", "cliques_link_30d", "ctr_link", "cpc_link", "cpm",
    "engajamentos_30d", "comentarios_30d", "reacoes_30d", "salvamentos_30d",
    "visualizacoes_pagina_30d", "adicoes_carrinho_30d", "checkouts_30d",
    "compras_30d", "receita_30d", "cpa", "roas",
    "taxa_conversao_clique_compra", "ticket_medio", "participacao_receita_30d",
    "investimento_7d", "receita_7d", "roas_7d", "crescimento_receita_7d",
    "classificacao_bcg", "diagnostico", "acao_recomendada", "reproducoes_video",
    "views_iniciais", "views_25", "views_50", "views_75", "views_95",
    "views_100", "thruplays", "tempo_medio_assistido_seg", "taxa_inicio_video",
    "hook_rate_views_iniciais_por_impressao", "diagnostico_hook",
    "retencao_25_para_50", "retencao_50_para_75", "retencao_corpo",
    "diagnostico_corpo", "retencao_cta_75_para_100", "clique_apos_cta",
    "taxa_conclusao_video", "diagnostico_cta", "leitura_funil_video"
  ];
  return fields.reduce((result, field) => {
    result[field] = normalizeCreativeValue_(row[field]);
    return result;
  }, {});
}

function normalizeCreativeValue_(value) {
  if (value === null || value === undefined || value === "") return "";
  if (Object.prototype.toString.call(value) === "[object Date]") return value.toISOString();
  return value;
}

function assertAccess_(event) {
  const expected = PropertiesService.getScriptProperties().getProperty("DASHBOARD_KEY");
  if (!expected) throw new Error("DASHBOARD_KEY não configurada nas propriedades do script.");
  const received = String((event.parameter && event.parameter.key) || "");
  if (received !== expected) throw new Error("Acesso não autorizado.");
}

function listClients_() {
  const clients = clientFiles_().map(file => {
    const match = file.getName().match(FILE_PATTERN);
    return { id: file.getId(), name: match[1], spreadsheetId: file.getId(), spreadsheetTitle: file.getName() };
  });
  return clients.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

function buildDashboard_(spreadsheetId) {
  const file = clientFiles_().find(item => item.getId() === spreadsheetId);
  if (!file) throw new Error("Cliente não encontrado na pasta 02 - BI E-COMMERCE.");
  const spreadsheet = SpreadsheetApp.openById(file.getId());
  const match = spreadsheet.getName().match(FILE_PATTERN);
  if (!match) throw new Error("A planilha não segue o padrão [CLIENTE] Base Meta Ads 30 dias.");

  const monthRows = rows_(spreadsheet, "MES_ATUAL");
  const baseRows = rows_(spreadsheet, "base_30d");
  const decisionRows = rows_(spreadsheet, "FILA_DECISAO");
  const placementRows = rows_(spreadsheet, "PRINCIPAIS_POSICIONAMENTOS").filter(row => String(row.periodo) === "30D").slice(0, 10);
  const monthModel = monthModel_(monthRows, baseRows);

  const decisions = decisionRows.map(row => ({
    priority: String(row.prioridade || ""), level: String(row.nivel || ""),
    platform: row.plataforma === "facebook" ? "META" : row.plataforma === "google_ads" ? "GOOGLE" : String(row.plataforma || "").toUpperCase(),
    campaign: String(row.campanha || ""), item: String(row.criativo || row.conjunto || row.campanha || "Item sem nome"),
    reason: String(row.motivo || ""), action: String(row.acao_sugerida || ""),
    spend3: number_(row.gasto_3d), spend30: number_(row.gasto_30d), roas30: number_(row.roas_30d),
    spend7: number_(row.gasto_7d), purchases3: number_(row.compras_3d), purchases7: number_(row.compras_7d), purchases30: number_(row.compras_30d),
    revenue3: number_(row.receita_3d), revenue7: number_(row.receita_7d), revenue30: number_(row.receita_30d),
    cpa3: number_(row.cpa_3d), cpa7: number_(row.cpa_7d), cpa30: number_(row.cpa_30d), roas3: number_(row.roas_3d), roas7: number_(row.roas_7d),
    ctr3: percentage_(row.ctr_3d), ctr7: percentage_(row.ctr_7d), ctr30: percentage_(row.ctr_30d),
    frequency3: number_(row.frequencia_3d), frequency7: number_(row.frequencia_7d), frequency30: number_(row.frequencia_30d),
    cpaTarget: number_(row.cpa_meta), roasTarget: number_(row.roas_meta), minimumSpend: number_(row.gasto_minimo),
    cpaVariation3: percentage_(row.variacao_cpa_3d), roasVariation3: percentage_(row.variacao_roas_3d), ctrVariation3: percentage_(row.variacao_ctr_3d),
    cpaVariation7: percentage_(row.variacao_cpa_7d_vs_30d), roasVariation7: percentage_(row.variacao_roas_7d_vs_30d), ctrVariation7: percentage_(row.variacao_ctr_7d_vs_30d),
    trend3: String(row.tendencia_3d || ""), trend7: String(row.tendencia_7d || ""), trendDiagnosis: String(row.diagnostico_tendencia || ""),
    decision30: String(row.decisao_30d || ""), status: String(row.status_atual || ""), entityId: String(row.entity_id || ""),
    analyzedAt: String(row.analisado_em || ""), referenceDate: String(row.data_referencia || ""),
  }));

  const placements = placementRows.map(row => ({
    name: placementName_(row.posicionamento), spend: number_(row.investimento), share: number_(row.participacao_investimento_30d),
    purchases: number_(row.compras), revenue: number_(row.receita), cpa: number_(row.cpa), roas: number_(row.roas),
    ctr: number_(row.ctr), reading: String(row.leitura || ""),
  }));

  return {
    clientId: spreadsheetId, clientName: match[1], spreadsheetId: spreadsheetId, spreadsheetTitle: spreadsheet.getName(),
    sheetUrl: spreadsheet.getUrl(), sourceMode: "live", refreshedAt: new Date().toISOString(),
    month: monthModel.month, weeks: monthModel.weeks, forecastWeeks: monthModel.forecastWeeks,
    channels: monthModel.channels, decisions: decisions, placements: placements,
  };
}

function monthModel_(monthRows, baseRows) {
  const totals = monthRows.filter(row => String(row.canal).toUpperCase() === "TOTAL")
    .map(row => ({ row: row, period: weekPeriod_(row.periodo_analisado) }))
    .filter(item => item.period)
    .sort((a, b) => a.period.start.getTime() - b.period.start.getTime());
  if (!totals.length) throw new Error("MES_ATUAL não contém linhas TOTAL semanais válidas.");

  const latest = totals[totals.length - 1];
  const target = number_(latest.row.meta_mensal_total);
  const days = totals.reduce((sum, item) => sum + number_(item.row.dias_decorridos), 0);
  const investment = totals.reduce((sum, item) => sum + number_(item.row.investimento_ate_ontem), 0);
  const purchases = totals.reduce((sum, item) => sum + number_(item.row.compras), 0);
  const revenue = totals.reduce((sum, item) => sum + number_(item.row.receita), 0);
  const dailyAverage = days ? investment / days : 0;
  const daysInMonth = new Date(latest.period.end.getFullYear(), latest.period.end.getMonth() + 1, 0).getDate();
  const projection = dailyAverage * daysInMonth;
  const weeks = totals.map(item => weeklySummary_(item.row, item.period, baseRows));

  const channelGroups = {};
  monthRows.filter(row => String(row.canal).toUpperCase() !== "TOTAL" && Math.abs(number_(row.meta_mensal_total) - target) < 0.01)
    .forEach(row => {
      const key = String(row.canal || "");
      if (!channelGroups[key]) channelGroups[key] = { investment: 0, purchases: 0, revenue: 0 };
      channelGroups[key].investment += number_(row.investimento_ate_ontem);
      channelGroups[key].purchases += number_(row.compras);
      channelGroups[key].revenue += number_(row.receita);
    });
  const channels = Object.keys(channelGroups).map(channel => {
    const values = channelGroups[channel];
    return {
      name: channel === "facebook" ? "Meta Ads" : channel === "google_ads" ? "Google Ads" : channel,
      key: channel === "facebook" ? "META" : channel === "google_ads" ? "GOOGLE" : channel.toUpperCase(),
      investment: values.investment, share: investment ? values.investment / investment * 100 : 0,
      projection: days ? values.investment / days * daysInMonth : 0, purchases: values.purchases, revenue: values.revenue,
      cpa: values.purchases ? values.investment / values.purchases : 0, roas: values.investment ? values.revenue / values.investment : 0,
    };
  }).filter(channel => channel.investment > 0);

  return {
    month: {
      period: monthPeriod_(latest.period.end), days: days, investment: investment, target: target, projection: projection,
      purchases: purchases, revenue: revenue, cpa: purchases ? investment / purchases : 0,
      roas: investment ? revenue / investment : 0, dailyAverage: dailyAverage, status: String(latest.row.status_ritmo || ""),
    },
    weeks: weeks,
    forecastWeeks: forecastWeeks_(latest.period.end, target, investment, dailyAverage),
    channels: channels,
  };
}

function weeklySummary_(total, period, baseRows) {
  const start = period.start.getTime();
  const end = period.end.getTime();
  const rows = baseRows.filter(row => {
    const date = sheetDate_(row.date);
    return date && date.getTime() >= start && date.getTime() <= end;
  });
  const metaRows = rows.filter(row => String(row.datasource) === "facebook");
  const linkClicks = metaRows.reduce((sum, row) => sum + number_(row.link_clicks), 0);
  const sessions = metaRows.reduce((sum, row) => sum + number_(row.actions_landing_page_view), 0);
  const metaPurchases = metaRows.reduce((sum, row) => sum + number_(row.actions_offsite_conversion_fb_pixel_purchase), 0);
  const metaInvestment = metaRows.reduce((sum, row) => sum + number_(row.spend), 0);
  const investment = number_(total.investimento_ate_ontem);
  const purchases = number_(total.compras);
  const revenue = number_(total.receita);
  return {
    week: period.week, period: period.label, days: number_(total.dias_decorridos), investment: investment,
    dailyAverage: number_(total.media_diaria_investida), purchases: purchases, revenue: revenue,
    cpa: purchases ? investment / purchases : 0, roas: investment ? revenue / investment : 0,
    conversionRate: sessions ? metaPurchases / sessions * 100 : 0,
    averageTicket: purchases ? revenue / purchases : 0,
    costPerSession: sessions ? metaInvestment / sessions : 0,
    linkClicks: linkClicks, sessions: sessions, conversionPurchases: metaPurchases, status: String(total.status_ritmo || ""),
  };
}

function forecastWeeks_(lastDate, target, investment, currentDaily) {
  const monthEnd = new Date(lastDate.getFullYear(), lastDate.getMonth() + 1, 0, 12);
  let cursor = new Date(lastDate.getFullYear(), lastDate.getMonth(), lastDate.getDate() + 1, 12);
  const remainingDays = Math.max(Math.round((monthEnd.getTime() - cursor.getTime()) / 86400000) + 1, 0);
  const neededDaily = remainingDays && target > investment ? (target - investment) / remainingDays : 0;
  const result = [];
  while (cursor <= monthEnd) {
    const daysUntilSunday = (7 - cursor.getDay()) % 7;
    const end = new Date(Math.min(cursor.getTime() + daysUntilSunday * 86400000, monthEnd.getTime()));
    const days = Math.round((end.getTime() - cursor.getTime()) / 86400000) + 1;
    result.push({
      week: "S" + isoWeek_(cursor), period: rangeLabel_(cursor, end), days: days,
      projectedDaily: currentDaily, neededDaily: neededDaily,
      projectedInvestment: currentDaily * days, neededInvestment: neededDaily * days,
    });
    cursor = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1, 12);
  }
  return result;
}

function weekPeriod_(value) {
  const match = String(value || "").match(/(\d{4})-W(\d+).*?(\d{2})\/(\d{2})\/(\d{4})\s+a\s+(\d{2})\/(\d{2})\/(\d{4})/);
  if (!match) return null;
  const start = new Date(Number(match[5]), Number(match[4]) - 1, Number(match[3]), 12);
  const end = new Date(Number(match[8]), Number(match[7]) - 1, Number(match[6]), 12);
  return { week: "S" + Number(match[2]), start: start, end: end, label: rangeLabel_(start, end) };
}

function sheetDate_(value) {
  if (Object.prototype.toString.call(value) === "[object Date]" && !isNaN(value.getTime())) return new Date(value.getFullYear(), value.getMonth(), value.getDate(), 12);
  const iso = String(value || "").match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]), 12);
  const br = String(value || "").match(/(\d{2})\/(\d{2})\/(\d{4})/);
  return br ? new Date(Number(br[3]), Number(br[2]) - 1, Number(br[1]), 12) : null;
}

function monthPeriod_(end) { return "01–" + pad_(end.getDate()) + " " + monthName_(end.getMonth()) + " " + end.getFullYear(); }
function rangeLabel_(start, end) { return pad_(start.getDate()) + "–" + pad_(end.getDate()) + " " + monthName_(end.getMonth()); }
function monthName_(index) { return ["JAN","FEV","MAR","ABR","MAI","JUN","JUL","AGO","SET","OUT","NOV","DEZ"][index]; }
function pad_(value) { return String(value).padStart(2, "0"); }
function isoWeek_(date) {
  const copy = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = copy.getUTCDay() || 7;
  copy.setUTCDate(copy.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(copy.getUTCFullYear(), 0, 1));
  return Math.ceil((((copy - yearStart) / 86400000) + 1) / 7);
}

function clientFiles_() {
  const root = DriveApp.getFolderById(ECOMMERCE_FOLDER_ID);
  const files = [];
  const seen = {};
  collectSheets_(root, files, seen);
  const folders = root.getFolders();
  while (folders.hasNext()) collectSheets_(folders.next(), files, seen);
  return files;
}

function collectSheets_(folder, files, seen) {
  const iterator = folder.getFilesByType(MimeType.GOOGLE_SHEETS);
  while (iterator.hasNext()) {
    const file = iterator.next();
    if (!seen[file.getId()] && FILE_PATTERN.test(file.getName())) {
      seen[file.getId()] = true;
      files.push(file);
    }
  }
}

function rows_(spreadsheet, sheetName) {
  const sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) throw new Error("Aba obrigatória ausente: " + sheetName);
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(value => String(value).trim());
  return values.slice(1).filter(row => row.some(value => value !== "")).map(row => headers.reduce((object, header, index) => {
    object[header] = row[index]; return object;
  }, {}));
}

function number_(value) { const number = Number(value); return isFinite(number) ? number : 0; }
function percentage_(value) { return number_(value) * 100; }
function compactPeriod_(period) {
  const match = String(period || "").match(/(\d{2})\/(\d{2})\/(\d{4})\s+a\s+(\d{2})\/(\d{2})\/(\d{4})/);
  if (!match) return String(period || "");
  const months = ["JAN","FEV","MAR","ABR","MAI","JUN","JUL","AGO","SET","OUT","NOV","DEZ"];
  return match[1] + "–" + match[4] + " " + months[Number(match[5]) - 1] + " " + match[6];
}
function placementName_(value) {
  const names = { instagram_stories:"Instagram Stories", feed:"Feed", instagram_reels:"Instagram Reels", facebook_reels:"Facebook Reels", facebook_stories:"Facebook Stories", instream_video:"In-stream video", instagram_explore_grid_home:"Explore grid", threads_feed:"Threads Feed", right_hand_column:"Right hand column", marketplace:"Marketplace" };
  return names[String(value)] || String(value || "").replace(/_/g, " ");
}
function json_(payload) { return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON); }
