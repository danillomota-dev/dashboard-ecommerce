#!/bin/zsh

cd "$(dirname "$0")" || exit 1

CODEX_NODE="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin"

if [[ -x "$CODEX_NODE/node" ]]; then
  export PATH="$CODEX_NODE:$PATH"
elif command -v node >/dev/null 2>&1 && [[ "$(node -p 'Number(process.versions.node.split(".")[0])')" -ge 22 ]]; then
  true
else
  echo "Este dashboard precisa do Node.js 22 ou superior."
  echo "Abra esta pasta no Codex e peça: iniciar o dashboard local."
  echo
  read "?Pressione Enter para fechar..."
  exit 1
fi

if [[ ! -d node_modules ]]; then
  echo "Preparando o dashboard pela primeira vez. Isso pode levar alguns minutos..."
  npm install || {
    echo
    echo "Não foi possível instalar os componentes do dashboard."
    read "?Pressione Enter para fechar..."
    exit 1
  }
fi

LOG_FILE="${TMPDIR:-/tmp}/deoffice-dashboard-local.log"
: > "$LOG_FILE"

LOCAL_URL="http://localhost:3000/"

if curl -fsS --max-time 2 "$LOCAL_URL" >/dev/null 2>&1; then
  echo "O Dashboard E-commerce já está disponível em $LOCAL_URL"
  open "$LOCAL_URL"
  exit 0
fi

echo "Iniciando o Dashboard E-commerce Dê.Office..."

NEEDS_BUILD=0
if [[ ! -f dist/server/index.js ]]; then
  NEEDS_BUILD=1
fi

if [[ "$NEEDS_BUILD" -eq 1 ]]; then
  echo "Preparando a versão mais recente do dashboard..."
  npm run build || {
    echo
    echo "Não foi possível preparar a versão mais recente."
    read "?Pressione Enter para fechar..."
    exit 1
  }
fi

node node_modules/vinext/dist/cli.js start --port 3000 2>&1 | tee "$LOG_FILE" &
SERVER_PID=$!

for attempt in {1..120}; do
  if curl -fsS --max-time 1 "$LOCAL_URL" >/dev/null 2>&1; then
    echo "Dashboard disponível em $LOCAL_URL"
    open "$LOCAL_URL"
    break
  fi
  if ! kill -0 "$SERVER_PID" >/dev/null 2>&1; then
    echo
    echo "O dashboard não conseguiu iniciar. Veja a mensagem acima."
    read "?Pressione Enter para fechar..."
    exit 1
  fi
  sleep 0.5
done

if ! curl -fsS --max-time 2 "$LOCAL_URL" >/dev/null 2>&1; then
  echo
  echo "O dashboard demorou mais de 60 segundos para responder."
  echo "Pressione Control + C e tente abrir novamente."
fi

echo
echo "Mantenha esta janela aberta enquanto estiver usando o dashboard."
echo "Para desligar, pressione Control + C ou feche esta janela."
wait "$SERVER_PID"
