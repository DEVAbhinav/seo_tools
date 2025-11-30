import express from "express";
import helmet from "helmet";
import cors from "cors";
import http from "http";
import { Server as SocketIOServer } from "socket.io";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { setupQueues } from "./jobs/queues.js";

// SEO Tools Routes
import keywordResearchRouter from "./routes/keyword-research.js";
import domainsRouter from "./routes/domains.js";
import rankingsRouter from "./routes/rankings.js";
import { initializeCronJobs } from "./cron/jobs.js";

// Content Pipeline Routes
import { blogRoutes } from "./routes/blogs.js";
import { distributionRoutes } from "./routes/distributions.js";
import { channelRoutes } from "./routes/channels.js";
import { analyticsRoutes } from "./routes/analytics.js";
import { systemRoutes } from "./routes/system.js";

dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT ?? 4000;

// Socket.io setup for Content Pipeline real-time updates
export const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.ALLOWED_ORIGINS?.split(",") ?? ["http://localhost:3001"],
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(",") ?? ["http://localhost:3001"],
  credentials: true
}));
app.use(express.json());

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// SEO Tools API routes
app.use("/api/keyword-research", keywordResearchRouter);
app.use("/api/domains", domainsRouter);
app.use("/api/rankings", rankingsRouter);

// Content Pipeline API routes (with /api/v1 prefix)
app.use("/api/v1", systemRoutes);
app.use("/api/v1/blogs", blogRoutes);
app.use("/api/v1/distributions", distributionRoutes);
app.use("/api/v1/channels", channelRoutes);
app.use("/api/v1/analytics", analyticsRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ message: "Internal server error" });
});

// Socket.io connection handling
io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

// Emit events helper for Content Pipeline
export function emitEvent(event: string, data: any) {
  io.emit(event, data);
}

// Initialize database and start server
async function startServer(): Promise<void> {
  try {
    // Connect to single MongoDB database using Mongoose
    const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/seo-tools";

    await mongoose.connect(MONGODB_URI);
    console.log(`✅ MongoDB connected successfully: ${MONGODB_URI}`);

    // Setup Content Pipeline job queues
    try {
      await setupQueues();
      console.log("✅ Content Pipeline job queues initialized");
    } catch (queueError) {
      console.warn("⚠️ Could not initialize job queues (Redis might not be running):", queueError);
    }

    // Initialize SEO Tools cron jobs
    initializeCronJobs();
    console.log("✅ SEO Tools cron jobs initialized");

    // Start Express server with Socket.io
    server.listen(PORT, () => {
      console.log(`\n🚀 Consolidated API running on http://localhost:${PORT}`);
      console.log(`   - SEO Tools APIs: /api/*`);
      console.log(`   - Content Pipeline APIs: /api/v1/*`);
      console.log(`   - Socket.io: enabled for real-time updates`);
      console.log(`   Environment: ${process.env.NODE_ENV ?? "development"}\n`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("\nShutting down gracefully...");
  await mongoose.disconnect();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("\nShutting down gracefully...");
  await mongoose.disconnect();
  process.exit(0);
});

startServer();
