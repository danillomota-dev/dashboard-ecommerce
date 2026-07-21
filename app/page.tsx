"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { clientOptions as fallbackClients, clientSnapshots, type ClientOption, type DashboardSnapshot, type DecisionData } from "./dashboard-snapshots";

const brl = (value: number, compact = false) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: compact ? 0 : 2 }).format(value);
const num = (value: number, digits = 0) => new Intl.NumberFormat("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);

const normalizeKey = (value = "") => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
const trendTone = (value = "") => normalizeKey(value).toLowerCase().replace(/\s+/g, "-");
const variation = (value?: number) => value === undefined || !Number.isFinite(value) ? "—" : `${value > 0 ? "+" : ""}${num(value, 1)}%`;
const trendScore = (item: DecisionData) => normalizeKey(item.trend3) === "PIORANDO" ? 0 : normalizeKey(item.trend3) === "MELHORANDO" ? 2 : 1;
const priorityScore = (priority: string) => (new Map([["CRITICA",0],["ATENCAO",1],["NORMAL",2],["OPORTUNIDADE",3],["MONITORAR",4]])).get(normalizeKey(priority)) ?? 5;
const parsedNumber = (value?: string) => value && value !== "N/D" ? Number(value.replace(/\./g, "").replace(",", ".")) : undefined;
const hydrateDecision = (item: DecisionData): DecisionData => {
  if (item.trend3 || item.roasTarget) return item;
  const source = item.reason || "";
  const decision = source.match(/ROAS\s+([\d.,]+)\s+versus meta\s+([\d.,]+);\s+CPA\s+(?:R\$\s+)?([\d.,]+|N\/D)\s+versus meta\s+(?:R\$\s+)?([\d.,]+)/i);
  const trend7 = source.match(/Tendência 7D:\s*([^\n(]+)\s*\(ROAS\s+([\d.,+-]+|N\/D)%?,\s*CPA\s+([\d.,+-]+|N\/D)%?\)/i);
  const trend3 = source.match(/Tendência 3D:\s*([^\n(]+)\s*\(ROAS\s+([\d.,+-]+|N\/D)%?,\s*CPA\s+([\d.,+-]+|N\/D)%?\)/i);
  const roasTarget = parsedNumber(decision?.[2]);
  const cpa30 = parsedNumber(decision?.[3]);
  const cpaTarget = parsedNumber(decision?.[4]);
  const roasVariation7 = parsedNumber(trend7?.[2]);
  const cpaVariation7 = parsedNumber(trend7?.[3]);
  const roasVariation3 = parsedNumber(trend3?.[2]);
  const cpaVariation3 = parsedNumber(trend3?.[3]);
  const roas7 = roasVariation7 === undefined ? undefined : item.roas30 * (1 + roasVariation7 / 100);
  const cpa7 = cpa30 !== undefined && cpaVariation7 !== undefined ? cpa30 * (1 + cpaVariation7 / 100) : undefined;
  return {
    ...item, roasTarget, cpaTarget, cpa30, roasVariation7, cpaVariation7, roasVariation3, cpaVariation3,
    trend7: trend7?.[1].trim(), trend3: trend3?.[1].trim(), decision30: source.split("\n")[0],
    trendDiagnosis: source.split("\n\n").slice(1).join(" "), roas7,
    roas3: roas7 !== undefined && roasVariation3 !== undefined ? roas7 * (1 + roasVariation3 / 100) : undefined,
    cpa7, cpa3: cpa7 !== undefined && cpaVariation3 !== undefined ? cpa7 * (1 + cpaVariation3 / 100) : undefined,
  };
};

type View = "visao" | "decisoes" | "inteligencia" | "posicoes";

export default function Home() {
  const initialClientId = fallbackClients[0].id;
  const [active, setActive] = useState<View>("visao");
  const [priority, setPriority] = useState("TODAS");
  const [platform, setPlatform] = useState("TODAS");
  const [trend, setTrend] = useState("TODAS");
  const [clients, setClients] = useState<ClientOption[]>(fallbackClients);
  const [clientId, setClientId] = useState(initialClientId);
  const [snapshot, setSnapshot] = useState<DashboardSnapshot>(clientSnapshots[initialClientId]);
  const [syncing, setSyncing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [syncError, setSyncError] = useState("");
  const requestSequence = useRef(0);
  const { month, channels, decisions: sourceDecisions, placements, sheetUrl, clientName } = snapshot;
  const decisions = useMemo(() => sourceDecisions.map(hydrateDecision), [sourceDecisions]);
  const weeks = snapshot.weeks || [];
  const forecastWeeks = snapshot.forecastWeeks || [];
  const filtered = useMemo(() => decisions
    .filter((item) => (priority === "TODAS" || item.priority === priority) && (platform === "TODAS" || item.platform === platform) && (trend === "TODAS" || item.trend3 === trend))
    .sort((a,b) => priorityScore(a.priority) - priorityScore(b.priority) || trendScore(a) - trendScore(b) || b.spend30 - a.spend30), [decisions, priority, platform, trend]);
  const targetProgress = month.target > 0 ? month.investment / month.target * 100 : 0;
  const projectionGap = month.target - month.projection;
  const purchasePace = month.days > 0 ? month.purchases / month.days : 0;
  const priorityOptions = useMemo(() => ["TODAS", ...Array.from(new Set(decisions.map(item => item.priority).filter(Boolean)))], [decisions]);
  const platformOptions = useMemo(() => ["TODAS", ...Array.from(new Set(decisions.map(item => item.platform).filter(Boolean)))], [decisions]);
  const trendOptions = useMemo(() => ["TODAS", ...Array.from(new Set(decisions.map(item => item.trend3 || "").filter(Boolean)))], [decisions]);
  const queueSummary = useMemo(() => ({
    opportunities: decisions.filter(item => normalizeKey(item.priority) === "OPORTUNIDADE").length,
    monitor: decisions.filter(item => normalizeKey(item.priority) === "MONITORAR").length,
    worsening: decisions.filter(item => normalizeKey(item.trend3) === "PIORANDO").length,
    improving: decisions.filter(item => normalizeKey(item.trend3) === "MELHORANDO").length,
    belowGoal: decisions.filter(item => (item.roasTarget || 0) > 0 && item.roas30 < (item.roasTarget || 0)).length,
  }), [decisions]);
  const intelligenceGroups = useMemo(() => ([
    { key: "scale", eyebrow: "Escala possível", title: "Retorno forte para ampliar", description: "Oportunidades com ROAS de 30 dias acima da meta. A tendência recente define a velocidade do teste.", items: decisions.filter(item => normalizeKey(item.priority) === "OPORTUNIDADE" && item.roas30 >= (item.roasTarget || 0)) },
    { key: "protect", eyebrow: "Proteção de resultado", title: "Vencedores perdendo força", description: "Itens rentáveis no mês, mas com piora nos últimos 3 dias. Preserve o que funciona antes de cortar ou escalar.", items: decisions.filter(item => item.roas30 >= (item.roasTarget || Infinity) && normalizeKey(item.trend3) === "PIORANDO") },
    { key: "repair", eyebrow: "Correção prioritária", title: "Resultado abaixo da meta", description: "Itens com retorno de 30 dias abaixo da meta. Comece pelos que também pioram no curto prazo.", items: decisions.filter(item => (item.roasTarget || 0) > 0 && item.roas30 < (item.roasTarget || 0) && normalizeKey(item.priority) !== "MONITORAR") },
    { key: "learn", eyebrow: "Coleta de evidência", title: "Ainda cedo para decidir", description: "Itens em monitoramento até alcançar o gasto mínimo configurado na planilha.", items: decisions.filter(item => normalizeKey(item.priority) === "MONITORAR") },
  ]), [decisions]);
  const focusDecision = useMemo(() => decisions.find(item => item.priority === "CRÍTICA") || decisions.find(item => item.priority === "OPORTUNIDADE") || decisions[0], [decisions]);
  const topRevenue = useMemo(() => [...placements].sort((a,b) => b.revenue-a.revenue)[0], [placements]);
  const topRoas = useMemo(() => [...placements].sort((a,b) => b.roas-a.roas)[0], [placements]);
  const topCtr = useMemo(() => [...placements].sort((a,b) => b.ctr-a.ctr)[0], [placements]);
  const latestWeek = weeks.at(-1);
  const previousWeek = weeks.at(-2);
  const maxWeeklyInvestment = Math.max(...weeks.map(week => week.investment), 1);
  const investmentChange = latestWeek && previousWeek && previousWeek.investment ? (latestWeek.investment / previousWeek.investment - 1) * 100 : 0;
  const cpaChange = latestWeek && previousWeek && previousWeek.cpa ? (latestWeek.cpa / previousWeek.cpa - 1) * 100 : 0;
  const roasChange = latestWeek && previousWeek && previousWeek.roas ? (latestWeek.roas / previousWeek.roas - 1) * 100 : 0;
  const neededDaily = forecastWeeks[0]?.neededDaily || 0;
  const paceGap = month.dailyAverage && neededDaily ? (neededDaily / month.dailyAverage - 1) * 100 : 0;
  const selectedClientName = clients.find(client => client.id === clientId)?.name || "cliente";
  const clientChanging = snapshot.clientId !== clientId;

  const fetchJson = useCallback(async (url: string, attempts = 2) => {
    let lastError: unknown;
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      try {
        const response = await fetch(url, { cache: "no-store" });
        const payload = await response.json().catch(() => ({})) as { error?: string };
        if (!response.ok) throw new Error(payload.error || "A fonte de dados não respondeu.");
        return payload;
      } catch (error) {
        lastError = error;
        if (attempt + 1 < attempts) await new Promise(resolve => window.setTimeout(resolve, 650));
      }
    }
    throw lastError;
  }, []);

  const refreshClients = useCallback(async () => {
    const payload = await fetchJson(`/api/dashboard?_=${Date.now()}`) as { clients?: ClientOption[] };
    if (payload.clients?.length) setClients(payload.clients);
  }, [fetchJson]);

  const refreshData = useCallback(async (selectedClient: string, manual = false) => {
    const sequence = ++requestSequence.current;
    if (manual) setSyncing(true);
    setSyncError("");
    try {
      if (manual) await refreshClients().catch(() => undefined);
      const next = await fetchJson(`/api/dashboard?client=${encodeURIComponent(selectedClient)}&_=${Date.now()}`) as DashboardSnapshot;
      if (sequence !== requestSequence.current) return;
      setSnapshot(next);
      setLastUpdated(new Date());
    } catch (error) {
      if (sequence === requestSequence.current) setSyncError(error instanceof Error ? error.message : "Falha ao atualizar.");
    } finally {
      if (manual && sequence === requestSequence.current) setSyncing(false);
    }
  }, [fetchJson, refreshClients]);

  useEffect(() => {
    const first = window.setTimeout(() => refreshClients().catch(() => undefined), 0);
    const timer = window.setInterval(() => refreshClients().catch(() => undefined), 5 * 60 * 1000);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, [refreshClients]);

  useEffect(() => {
    const initialTimer = window.setTimeout(() => refreshData(clientId), 0);
    const timer = window.setInterval(() => refreshData(clientId), 5 * 60 * 1000);
    return () => { window.clearTimeout(initialTimer); window.clearInterval(timer); };
  }, [clientId, refreshData]);

  const go = (view: View) => { setActive(view); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const changeClient = (nextClient: string) => {
    setClientId(nextClient);
    setPriority("TODAS");
    setPlatform("TODAS");
    setTrend("TODAS");
    setActive("visao");
  };

  return <main>
    <header className="site-header topbar">
      <button className="wordmark" onClick={() => go("visao")} aria-label="Ir para visão geral"><span>dê.</span><small>office</small></button>
      <nav aria-label="Navegação principal">
        <button className={active === "visao" ? "active" : ""} onClick={() => go("visao")}>Visão geral</button>
        <button className={active === "decisoes" ? "active" : ""} onClick={() => go("decisoes")}>Oportunidades <span>{decisions.length}</span></button>
        <button className={active === "inteligencia" ? "active" : ""} onClick={() => go("inteligencia")}>Inteligência</button>
        <button className={active === "posicoes" ? "active" : ""} onClick={() => go("posicoes")}>Posicionamentos</button>
      </nav>
      <div className="data-controls">
        <label><span>Cliente</span><select aria-label="Selecionar cliente" value={clientId} onChange={event => changeClient(event.target.value)}>{clients.map(client => <option key={client.id} value={client.id}>{client.name}</option>)}</select></label>
        <button className="refresh-button" onClick={() => refreshData(clientId, true)} disabled={syncing} aria-label="Atualizar dados agora"><i>↻</i>{syncing ? "Atualizando" : "Atualizar"}</button>
        <a className="sheet-link" href={sheetUrl} target="_blank" rel="noreferrer">Base <span>↗</span></a>
      </div>
    </header>

    <div className="page-shell">
      <div className="sync-line" role="status"><span className={snapshot.sourceMode === "live" ? "live" : "snapshot"}><i/>{snapshot.sourceMode === "live" ? "Dados lidos da planilha" : "Cópia local de segurança"}</span><span>{clients.length} {clients.length === 1 ? "cliente disponível" : "clientes disponíveis"}</span><span>{snapshot.sourceMode === "live" ? "Nova leitura a cada 5 min" : "Conexão ao vivo indisponível"}</span>{lastUpdated && <span>Última leitura {lastUpdated.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}</span>}{syncError && <strong>{syncError}</strong>}</div>
      {snapshot.dataWarning && <div className="data-warning"><strong>Atenção à fonte</strong><span>{snapshot.dataWarning}</span></div>}
      {clientChanging && <section className="client-loading" role="status"><span>{syncError ? "A leitura não foi concluída" : "Trocando cliente"}</span><h1>{syncError ? `Não conseguimos abrir ${selectedClientName}.` : `Carregando ${selectedClientName}…`}</h1><p>{syncError ? "Os dados do cliente anterior foram ocultados para evitar uma leitura incorreta." : "Buscando a versão mais recente diretamente da planilha."}</p>{syncError && <button className="button primary" onClick={() => refreshData(clientId, true)} disabled={syncing}>{syncing ? "Tentando novamente" : "Tentar novamente"}</button>}</section>}
      {!clientChanging && active === "visao" && <>
        <section className="goals" aria-label="Ritmo do investimento"><div><span>Meta mensal</span><strong>{month.target > 0 ? brl(month.target) : "Não definida"}</strong><small>{month.target > 0 ? `${num(targetProgress,1)}% realizado` : "Configure na aba metas"}</small></div><div><span>Projeção de fechamento</span><strong>{brl(month.projection)}</strong><small className={month.target > 0 && month.projection >= month.target ? "ok" : "attention"}>{month.target > 0 ? (month.projection >= month.target ? "No ritmo ou acima da meta" : `${brl(Math.abs(projectionGap))} abaixo da meta`) : "Estimativa no ritmo atual"}</small></div><div><span>Leitura do mês</span><strong>{month.status || (month.target > 0 && month.projection >= month.target ? "No ritmo da meta" : "Acompanhar ritmo")}</strong><small>{month.days} dias analisados</small></div></section>
        <section className="hero">
          <div className="hero-copy">
            <p className="kicker">E-commerce · {clientName}</p>
            <h1>Vendas, retorno<br/>e onde <em>agir agora.</em></h1>
            <p className="hero-lead">Entenda quanto a mídia vendeu, a eficiência do investimento e quais decisões têm maior impacto no resultado.</p>
            <div className="hero-actions"><button className="button primary" onClick={() => go("decisoes")}>Abrir fila de decisão</button><button className="button secondary" onClick={() => go("posicoes")}>Comparar posicionamentos</button></div>
          </div>
          <article className="hero-number">
            <div className="card-top"><span>Receita atribuída no mês</span><span className="verified"><i/> {month.period}</span></div>
            <strong>{brl(month.revenue)}</strong>
            <p className="hero-return"><b>{num(month.roas,2)}×</b> de retorno sobre o investimento</p>
            <div className="progress"><i style={{width:`${Math.min(targetProgress,100)}%`}}/></div>
            <div className="progress-copy"><span>{month.target > 0 ? `${num(targetProgress,1)}% da meta de investimento` : "Meta mensal não definida"}</span><span>{brl(month.investment)} investidos</span></div>
            <div className="forecast"><div><small>Compras atribuídas</small><b>{num(month.purchases,1)}</b></div><div><small>Custo por compra</small><b>{brl(month.cpa)}</b></div></div>
          </article>
        </section>

        <section className="metric-strip" aria-label="Indicadores principais">
          <article><span>Investido no mês</span><strong>{brl(month.investment,true)}</strong><small>{brl(month.dailyAverage)} por dia</small></article>
          <article><span>Receita atribuída</span><strong>{brl(month.revenue,true)}</strong><small>{num(month.roas,2)}× o investimento</small></article>
          <article><span>Compras</span><strong>{num(month.purchases,1)}</strong><small>{num(purchasePace,1)} por dia</small></article>
          <article><span>Custo por compra</span><strong>{brl(month.cpa)}</strong><small>CPA consolidado do mês</small></article>
        </section>

        {weeks.length > 0 && <section className="month-section">
          <div className="section-heading month-heading"><div><p className="kicker">MES_ATUAL · evolução semanal</p><h2>Como o mês está se movendo.</h2></div><p>Resultados consolidados mostram o negócio. Métricas de sessão mostram exclusivamente o funil da Meta Ads.</p></div>
          <div className="metric-scope" role="note" aria-label="Escopo das métricas"><div><span className="scope-all">Meta + Google</span><p>Investimento, CPA, ROAS e ticket médio consideram os dois canais.</p></div><div><span className="scope-meta">Somente Meta</span><p>Taxa de conversão e custo por sessão usam landing pages e compras registradas pela Meta.</p></div></div>
          {latestWeek && previousWeek && <div className="month-insight"><span>Leitura mais importante</span><strong>Na última semana, o investimento total {investmentChange >= 0 ? "subiu" : "caiu"} {num(Math.abs(investmentChange),1)}%, o CPA consolidado {cpaChange <= 0 ? "melhorou" : "piorou"} {num(Math.abs(cpaChange),1)}% e o ROAS {roasChange >= 0 ? "subiu" : "caiu"} {num(Math.abs(roasChange),1)}%.</strong><p>{num(latestWeek.purchases,1)} compras no total, ticket médio de {brl(latestWeek.averageTicket)} e conversão Meta de {num(latestWeek.conversionRate,2)}% entre landing page e compra.</p></div>}
          <div className="metric-guide ecommerce-guide"><div><em className="scope-all">Meta + Google</em><b>Investimento</b><span>Total aplicado na semana</span></div><div><em className="scope-all">Meta + Google</em><b>CPA</b><span>Investimento ÷ compras</span></div><div><em className="scope-all">Meta + Google</em><b>ROAS</b><span>Receita ÷ investimento</span></div><div><em className="scope-meta">Somente Meta</em><b>Tx. conversão</b><span>Compras Meta ÷ landing pages Meta</span></div><div><em className="scope-all">Meta + Google</em><b>Ticket médio</b><span>Receita ÷ compras</span></div><div><em className="scope-meta">Somente Meta</em><b>Custo por sessão</b><span>Investimento Meta ÷ landing pages Meta</span></div></div>
          <div className="ecom-week-grid">{weeks.map((week,index) => <article className={`ecom-week-card ${index === weeks.length - 1 ? "latest" : ""}`} key={`${week.week}-${week.period}`}>
            <div className="week-title"><div><span>{week.week}</span><strong>{week.period}</strong><small>{week.days} dias analisados</small></div>{index === weeks.length - 1 && <b>Mais recente</b>}</div>
            <div className="week-track"><i style={{width:`${week.investment / maxWeeklyInvestment * 100}%`}}/></div>
            <div className="week-core"><div><span>Investimento total</span><strong>{brl(week.investment)}</strong><small>{brl(week.dailyAverage)} por dia · Meta + Google</small></div><div><span>CPA consolidado</span><strong>{brl(week.cpa)}</strong><small>{num(week.purchases,1)} compras totais</small></div><div><span>ROAS consolidado</span><strong>{num(week.roas,2)}×</strong><small>{brl(week.revenue)} em receita</small></div></div>
            <div className="efficiency-label"><span>Eficiência comercial</span><small>Ticket consolidado · sessão somente Meta</small></div>
            <div className="commerce-efficiency"><div className="meta-only"><span>Tx. conversão Meta</span><strong>{week.sessions ? `${num(week.conversionRate,2)}%` : "—"}</strong><small>Compra Meta ÷ landing page Meta</small></div><div><span>Ticket médio total</span><strong>{week.purchases ? brl(week.averageTicket) : "—"}</strong><small>Meta + Google · receita por compra</small></div><div className="meta-only"><span>Custo/sessão Meta</span><strong>{week.sessions ? brl(week.costPerSession) : "—"}</strong><small>Meta Ads · {num(week.sessions)} landing pages</small></div></div>
            {week.status && <p className="week-status"><i/>{week.status}</p>}
          </article>)}</div>
          {forecastWeeks.length > 0 && <div className="pace-section"><div className="pace-summary"><div><p className="kicker">Próximas semanas · Meta + Google</p><h3>O ritmo diário que leva até a meta.</h3></div><div><span>Média total realizada</span><strong>{brl(month.dailyAverage)}/dia</strong></div><div><span>Total necessário daqui em diante</span><strong>{brl(neededDaily)}/dia</strong><small>{paceGap >= 0 ? `${num(paceGap,1)}% acima do ritmo atual` : `${num(Math.abs(paceGap),1)}% abaixo do ritmo atual`}</small></div></div><div className="forecast-week-grid">{forecastWeeks.map(week => <article key={`${week.week}-${week.period}`}><div><span>{week.week}</span><b>{week.period}</b><small>{week.days} dias projetados · Meta + Google</small></div><dl><div><dt>No ritmo atual</dt><dd>{brl(week.projectedInvestment)}</dd><small>{brl(week.projectedDaily)}/dia</small></div><div><dt>Para atingir a meta</dt><dd>{brl(week.neededInvestment)}</dd><small>{brl(week.neededDaily)}/dia</small></div></dl></article>)}</div></div>}
        </section>}

        <section className="section">
          <div className="section-heading"><div><p className="kicker">MES_ATUAL · canais</p><h2>Quem sustenta o resultado.</h2></div><p>{month.period} · {month.days} dias analisados</p></div>
          <div className="channel-grid">{channels.map(channel => <article className="channel" key={channel.key}>
            <div className="channel-title"><span className={`channel-mark ${channel.key.toLowerCase()}`}>{channel.key === "META" ? "∞" : "G"}</span><div><h3>{channel.name}</h3><p>{num(channel.share,1)}% do investimento</p></div><b>ROAS {num(channel.roas,2)}</b></div>
            <div className="channel-number"><small>Investido</small><strong>{brl(channel.investment)}</strong></div>
            <div className="channel-bar"><i style={{width:`${channel.share}%`}}/></div>
            <dl><div><dt>Receita</dt><dd>{brl(channel.revenue,true)}</dd></div><div><dt>Compras</dt><dd>{num(channel.purchases,1)}</dd></div><div><dt>CPA</dt><dd>{brl(channel.cpa)}</dd></div><div><dt>Projeção</dt><dd>{brl(channel.projection,true)}</dd></div></dl>
          </article>)}</div>
        </section>

        <section className="split-section">
          <article className="story-card dark"><p className="kicker">30 dias</p><h2>Onde o retorno<br/>acontece.</h2><div className="mini-bars">{placements.slice(0,5).map((item,index)=><div key={item.name}><span>{String(index+1).padStart(2,"0")} · {item.name}</span><i><b style={{width:`${Math.max(item.share*2,2)}%`}}/></i><strong>{num(item.roas,2)}</strong></div>)}</div><button className="text-link" onClick={()=>go("posicoes")}>Ver todos os posicionamentos →</button></article>
          <article className="story-card cream"><p className="kicker">Próxima decisão</p><h2>{focusDecision ? "O sinal mais importante da fila." : "Nenhuma ação pendente agora."}</h2><p>{focusDecision ? `${focusDecision.item}: ${focusDecision.reason}. ${focusDecision.action}` : "A planilha não trouxe diagnósticos pendentes para este cliente."}</p>{focusDecision && <button className="button primary" onClick={()=>go("decisoes")}>Abrir diagnóstico completo</button>}</article>
        </section>
      </>}

      {!clientChanging && active === "decisoes" && <section className="view">
        <div className="view-hero"><div><p className="kicker">FILA_DECISAO · {clientName}</p><h1>O que merece<br/><em>ação agora.</em></h1><p>A fila cruza o resultado consolidado de 30 dias com os sinais de 7 e 3 dias. Assim, uma oscilação curta não vira decisão precipitada.</p></div><strong>{String(decisions.length).padStart(2,"0")}<small>itens analisados</small></strong></div>
        <div className="queue-summary" aria-label="Resumo da fila"><article><span>Possibilidades de escala</span><strong>{queueSummary.opportunities}</strong><small>retorno acima da referência</small></article><article><span>Piora no curto prazo</span><strong>{queueSummary.worsening}</strong><small>tendência de 3 dias</small></article><article><span>Abaixo do ROAS-meta</span><strong>{queueSummary.belowGoal}</strong><small>leitura consolidada de 30 dias</small></article><article><span>Pedem mais evidência</span><strong>{queueSummary.monitor}</strong><small>aguardando gasto mínimo</small></article></div>
        <div className="queue-note"><span>Como ler</span><p><b>30 dias decide o mérito.</b> 7 dias confirma direção. 3 dias antecipa mudança — sem substituir a base consolidada.</p><button onClick={() => go("inteligencia")}>Ver padrões da conta →</button></div>
        <div className="filters" aria-label="Filtros da fila"><div><span>Prioridade</span>{priorityOptions.map(v=><button key={v} className={priority===v?"selected":""} onClick={()=>setPriority(v)}>{v}</button>)}</div><div><span>Plataforma</span>{platformOptions.map(v=><button key={v} className={platform===v?"selected":""} onClick={()=>setPlatform(v)}>{v}</button>)}</div><div><span>Tendência 3D</span>{trendOptions.map(v=><button key={v} className={trend===v?"selected":""} onClick={()=>setTrend(v)}>{v}</button>)}</div></div>
        <p className="result-count">{filtered.length} {filtered.length===1?"item encontrado":"itens encontrados"}</p>
        <div className="decision-list">{filtered.map((item,index)=><article className="decision" key={`${item.item}-${index}`}>
          <div className="decision-no">{String(index+1).padStart(2,"0")}</div><div className="decision-body"><div className="tags"><span className={trendTone(item.priority)}>{item.priority}</span><span>{item.level}</span><span>{item.platform}</span>{item.status && <span className="status-tag">{item.status}</span>}</div><h3>{item.item}</h3><p>{item.campaign}</p>
          <div className="trend-line"><div><span>30 dias</span><b>{item.roasTarget ? (item.roas30 >= item.roasTarget ? "Acima da meta" : "Abaixo da meta") : "Resultado consolidado"}</b></div><div><span>7 dias</span><b className={trendTone(item.trend7)}>{item.trend7 || "Sem leitura"}</b></div><div><span>3 dias</span><b className={trendTone(item.trend3)}>{item.trend3 || "Sem leitura"}</b></div></div>
          <div className="callout"><small>Por que entrou na fila</small><strong>{item.decision30 || item.reason}</strong>{item.trendDiagnosis && <p>{item.trendDiagnosis}</p>}</div><div className="suggestion"><small>Próximo passo recomendado</small><p>{item.action}</p></div></div>
          <div className="decision-metrics"><div className="target-line"><span>Referências configuradas</span><b>ROAS {item.roasTarget ? num(item.roasTarget,2) : "—"} · CPA {item.cpaTarget ? brl(item.cpaTarget) : "—"}</b></div><div className="window-metrics"><article><span>3D</span><b>{item.roas3 !== undefined ? `${num(item.roas3,2)}×` : "—"}</b><small>CPA {item.cpa3 ? brl(item.cpa3) : "—"}</small><em className={trendTone(item.trend3)}>ROAS {variation(item.roasVariation3)}</em></article><article><span>7D</span><b>{item.roas7 !== undefined ? `${num(item.roas7,2)}×` : "—"}</b><small>CPA {item.cpa7 ? brl(item.cpa7) : "—"}</small><em className={trendTone(item.trend7)}>ROAS {variation(item.roasVariation7)}</em></article><article className="main-window"><span>30D</span><b>{num(item.roas30,2)}×</b><small>CPA {item.cpa30 ? brl(item.cpa30) : "—"}</small><em>{brl(item.spend30)} investidos</em></article></div><div className="media-signals"><span>CTR 3D <b>{item.ctr3 !== undefined ? `${num(item.ctr3,2)}%` : "—"}</b></span><span>Frequência 7D <b>{item.frequency7 !== undefined ? num(item.frequency7,2) : "—"}</b></span><span>Gasto mínimo <b>{item.minimumSpend ? brl(item.minimumSpend) : "—"}</b></span></div></div>
        </article>)}</div>
      </section>}

      {!clientChanging && active === "inteligencia" && <section className="view intelligence-view">
        <div className="view-hero"><div><p className="kicker">INTELIGÊNCIA · FILA_DECISAO</p><h1>O padrão por trás<br/><em>das decisões.</em></h1><p>Uma leitura gerencial da conta: onde há espaço para escala, onde o resultado precisa ser protegido e onde ainda faltam dados para agir.</p></div><strong>{queueSummary.improving}<small>sinais melhorando em 3D</small></strong></div>
        <div className="intelligence-lead"><div><span>Leitura executiva</span><h2>{queueSummary.worsening > queueSummary.improving ? "O curto prazo pede proteção antes de acelerar." : "Há mais sinais de melhora do que de deterioração."}</h2></div><p>{queueSummary.opportunities} oportunidades estão mapeadas. {queueSummary.worsening} itens pioram em 3 dias e {queueSummary.belowGoal} ainda operam abaixo do ROAS-meta de 30 dias. Use esta aba para escolher a ordem da análise; a decisão detalhada continua em Oportunidades.</p></div>
        <div className="intelligence-grid">{intelligenceGroups.map(group => <article className={`intelligence-card ${group.key}`} key={group.key}><div><span>{group.eyebrow}</span><strong>{String(group.items.length).padStart(2,"0")}</strong></div><h2>{group.title}</h2><p>{group.description}</p><ul>{group.items.slice(0,3).map((item,index)=><li key={`${item.item}-${index}`}><div><b>{item.item}</b><small>{item.platform} · {item.level}</small></div><span>{num(item.roas30,2)}×<small>ROAS 30D</small></span></li>)}</ul>{group.items.length > 0 ? <button onClick={() => { setPriority(group.key === "learn" ? "MONITORAR" : group.key === "scale" ? "OPORTUNIDADE" : "TODAS"); setTrend(group.key === "protect" ? "PIORANDO" : "TODAS"); go("decisoes"); }}>Abrir {group.items.length === 1 ? "item" : `${group.items.length} itens`} →</button> : <small className="empty-group">Nenhum item nesta leitura.</small>}</article>)}</div>
        <div className="signal-board"><div><p className="kicker">SINAIS DE MÍDIA</p><h2>Pressão e eficiência,<br/>lado a lado.</h2><p>CTR ajuda a enxergar interesse. Frequência mostra pressão de entrega. Nenhum dos dois substitui CPA e ROAS na decisão final.</p></div><div className="signal-table"><div className="signal-head"><span>Item</span><span>CTR 3D</span><span>Freq. 7D</span><span>ROAS 30D / meta</span></div>{[...decisions].sort((a,b)=>(b.frequency7 || 0)-(a.frequency7 || 0)).slice(0,6).map(item=><button key={`${item.entityId}-${item.item}`} onClick={()=>{setPriority(item.priority);setPlatform(item.platform);setTrend("TODAS");go("decisoes")}}><span><b>{item.item}</b><small>{item.platform} · {item.level}</small></span><span>{item.ctr3 !== undefined ? `${num(item.ctr3,2)}%` : "—"}<small>{variation(item.ctrVariation3)} vs. 7D</small></span><span>{item.frequency7 !== undefined ? num(item.frequency7,2) : "—"}<small>{(item.frequency7 || 0) >= 4 ? "pressão alta" : "sob controle"}</small></span><span>{num(item.roas30,2)}×<small>meta {item.roasTarget ? `${num(item.roasTarget,2)}×` : "—"}</small></span></button>)}</div></div>
      </section>}

      {!clientChanging && active === "posicoes" && <section className="view">
        <div className="view-hero"><div><p className="kicker">PRINCIPAIS_POSICIONAMENTOS · 30D</p><h1>Inventário que<br/><em>gera resultado.</em></h1><p>Janela móvel de 30 dias, atualizada diretamente pela planilha do cliente.</p></div><strong>30<small>dias analisados</small></strong></div>
        <div className="placement-highlights"><article><span>Top em receita</span><strong>{topRevenue?.name ?? "—"}</strong><small>{topRevenue ? brl(topRevenue.revenue) : "—"}</small></article><article><span>Melhor ROAS</span><strong>{topRoas?.name ?? "—"}</strong><small>{topRoas ? num(topRoas.roas,2) : "—"}</small></article><article><span>Melhor CTR</span><strong>{topCtr?.name ?? "—"}</strong><small>{topCtr ? `${num(topCtr.ctr,2)}%` : "—"}</small></article></div>
        <div className="table-wrap"><table><thead><tr><th>Posicionamento</th><th>Participação</th><th>Investimento</th><th>Compras</th><th>Receita</th><th>CPA</th><th>ROAS</th><th>Leitura</th></tr></thead><tbody>{placements.map((item,index)=><tr key={item.name}><td><span className="rank">{String(index+1).padStart(2,"0")}</span><strong>{item.name}</strong></td><td><div className="share"><i style={{width:`${Math.max(item.share*2,2)}%`}}/><span>{num(item.share,2)}%</span></div></td><td>{brl(item.spend)}</td><td>{num(item.purchases)}</td><td>{brl(item.revenue)}</td><td>{item.cpa?brl(item.cpa):"—"}</td><td><b>{item.roas?num(item.roas,2):"—"}</b></td><td><span className={`reading ${item.roas===0?"warning":""}`}>{item.reading}</span></td></tr>)}</tbody></table></div>
      </section>}

      <footer><div><span>dê.</span><small>office</small></div><p>{clientChanging ? `Carregando ${selectedClientName}` : snapshot.spreadsheetTitle} · Fonte verdadeira: base_30d · Resumos: MES_ATUAL, FILA_DECISAO e PRINCIPAIS_POSICIONAMENTOS</p>{!clientChanging && <a href={sheetUrl} target="_blank" rel="noreferrer">Google Sheets ↗</a>}</footer>
    </div>
  </main>;
}
