import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);

function loadSource(path) {
  const { outputText } = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const loaded = { exports: {} };
  new Function("require", "module", "exports", outputText)(require, loaded, loaded.exports);
  return loaded.exports;
}

const { isAllowedSameOrigin } = loadSource("./lib/origin.ts");

const publicUrl = "https://eternal-memory.onrender.com";
const request = (overrides = {}) => ({
  origin: publicUrl,
  secFetchSite: "same-origin",
  host: "0.0.0.0:10000",
  forwardedHost: null,
  siteUrl: publicUrl,
  ...overrides,
});

test("acepta el origen público aunque el host interno del contenedor no coincida", () => {
  assert.equal(isAllowedSameOrigin(request()), true);
});

test("acepta el origen cuando solo lo confirma NEXT_PUBLIC_SITE_URL", () => {
  assert.equal(isAllowedSameOrigin(request({ host: null, forwardedHost: null })), true);
});

test("acepta el origen cuando solo lo confirma x-forwarded-host", () => {
  assert.equal(isAllowedSameOrigin(request({ host: "0.0.0.0:10000", forwardedHost: publicUrl, siteUrl: undefined })), true);
});

test("acepta el mismo host aunque cambie el esquema o el puerto por defecto", () => {
  const origin = "https://eternal-memory.onrender.com";
  for (const forwardedHost of ["eternal-memory.onrender.com:443", "ETERNAL-MEMORY.ONRENDER.COM", "eternal-memory.onrender.com, proxy.internal"]) {
    assert.equal(isAllowedSameOrigin(request({ origin, forwardedHost, siteUrl: undefined })), true, forwardedHost);
  }
});

test("acepta peticiones sin Origin, como las de herramientas y comprobaciones", () => {
  assert.equal(isAllowedSameOrigin(request({ origin: null })), true);
});

test("rechaza un origen de otro sitio", () => {
  assert.equal(isAllowedSameOrigin(request({ origin: "https://malicioso.example" })), false);
  assert.equal(isAllowedSameOrigin(request({ origin: "https://eternal-memory.onrender.com.evil.example" })), false);
});

test("rechaza peticiones marcadas como cross-site", () => {
  assert.equal(isAllowedSameOrigin(request({ secFetchSite: "cross-site" })), false);
});

test("rechaza un Origin mal formado", () => {
  for (const origin of ["null", "eternal-memory.onrender.com"]) {
    assert.equal(isAllowedSameOrigin(request({ origin })), false, origin);
  }
});

test("rechaza si no hay ningún host permitido que comparar", () => {
  assert.equal(isAllowedSameOrigin(request({ host: null, forwardedHost: null, siteUrl: undefined })), false);
});
