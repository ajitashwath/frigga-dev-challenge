import express from "express";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { stages, modes, types } from "../shared.js";

const required = z.string().trim().min(1).max(80);
const application = z.strictObject({
  company: required,
  role: required,
  location: required,
  stage: z.enum(stages),
  mode: z.enum(modes),
  type: z.enum(types),
  date: z.iso.date(),
  notes: z.string().trim().max(2000),
  starred: z.boolean(),
});
const changes = application
  .partial()
  .refine((value) => Object.keys(value).length > 0);

export function createApp(collection) {
  const app = express();
  app.use(express.json({ limit: "32kb" }));
  const route = "/api/applications";
  app.get(route, async (req, res) =>
    res.json(
      await collection
        .find(req.scope || {}, { projection: { owner: 0 } })
        .sort({ _id: -1 })
        .toArray(),
    ),
  );
  app.post(route, async (req, res) => {
    const data = application.parse(req.body);
    const { insertedId } = await collection.insertOne({
      ...data,
      ...req.scope,
    });
    res.status(201).json({ ...data, _id: insertedId });
  });
  app.param("id", (req, res, next, id) => {
    if (!ObjectId.isValid(id))
      return res.status(400).json({ error: "Invalid application ID." });
    req.filter = { _id: new ObjectId(id), ...req.scope };
    next();
  });
  app.patch(route + "/:id", async (req, res) => {
    const data = changes.parse(req.body);
    const updated = await collection.findOneAndUpdate(
      req.filter,
      { $set: data },
      { returnDocument: "after", projection: { owner: 0 } },
    );
    if (!updated)
      return res
        .status(404)
        .json({ error: "Application no longer exists. Refresh the board." });
    res.json(updated);
  });
  app.delete(route + "/:id", async (req, res) => {
    const result = await collection.deleteOne(req.filter);
    if (!result.deletedCount)
      return res
        .status(404)
        .json({ error: "Application already removed. Refresh the board." });
    res.sendStatus(204);
  });
  app.use("/api", (req, res) =>
    res.status(404).json({ error: "Unknown endpoint." }),
  );
  app.use(express.static("dist"));
  app.use((err, req, res, next) => {
    if (err instanceof z.ZodError) {
      const issue = err.issues[0];
      return res.status(400).json({
        error:
          "Check " +
          (issue.path[0] || "application fields") +
          ". " +
          issue.message,
      });
    }
    if (err.type === "entity.parse.failed")
      return res.status(400).json({ error: "Invalid JSON." });
    if (err.type === "entity.too.large")
      return res.status(413).json({ error: "Request too large." });
    console.error(err.name);
    res.status(500).json({ error: "Database operation failed. Try again." });
  });
  return app;
}
