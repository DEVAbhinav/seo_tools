import express from "express";
import helmet from "helmet";
import cors from "cors";
import dotenv from "dotenv";
import { connectToDatabase, closeDatabaseConnection } from "./config/database.js";
import { DatabaseRepository } from "./models/repository.js";
import keywordResearchRouter from "./routes/keyword-research.js";
import domainsRouter from "./routes/domains.js";
import rankingsRouter from "./routes/rankings.js";
import { initializeCronJobs } from "./cron/jobs.js";
dotenv.config();
const app = express();
const PORT = process.env.PORT ?? 3001;
// Middleware
app.use(helmet());
app.use(cors({
    origin: process.env.ALLOWED_ORIGINS?.split(",") ?? ["http://localhost:3000"],
    credentials: true
}));
app.use(express.json());
// Health check
app.get("/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});
// API routes
app.use("/api/keyword-research", keywordResearchRouter);
app.use("/api/domains", domainsRouter);
app.use("/api/rankings", rankingsRouter);
// 404 handler
app.use((req, res) => {
    res.status(404).json({ message: "Route not found" });
});
// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ message: "Internal server error" });
});
// Initialize database and start server
async function startServer() {
    try {
        // Connect to MongoDB
        const db = await connectToDatabase();
        console.log("Database connected successfully");
        // Create indexes
        const repo = new DatabaseRepository(db);
        await repo.createIndexes();
        // Initialize cron jobs
        initializeCronJobs();
        // Start Express server
        app.listen(PORT, () => {
            console.log(`SEO Tools API running on port ${PORT}`);
            console.log(`Environment: ${process.env.NODE_ENV ?? "development"}`);
        });
    }
    catch (error) {
        console.error("Failed to start server:", error);
        process.exit(1);
    }
}
// Graceful shutdown
process.on("SIGINT", async () => {
    console.log("\nShutting down gracefully...");
    await closeDatabaseConnection();
    process.exit(0);
});
process.on("SIGTERM", async () => {
    console.log("\nShutting down gracefully...");
    await closeDatabaseConnection();
    process.exit(0);
});
startServer();
//# sourceMappingURL=server.js.map