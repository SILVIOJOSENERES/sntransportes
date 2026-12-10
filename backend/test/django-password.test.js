import test from "node:test";
import assert from "node:assert/strict";
import { pbkdf2Sync } from "node:crypto";
import { hashDjangoPassword, verifyDjangoPassword } from "../src/services/django-password.js";

const password = "Senha-de-teste-2026!";
const iterations = 120_000;
const salt = "django-test-salt";
const digest = pbkdf2Sync(password, salt, iterations, 32, "sha256").toString("base64");
const encoded = `pbkdf2_sha256$${iterations}$${salt}$${digest}`;

test("aceita senha correspondente ao hash PBKDF2-SHA256 do Django", async () => {
  assert.equal(await verifyDjangoPassword(password, encoded), true);
});

test("gera hash PBKDF2-SHA256 compatível com Django", async () => {
  const hash = await hashDjangoPassword(password);
  assert.match(hash, /^pbkdf2_sha256\$1000000\$/);
  assert.equal(await verifyDjangoPassword(password, hash), true);
});

test("rejeita senha incorreta", async () => {
  assert.equal(await verifyDjangoPassword("senha-incorreta", encoded), false);
});

test("rejeita algoritmos não suportados e hashes malformados", async () => {
  assert.equal(await verifyDjangoPassword(password, `argon2$${iterations}$${salt}$${digest}`), false);
  assert.equal(await verifyDjangoPassword(password, "!"), false);
});
