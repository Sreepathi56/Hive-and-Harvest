import dotenv from "dotenv";
import { createApp } from "./app.js";
import { initializeDatabase } from "./db.js";

dotenv.config({ path: ".env.local" });

const port = Number(process.env.API_PORT ?? 3001);
const connection = await initializeDatabase();
const server = createApp(connection.db).listen(port, "127.0.0.1", () => {
  console.log(`Grower API listening at http://127.0.0.1:${port}`);
});

function shutdown() {
  server.close(() => {
    connection.close().finally(() => process.exit(0));
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
