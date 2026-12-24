import { MongoClient } from "mongodb";
import { randomUUID } from "node:crypto";
import { createApp } from "../server/app.js";

let backend;
async function connect() {
  const client = new MongoClient(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
    maxPoolSize: 5,
  });
  await client.connect();
  return {
    client,
    app: createApp(client.db("shortlist").collection("hostedApplications")),
  };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (!process.env.MONGODB_URI) {
    if (req.method === "GET") return res.status(200).json({ demo: true });
    return res
      .status(503)
      .json({ error: "Hosted database is not configured." });
  }
  const cookie = req.headers.cookie?.match(
    /(?:^|;\s*)__Host-shortlist=([a-f0-9-]{36})(?:;|$)/,
  );
  req.scope = { owner: cookie?.[1] || randomUUID() };
  if (!cookie) {
    res.setHeader(
      "Set-Cookie",
      "__Host-shortlist=" +
        req.scope.owner +
        "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=31536000",
    );
  }
  try {
    backend ??= connect();
    const { app } = await backend;
    return app(req, res);
  } catch {
    backend = undefined;
    return res
      .status(503)
      .json({ error: "Cannot connect to MongoDB. Try again." });
  }
}

export async function closeBackend() {
  if (backend) {
    const { client } = await backend;
    backend = undefined;
    await client.close();
  }
}
