export const setupWebSocket = (wss) => {
  const clients = new Set();

  wss.on('connection', (ws) => {
    console.log('🔌 Client connected. Total clients:', wss.clients.size);
    clients.add(ws);
    
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data);
        console.log('📨 Received from client:', message);
      } catch (error) {
        console.error('❌ WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      console.log('🔌 Client disconnected. Total clients:', wss.clients.size);
      clients.delete(ws);
    });

    ws.on('error', (error) => {
      console.error('❌ WebSocket error:', error);
      clients.delete(ws);
    });
  });

  return wss;
};

export const broadcast = (wss, data) => {
  if (!wss || !wss.clients) {
    console.error('❌ WebSocket server not available');
    return;
  }

  const message = JSON.stringify(data);
  let sentCount = 0;
  
  wss.clients.forEach((client) => {
    // WebSocket.OPEN = 1
    if (client.readyState === 1) {
      try {
        client.send(message);
        sentCount++;
      } catch (error) {
        console.error('❌ Failed to send to client:', error);
      }
    }
  });
  
  console.log(`📡 Broadcasted "${data.type}" to ${sentCount}/${wss.clients.size} clients`);
};