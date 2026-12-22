import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

interface SyncClient {
  id: string;
  res: Response;
  room: string;
}

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '2mb' }));

// In-memory state and SSE connections
const clients: Map<string, SyncClient> = new Map();
const roomState: Map<string, { latestMessage?: any; lastUpdated: number }> = new Map();

// API Health
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', activeSyncClients: clients.size, timestamp: Date.now() });
});

// SSE endpoint for live sync (OBS Browser Source / remote clients)
app.get('/api/sync/events', (req: Request, res: Response) => {
  const room = (req.query.room as string) || 'default';
  const clientId = 'client_' + Math.random().toString(36).substring(2, 9);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();

  const client: SyncClient = { id: clientId, res, room };
  clients.set(clientId, client);

  // Send initial connection ACK and latest room state if available
  res.write(`data: ${JSON.stringify({ type: 'SYNC_CONNECTED', clientId, room })}\n\n`);

  const currentRoomState = roomState.get(room);
  if (currentRoomState?.latestMessage) {
    res.write(`data: ${JSON.stringify(currentRoomState.latestMessage)}\n\n`);
  }

  // Heartbeat ping every 15s to keep connection open through reverse proxies
  const heartbeat = setInterval(() => {
    try {
      res.write(`: heartbeat\n\n`);
    } catch {
      clearInterval(heartbeat);
      clients.delete(clientId);
    }
  }, 15000);

  req.on('close', () => {
    clearInterval(heartbeat);
    clients.delete(clientId);
  });
});

// Publish endpoint for Master Controller Tab
app.post('/api/sync/publish', (req: Request, res: Response) => {
  const message = req.body;
  const room = (req.query.room as string) || message?.room || 'default';

  if (!message || !message.type) {
    res.status(400).json({ error: 'Invalid message payload' });
    return;
  }

  // Save latest state snapshot for new joiners
  if (message.type !== 'AUDIO_METRICS_SYNC' || !roomState.has(room)) {
    roomState.set(room, {
      latestMessage: message,
      lastUpdated: Date.now(),
    });
  }

  const payloadString = `data: ${JSON.stringify(message)}\n\n`;

  // Broadcast to all clients in the same room (except sender if specified)
  clients.forEach((client) => {
    if (client.room === room && client.id !== message.senderId) {
      try {
        client.res.write(payloadString);
      } catch (err) {
        clients.delete(client.id);
      }
    }
  });

  res.json({ ok: true, recipients: clients.size });
});

// Get snapshot state
app.get('/api/sync/state', (req: Request, res: Response) => {
  const room = (req.query.room as string) || 'default';
  const state = roomState.get(room);
  res.json(state?.latestMessage || { type: 'NONE' });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SpectraPulse server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
