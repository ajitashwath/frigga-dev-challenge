import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { MongoClient, ObjectId } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { createApp } from "./app.js";
import { examples } from "./seed.js";

let db, client, collection, api;
const path = "/api/applications";
before(async () => {
  db = await MongoMemoryServer.create({ binary: { version: "7.0.24" } });
  client = await MongoClient.connect(db.getUri());
  collection = client.db("test").collection("jobs");
  api = request(createApp(collection));
});
after(async () => {
  await client?.close();
  await db?.stop();
});
test("create, list, update and remove a stored application", async () => {
  const { body } = await api
    .post(path)
    .send({ ...examples()[0], company: "  Example  " })
    .expect(201);
  assert.equal(body.company, "Example");
  assert.deepEqual((await api.get(path).expect(200)).body, [body]);
  const url = path + "/" + body._id;
  const changes = { stage: "Interview", starred: false, notes: "Round 2" };
  const updated = await api.patch(url).send(changes).expect(200);
  assert.deepEqual(updated.body, { ...body, ...changes });
  assert.equal(
    (await collection.findOne({ _id: new ObjectId(body._id) })).notes,
    "Round 2",
  );
  await api.delete(url).expect(204);
  assert.equal(await collection.countDocuments(), 0);
  await api.delete(url).expect(404);
  await api.patch(url).send(changes).expect(404);
});
test("reject invalid fields and malformed requests before writing", async () => {
  for (const invalid of [
    { role: " " },
    { stage: "Unknown" },
    { date: "2026-02-30" },
    { company: 123 },
    { notes: "a".repeat(2001) },
    { extra: true },
  ]) {
    const res = await api
      .post(path)
      .send({ ...examples()[0], ...invalid })
      .expect(400);
    assert.ok(res.body.error);
  }
  await api
    .patch(path + "/" + new ObjectId())
    .send({})
    .expect(400);
  await api.delete(path + "/bad").expect(400);
  await api.post(path).type("json").send("{").expect(400);
  await api
    .post(path)
    .send({ notes: "a".repeat(40000) })
    .expect(413);
  assert.equal(await collection.countDocuments(), 0);
});
test("a one-field PATCH preserves every omitted field in MongoDB", async () => {
  const { body } = await api.post(path).send(examples()[0]).expect(201);
  const url = path + "/" + body._id;
  const company = "Acme";
  const expected = { ...body, company };
  const response = await api.patch(url).send({ company }).expect(200);
  assert.deepEqual(response.body, expected);
  const _id = new ObjectId(body._id);
  assert.deepEqual(await collection.findOne({ _id }), { ...expected, _id });
  await api.delete(url).expect(204);
});

test("a mixed valid and unknown patch leaves the original record intact", async () => {
  const { body } = await api.post(path).send(examples()[0]).expect(201);
  const url = path + "/" + body._id;
  await api.patch(url).send({ stage: "Offer", unexpected: true }).expect(400);
  assert.deepEqual((await api.get(path)).body, [body]);
  await api.delete(url).expect(204);
});

test("hosted MongoDB separates browser boards", async () => {
  const { default: handler, closeBackend } =
    await import("../api/applications.js");
  const { default: item } = await import("../api/applications/[id].js");
  const express = (await import("express")).default;
  const server = express();
  server.all(path, handler);
  server.all(path + "/:id", item);
  const original = process.env.MONGODB_URI;
  process.env.MONGODB_URI = db.getUri();
  try {
    const hosted = request(server);
    const created = await hosted.post(path).send(examples()[0]).expect(201);
    const cookie = created.headers["set-cookie"][0].split(";")[0];
    const url = path + "/" + created.body._id;
    assert.deepEqual((await hosted.get(path).expect(200)).body, []);
    await hosted.patch(url).send({ stage: "Offer" }).expect(404);
    await hosted.delete(url).expect(404);
    assert.deepEqual((await hosted.get(path).set("Cookie", cookie)).body, [
      created.body,
    ]);
    const updated = await hosted
      .patch(url)
      .set("Cookie", cookie)
      .send({ stage: "Offer" })
      .expect(200);
    assert.equal(updated.body.stage, "Offer");
    assert.equal(updated.body.owner, undefined);
    await hosted.delete(url).set("Cookie", cookie).expect(204);
  } finally {
    await closeBackend();
    if (original === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = original;
  }
});
