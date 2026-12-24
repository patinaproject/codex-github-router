import assert from "node:assert/strict";
import { chmod, mkdir, mkdtemp, readFile, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  cacheDir,
  configDir,
  configPath,
  isRoutingActive,
  needsWebhook,
  readConfig,
  resolveRoutingTarget,
  sanitizeConfig,
  writeConfig,
} from "../src/config.js";

test("resolves macOS config and cache paths", () => {
  const context = { platform: "darwin", homedir: "/Users/alice", env: {} };
  assert.equal(configDir(context), "/Users/alice/Library/Application Support/codex-github-router");
  assert.equal(cacheDir(context), "/Users/alice/Library/Caches/codex-github-router");
});

test("resolves Linux config and cache paths using XDG env", () => {
  const context = {
    platform: "linux",
    homedir: "/home/alice",
    env: { XDG_CONFIG_HOME: "/tmp/config", XDG_CACHE_HOME: "/tmp/cache" },
  };
  assert.equal(configDir(context), "/tmp/config/codex-github-router");
  assert.equal(cacheDir(context), "/tmp/cache/codex-github-router");
});

test("resolves Windows config and cache paths", () => {
  const context = {
    platform: "win32",
    homedir: "C:\\Users\\alice",
    env: { APPDATA: "C:\\Users\\alice\\AppData\\Roaming", LOCALAPPDATA: "C:\\Users\\alice\\AppData\\Local" },
  };
  assert.equal(configDir(context), "C:\\Users\\alice\\AppData\\Roaming/codex-github-router");
  assert.equal(cacheDir(context), "C:\\Users\\alice\\AppData\\Local/codex-github-router");
});

test("sanitizes settings without exposing secret fields", () => {
  assert.deepEqual(
    sanitizeConfig({
      version: 1,
      publicWebhookUrl: "https://user:secret@router.example.com/webhooks/github?token=never#print",
      localWebhookUrl: "http://127.0.0.1:3000/webhooks/github",
      setupRequired: true,
      mode: "tunnel",
      attachedToExistingTunnel: true,
      webhookSecret: "never-print",
      repositories: [{
        fullName: "patinaproject/codex-github-router",
        hookId: 123,
        webhookSecret: "never-print",
        issueAutomationLabel: "ready-for-agent",
        issueAutomationPrompt: "Implement with TDD.",
      }],
      organizations: [{
        login: "patinaproject",
        token: "never-print",
        issueAutomationLabel: "ready-for-codex",
        issueAutomationPrompt: "Open a draft PR.",
      }],
    }),
    {
      version: 1,
      publicWebhookUrl: "https://router.example.com/webhooks/github",
      localWebhookUrl: "http://127.0.0.1:3000/webhooks/github",
      setupRequired: true,
      mode: "tunnel",
      attachedToExistingTunnel: true,
      repositories: [{
        fullName: "patinaproject/codex-github-router",
        hookId: 123,
        issueAutomationLabel: "ready-for-agent",
        issueAutomationPrompt: "Implement with TDD.",
      }],
      organizations: [{
        login: "patinaproject",
        issueAutomationLabel: "ready-for-codex",
        issueAutomationPrompt: "Open a draft PR.",
      }],
      hasStoredSecrets: false,
    },
  );
});

test("writeConfig tightens permissions when rewriting an existing config file", async () => {
  const home = await mkdtemp(path.join(os.tmpdir(), "router-home-"));
  const context = { platform: "linux" as const, homedir: home, env: {} };
  const target = configPath(context);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, "{}\n", { mode: 0o644 });
  await chmod(target, 0o644);

  await writeConfig({ version: 1 }, context);

  const mode = (await stat(target)).mode & 0o777;
  assert.equal(mode, 0o600);
});

async function storedConfig(contents: string) {
  const homedir = await mkdtemp(path.join(os.tmpdir(), "router-home-"));
  const context = { platform: "linux" as const, homedir, env: {} };
  await mkdir(path.dirname(configPath(context)), { recursive: true });
  await writeFile(configPath(context), contents);
  return context;
}

