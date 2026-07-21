import { clientOptions, clientSnapshots } from "../../dashboard-snapshots";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const clientId = url.searchParams.get("client");
  const endpoint = process.env.DASHBOARD_DATA_ENDPOINT?.replace(/\/$/, "");
  const apiKey = process.env.DASHBOARD_DATA_KEY;

  if (endpoint) {
    const upstream = new URL(endpoint);
    if (clientId) upstream.searchParams.set("client", clientId);
    if (apiKey) upstream.searchParams.set("key", apiKey);
    upstream.searchParams.set("_", String(Date.now()));

    try {
      let response: Response | undefined;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          response = await fetch(upstream, { cache: "no-store" });
          if (response.ok) break;
        } catch (error) {
          if (attempt === 1) throw error;
        }
      }
      if (!response?.ok) return Response.json({ error: "A planilha demorou para responder. Tente atualizar novamente.", status: response?.status }, { status: 502 });
      const payload = await response.json();
      if (payload?.error) return Response.json({ error: payload.error }, { status: 502 });
      return Response.json(payload, { headers: { "Cache-Control": "no-store, max-age=0" } });
    } catch {
      return Response.json({ error: "Não foi possível conectar à planilha agora. Tente novamente em instantes." }, { status: 502 });
    }
  }

  if (!clientId) return Response.json({ clients: clientOptions, sourceMode: "snapshot" }, { headers: { "Cache-Control": "no-store" } });
  const snapshot = clientSnapshots[clientId];
  if (!snapshot) return Response.json({ error: "Cliente não encontrado." }, { status: 404 });
  return Response.json({ ...snapshot, refreshedAt: new Date().toISOString(), sourceMode: "snapshot" }, { headers: { "Cache-Control": "no-store" } });
}
