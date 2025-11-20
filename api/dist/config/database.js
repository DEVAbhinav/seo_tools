import { MongoClient } from "mongodb";
let client = null;
let db = null;
export async function connectToDatabase() {
    if (db) {
        return db;
    }
    const mongoUri = process.env.MONGODB_URI ?? "mongodb://localhost:27017";
    const dbName = process.env.MONGODB_DB_NAME ?? "seo_dashboard";
    if (!client) {
        client = new MongoClient(mongoUri, {
            maxPoolSize: 10,
            minPoolSize: 2,
            serverSelectionTimeoutMS: 5000
        });
        await client.connect();
        console.log("Connected to MongoDB");
    }
    db = client.db(dbName);
    return db;
}
export async function closeDatabaseConnection() {
    if (client) {
        await client.close();
        client = null;
        db = null;
        console.log("MongoDB connection closed");
    }
}
export function getDatabase() {
    if (!db) {
        throw new Error("Database not initialized. Call connectToDatabase() first.");
    }
    return db;
}
//# sourceMappingURL=database.js.map