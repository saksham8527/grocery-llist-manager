const clientsByList = new Map();

export function addClient(listId, res) {
  const key = listId.toString();
  const clients = clientsByList.get(key) || new Set();
  clients.add(res);
  clientsByList.set(key, clients);

  res.write('event: connected\n');
  res.write(`data: ${JSON.stringify({ listId: key })}\n\n`);

  return () => {
    clients.delete(res);
    if (clients.size === 0) {
      clientsByList.delete(key);
    }
  };
}

export function broadcastListChange(listId, payload = {}) {
  const key = listId.toString();
  const clients = clientsByList.get(key);

  if (!clients) {
    return;
  }

  const message = JSON.stringify({
    type: 'LIST_UPDATED',
    listId: key,
    at: new Date().toISOString(),
    ...payload
  });

  for (const client of clients) {
    client.write('event: list-updated\n');
    client.write(`data: ${message}\n\n`);
  }
}
