import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { credentials } from "../lib/credentials";

test("portfolio preserves existing credentials and adds the BCG X simulation", () => {
  assert.deepEqual(credentials.map(item => item.id), ["hardwired", "prime-aiml", "emertxe", "bcg-x-forage"]);
  assert.deepEqual(credentials.filter(item => item.featured).map(item => item.id), ["hardwired"]);
  assert.equal(credentials.find(item => item.id === "bcg-x-forage")?.category, "Virtual Job Simulation");
  for (const { certificate } of credentials) {
    assert.ok(existsSync(new URL(`../public${certificate.src}`, import.meta.url)));
    if (certificate.pdf) assert.ok(existsSync(new URL(`../public${certificate.pdf}`, import.meta.url)));
  }
  for (const file of ["kdsh.pdf", "kdsh.preview.webp", "techstorm.webp"]) {
    assert.equal(existsSync(new URL(`../public/certificates/${file}`, import.meta.url)), false);
  }
});
