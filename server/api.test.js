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
