import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("renderiza o dashboard de e-commerce com os controles essenciais", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>Dê\.Office · Performance E-commerce<\/title>/i);
  assert.match(html, /Vendas, retorno/);
  assert.match(html, /aria-label="Selecionar cliente"/);
  assert.match(html, /aria-label="Atualizar dados agora"/);
  assert.match(html, /Visão geral/);
  assert.match(html, /Oportunidades/);
  assert.match(html, /Inteligência/);
  assert.match(html, /Posicionamentos/);
  assert.match(html, /Fonte verdadeira: base_30d/);
});

test("mantém descoberta e atualização automática dos clientes", async () => {
  const [page, route, connector] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/api/dashboard/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../integrations/google-apps-script/DashboardApi.gs", import.meta.url), "utf8"),
  ]);

  assert.match(page, /const refreshClients = useCallback/);
  assert.match(page, /const fetchJson = useCallback/);
  assert.match(page, /requestSequence/);
  assert.match(page, /Os dados do cliente anterior foram ocultados/);
  assert.match(page, /setInterval\(\(\) => refreshClients/);
  assert.match(page, /if \(manual\) await refreshClients\(\)/);
  assert.match(page, /setInterval\(\(\) => refreshData\(clientId\), 5 \* 60 \* 1000\)/);
  assert.match(page, /MES_ATUAL · evolução semanal/);
  assert.match(page, /Compra Meta ÷ landing page Meta/);
  assert.match(page, /Custo por sessão/);
  assert.match(page, /Somente Meta/);
  assert.match(page, /Meta \+ Google/);
  assert.match(page, /Compras Meta ÷ landing pages Meta/);
  assert.match(page, /Próximas semanas/);
  assert.match(route, /DASHBOARD_DATA_ENDPOINT/);
  assert.match(route, /cache: "no-store"/);
  assert.match(route, /for \(let attempt = 0; attempt < 2/);
  assert.match(route, /Não foi possível conectar à planilha agora/);
  assert.match(connector, /ECOMMERCE_FOLDER_ID/);
  assert.match(connector, /function clientFiles_\(\)/);
  assert.match(connector, /function monthModel_\(monthRows, baseRows\)/);
  assert.match(connector, /function weeklySummary_\(total, period, baseRows\)/);
  assert.match(connector, /metaPurchases \/ sessions \* 100/);
  assert.match(connector, /function forecastWeeks_\(lastDate, target, investment, currentDaily\)/);
  assert.match(connector, /tendencia_3d/);
  assert.match(connector, /roas_meta/);
  assert.match(connector, /frequencia_7d/);
  assert.match(connector, /root\.getFolders\(\)/);
  assert.match(connector, /\[CLIENTE\] Base Meta Ads 30 dias/);
});
