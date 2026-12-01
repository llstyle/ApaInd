// Server-Sent Events: однонаправленный поток обновлений сервер → браузеры.

const HEARTBEAT_MS = 25_000;
const RECONNECT_MS = 3_000;

const clients = new Set();

function write(res, event, data) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export function broadcast(event, data) {
  for (const res of clients) {
    write(res, event, data);
  }
}

// initialEvents отправляются новому клиенту сразу после подключения.
export function addSseClient(req, res, initialEvents = []) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no", // иначе nginx буферизует поток
  });
  res.write(`retry: ${RECONNECT_MS}\n\n`);

  for (const { event, data } of initialEvents) {
    write(res, event, data);
  }

  // Пинг, чтобы прокси не закрывали простаивающее соединение.
  const heartbeat = setInterval(() => res.write(": ping\n\n"), HEARTBEAT_MS);

  clients.add(res);

  req.on("close", () => {
    clearInterval(heartbeat);
    clients.delete(res);
  });
}

// При остановке сервера: открытые SSE-соединения иначе не дают ему завершиться.
export function closeAllClients() {
  for (const res of clients) res.end();
  clients.clear();
}
