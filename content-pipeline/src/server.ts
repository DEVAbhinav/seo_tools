import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { connectDatabase } from './config/database.js';
import { setupQueues } from './jobs/queues.js';
import { blogRoutes } from './api/routes/blogs.js';
import { distributionRoutes } from './api/routes/distributions.js';
import { channelRoutes } from './api/routes/channels.js';
import { analyticsRoutes } from './api/routes/analytics.js';
import { systemRoutes } from './api/routes/system.js';

const app = express();
const server = http.createServer(app);

// Socket.io setup
export const io = new SocketIOServer(server, {
  cors: {
    origin: [
      process.env.FRONTEND_URL || 'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:3000'
    ],
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3000'
  ],
  credentials: true
}));
app.use(express.json());

// API Routes
app.use('/api/v1', systemRoutes);
app.use('/api/v1/blogs', blogRoutes);
app.use('/api/v1/distributions', distributionRoutes);
app.use('/api/v1/channels', channelRoutes);
app.use('/api/v1/analytics', analyticsRoutes);

// Health check
app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Emit events helper
export function emitEvent(event: string, data: any) {
  io.emit(event, data);
}

const PORT = process.env.PORT || 4000;

async function startServer() {
  try {
    // Connect to MongoDB
    await connectDatabase();
    console.log('✅ Connected to MongoDB');

    // Setup job queues
    await setupQueues();
    console.log('✅ Job queues initialized');

    server.listen(PORT, () => {
      console.log(`🚀 Content Pipeline API running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
