# Conexão ao vivo do dashboard

O painel procura clientes dentro da pasta **02 - BI E-COMMERCE**. Cada cliente deve ter uma pasta direta e, dentro dela, uma planilha cujo nome siga:

`[NOME DO CLIENTE] Base Meta Ads 30 dias`

## Ativação única

1. Crie ou abra um projeto no Google Apps Script e cole `DashboardApi.gs`.
2. Em **Configurações do projeto → Propriedades do script**, crie `DASHBOARD_KEY` com uma chave longa.
3. Em **Implantar → Nova implantação → App da Web**, execute como sua conta e permita acesso a qualquer pessoa com o link.
4. Copie a URL `/exec` para `DASHBOARD_DATA_ENDPOINT` no arquivo `.env.local` do dashboard.
5. Copie a mesma chave para `DASHBOARD_DATA_KEY` no `.env.local`.
6. Reinicie o dashboard local.

O navegador nunca recebe a chave. A leitura passa pela rota local do dashboard. Sempre que uma nova pasta de cliente com uma planilha compatível for adicionada em **02 - BI E-COMMERCE**, o seletor do painel passa a reconhecê-la automaticamente. Os dados são relidos a cada cinco minutos ou pelo botão **Atualizar**.

As abas obrigatórias são `base_30d`, `metas`, `FILA_DECISAO`, `PRINCIPAIS_POSICIONAMENTOS` e `MES_ATUAL`.
