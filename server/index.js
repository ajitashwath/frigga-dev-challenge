import { mkdir } from "node:fs/promises";
import { MongoClient } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { createApp } from "./app.js";
import { examples } from "./seed.js";

let local;
if (!process.env.MONGODB_URI) {
  const temporary = process.env.TEMP_DB === "1";
  if (!temporary) await mkdir(".data", { recursive: true });
  local = await MongoMemoryServer.create({
    binary: { version: "7.0.24" },
    instance: temporary ? {} : { dbPath: ".data", storageEngine: "wiredTiger" },
  });
}
const client = new MongoClient(process.env.MONGODB_URI || local.getUri(), {
  serverSelectionTimeoutMS: 5000,
});
await client.connect();
const db = client.db("shortlist");
const collection = db.collection("applications");
if (local && !(await db.listCollections({ name: "applications" }).hasNext())) {
  await collection.insertMany(examples());
}
const port = Number(process.env.PORT || 4000);
const server = createApp(collection).listen(port, "127.0.0.1", () =>
  console.log("Shortlist listening on http://127.0.0.1:" + port),
);
async function close() {
  server.close();
  await client.close();
  await local?.stop();
}
process.once("SIGINT", close);
process.once("SIGTERM", close);
