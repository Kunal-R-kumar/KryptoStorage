import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createApp } from "../src/app.js";
import { connectDb, disconnectDb } from "../src/config/db.js";
import { decryptPrivateKey } from "../src/utils/crypto.js";
import { User } from "../src/models/User.js";

let mongo;
let app;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDb(mongo.getUri());
  app = createApp();
});

afterAll(async () => {
  await disconnectDb();
  await mongo?.stop();
});

test("registers a user and returns recovery phrase once", async () => {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ fullName: "Test User", email: "test@example.com", password: "StrongPass#123" });
  expect(res.status).toBe(201);
  expect(res.body.recoveryPhrase.split(" ")).toHaveLength(12);
  expect(res.body.user.email).toBe("test@example.com");
  expect(res.body.accessToken).toEqual(expect.any(String));
  expect(res.body.refreshToken).toEqual(expect.any(String));
});

test("logout all invalidates existing access and refresh tokens", async () => {
  const login = await request(app).post("/api/auth/login").send({ email: "test@example.com", password: "StrongPass#123" });

  expect(login.status).toBe(200);
  const { accessToken, refreshToken } = login.body;

  const logoutAll = await request(app).post("/api/auth/logout-all").set("Authorization", `Bearer ${accessToken}`);

  expect(logoutAll.status).toBe(204);

  const me = await request(app).get("/api/users/me").set("Authorization", `Bearer ${accessToken}`);

  expect(me.status).toBe(401);

  const refresh = await request(app).post("/api/auth/refresh").send({ refreshToken });

  expect(refresh.status).toBe(401);
});

test("changing password re-encrypts the existing private key", async () => {
  const oldPassword = "StrongPass#123";
  const newPassword = "NewStrongPass#456";
  const login = await request(app).post("/api/auth/login").send({ email: "test@example.com", password: oldPassword });

  const before = await User.findOne({ email: "test@example.com" }).select("+encryptedPrivateKey");
  const privateKeyBefore = decryptPrivateKey(before.encryptedPrivateKey, oldPassword);

  const change = await request(app)
    .post("/api/auth/change-password")
    .set("Authorization", `Bearer ${login.body.accessToken}`)
    .send({ currentPassword: oldPassword, newPassword });

  expect(change.status).toBe(200);

  const after = await User.findOne({ email: "test@example.com" }).select("+encryptedPrivateKey");
  expect(() => decryptPrivateKey(after.encryptedPrivateKey, oldPassword)).toThrow();
  expect(decryptPrivateKey(after.encryptedPrivateKey, newPassword)).toBe(privateKeyBefore);
});