test("readConfig parses typed targets and drops malformed entries", async () => {
  const context = await storedConfig(JSON.stringify({
    version: 1,
    repositories: [
      null,
      "owner/string",
      42,
      ["owner/array"],
      {},
      { fullName: 7, enabled: true },
      { login: "wrong-identity" },
      { fullName: "owner/kept", enabled: true, hookId: "12", webhookSecret: "stored", issueAutomationEnabled: false, issueAutomationLabel: "label", issueAutomationPrompt: "prompt" },
      { fullName: "owner/mistyped", enabled: "true", hookId: null, webhookSecret: 1, issueAutomationEnabled: "yes", issueAutomationLabel: 2, issueAutomationPrompt: {} },
    ],
    organizations: [{ fullName: "wrong/identity" }, { login: "owner", hookId: 34 }],
  }));

  assert.deepEqual(await readConfig(context), {
    version: 1,
    repositories: [
      { fullName: "owner/kept", enabled: true, hookId: "12", webhookSecret: "stored", issueAutomationEnabled: false, issueAutomationLabel: "label", issueAutomationPrompt: "prompt" },
      { fullName: "owner/mistyped" },
    ],
    organizations: [{ login: "owner", hookId: 34 }],
  });
});

test("readConfig accepts settings with missing or null target lists", async () => {
  assert.deepEqual(await readConfig(await storedConfig('{"version":1}')), { version: 1 });
  assert.deepEqual(
    await readConfig(await storedConfig('{"repositories":null,"organizations":null}')),
    { repositories: [], organizations: [] },
  );
  assert.equal(await readConfig(await storedConfig("null")), null);
});

test("readConfig rejects a target list that is not an array and names the settings file", async () => {
  for (const field of ["repositories", "organizations"]) {
    for (const value of [{ fullName: "owner/repo", login: "owner" }, "owner", 7, false]) {
      const context = await storedConfig(JSON.stringify({ [field]: value }));
      await assert.rejects(readConfig(context), {
        message: `Invalid settings file ${configPath(context)}: "${field}" must be an array.`,
      });
    }
  }
});

test("unmodelled fields survive reading and writing settings", async () => {
  const contents = `${JSON.stringify({
    futureSetting: { nested: true },
    repositories: [{ note: "keep", fullName: "owner/repo", hookId: 1, future: [1, 2] }],
    organizations: [{ login: "owner", enabled: false, future: null }],
    version: 1,
  }, null, 2)}\n`;
  const context = await storedConfig(contents);

  const config = await readConfig(context);
  assert.ok(config);
  await writeConfig(config, context);

  assert.deepEqual(JSON.parse(await readFile(configPath(context), "utf8")), JSON.parse(contents));
});

test("routing is active only when enabled is true, and a webhook is kept unless both settings are off", () => {
  const cases = [
    { target: { enabled: true, issueAutomationEnabled: true }, routing: true, webhook: true },
    { target: { enabled: true, issueAutomationEnabled: false }, routing: true, webhook: true },
    { target: { enabled: true }, routing: true, webhook: true },
    { target: { enabled: false, issueAutomationEnabled: true }, routing: false, webhook: true },
    { target: { enabled: false, issueAutomationEnabled: false }, routing: false, webhook: false },
    { target: { enabled: false }, routing: false, webhook: false },
    { target: { issueAutomationEnabled: true }, routing: false, webhook: true },
    { target: { issueAutomationEnabled: false }, routing: false, webhook: true },
    { target: {}, routing: false, webhook: true },
  ];
  for (const { target, routing, webhook } of cases) {
    assert.equal(isRoutingActive(target), routing, JSON.stringify(target));
    assert.equal(needsWebhook(target), webhook, JSON.stringify(target));
  }
});

test("routes organization webhook deliveries through organization settings", () => {
  assert.deepEqual(
    resolveRoutingTarget({
      repositories: [{
        fullName: "patinaproject/codex-github-router",
        enabled: false,
        issueAutomationEnabled: false,
      }],
      organizations: [{
        login: "patinaproject",
        enabled: true,
      }],
    }, "patinaproject/codex-github-router"),
    { kind: "organization", name: "patinaproject" },
  );
});

test("repository webhook routing overrides organization settings when active", () => {
  assert.deepEqual(
    resolveRoutingTarget({
      repositories: [{
        fullName: "patinaproject/codex-github-router",
        enabled: true,
        issueAutomationEnabled: true,
      }],
      organizations: [{
        login: "patinaproject",
        enabled: true,
      }],
    }, "patinaproject/codex-github-router"),
    { kind: "repository", name: "patinaproject/codex-github-router" },
  );
});

test("issue automation alone does not route generic Codex inbox delivery", () => {
  assert.equal(
    resolveRoutingTarget({
      organizations: [{
        login: "patinaproject",
        enabled: false,
        issueAutomationEnabled: true,
      }],
    }, "patinaproject/codex-github-router"),
    null,
  );
});
