import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import type {
  JsonObject,
  OrganizationRoutingTarget,
  PathContext,
  RepositoryRoutingTarget,
  RouterConfig,
  RoutingTargetSettings,
} from "./types.js";

const APP_NAME = "codex-github-router";

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error;
}

export function configDir({ env = process.env, platform = process.platform, homedir }: PathContext = {}): string {
  const home = homedir ?? env.HOME ?? os.homedir();
  if (platform === "darwin") {
    return path.join(home, "Library", "Application Support", APP_NAME);
  }
  if (platform === "win32") {
    return path.join(env.APPDATA || path.join(home, "AppData", "Roaming"), APP_NAME);
  }
  return path.join(env.XDG_CONFIG_HOME || path.join(home, ".config"), APP_NAME);
}

export function cacheDir({ env = process.env, platform = process.platform, homedir }: PathContext = {}): string {
  const home = homedir ?? env.HOME ?? os.homedir();
  if (platform === "darwin") {
    return path.join(home, "Library", "Caches", APP_NAME);
  }
  if (platform === "win32") {
    return path.join(env.LOCALAPPDATA || path.join(home, "AppData", "Local"), APP_NAME);
  }
  return path.join(env.XDG_CACHE_HOME || path.join(home, ".cache"), APP_NAME);
}

export function configPath(context: PathContext = {}): string {
  return path.join(configDir(context), "config.json");
}

/** The settings file is valid JSON, but its contents cannot be used. */
export class InvalidSettingsError extends Error {}

export async function readConfig(context: PathContext = {}): Promise<RouterConfig | null> {
  const settingsPath = configPath(context);
  try {
    const raw = await fs.readFile(settingsPath, "utf8");
    return parseConfig(JSON.parse(raw), settingsPath);
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

function parseConfig(stored: unknown, settingsPath: string): RouterConfig | null {
  if (!stored) {
    return null;
  }
  const config: JsonObject = { ...stored };
  if ("repositories" in config) config.repositories = parseTargets(targetList(config, "repositories", settingsPath), parseRepositoryTarget);
  if ("organizations" in config) config.organizations = parseTargets(targetList(config, "organizations", settingsPath), parseOrganizationTarget);
  return config;
}

/** Rejects a list of the wrong type: reading it as empty would let the next write erase the stored value. */
function targetList(config: JsonObject, field: "repositories" | "organizations", settingsPath: string): unknown[] {
  const stored = config[field] ?? [];
  if (!Array.isArray(stored)) {
    throw new InvalidSettingsError(`Invalid settings file ${settingsPath}: "${field}" must be an array.`);
  }
  return stored;
}

function parseTargets<Target>(stored: unknown[], parseTarget: (entry: JsonObject) => Target | null): Target[] {
  return stored.flatMap((entry) => {
    const target = isJsonObject(entry) ? parseTarget(entry) : null;
    return target ? [target] : [];
  });
}

function parseRepositoryTarget(entry: JsonObject): RepositoryRoutingTarget | null {
  const { fullName } = entry;
  return typeof fullName === "string" ? { ...parseTargetSettings(entry), fullName } : null;
}

function parseOrganizationTarget(entry: JsonObject): OrganizationRoutingTarget | null {
  const { login } = entry;
  return typeof login === "string" ? { ...parseTargetSettings(entry), login } : null;
}

/** Copies a stored entry, removing only the modelled fields whose stored value has the wrong type. */
function parseTargetSettings(entry: JsonObject): RoutingTargetSettings {
  const settings = { ...entry };
  if (typeof settings.enabled !== "boolean") delete settings.enabled;
  if (typeof settings.hookId !== "number" && typeof settings.hookId !== "string") delete settings.hookId;
  if (typeof settings.webhookSecret !== "string") delete settings.webhookSecret;
  if (typeof settings.issueAutomationEnabled !== "boolean") delete settings.issueAutomationEnabled;
  if (typeof settings.issueAutomationLabel !== "string") delete settings.issueAutomationLabel;
  if (typeof settings.issueAutomationPrompt !== "string") delete settings.issueAutomationPrompt;
  return settings;
}

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Deliveries for the target are routed to Codex. A target with no `enabled` setting is not routed. */
export function isRoutingActive(target: RoutingTargetSettings): boolean {
  return target.enabled === true;
}

/** The target keeps a GitHub webhook. A target with no `enabled` setting keeps one. */
export function needsWebhook(target: RoutingTargetSettings): boolean {
  return target.enabled !== false || target.issueAutomationEnabled === true;
}

export function resolveRoutingTarget(config: RouterConfig | null, fullName: string): { kind: "repository" | "organization"; name: string } | null {
  if (!config || fullName === "unknown repository") {
    return null;
  }
  const repository = config.repositories?.find((target) => target.fullName === fullName && isRoutingActive(target));
  if (repository) {
    return { kind: "repository", name: repository.fullName };
  }

  const [owner] = fullName.split("/");
  if (!owner) {
    return null;
  }
  const organization = config.organizations?.find((target) => target.login === owner && isRoutingActive(target));
  return organization ? { kind: "organization", name: organization.login } : null;
}

export async function writeConfig(config: RouterConfig, context: PathContext = {}): Promise<void> {
  const target = configPath(context);
  await fs.mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
  await fs.writeFile(target, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
  await fs.chmod(target, 0o600);
}

export async function clearLocalState(context: PathContext = {}): Promise<void> {
  await Promise.allSettled([
    fs.rm(configDir(context), { recursive: true, force: true }),
    fs.rm(cacheDir(context), { recursive: true, force: true }),
  ]);
}

export function sanitizeConfig(config: RouterConfig | null): RouterConfig | null {
  if (!config) {
    return null;
  }
  return {
    version: config.version,
    publicWebhookUrl: sanitizeUrl(config.publicWebhookUrl),
    localWebhookUrl: sanitizeUrl(config.localWebhookUrl),
    setupRequired: Boolean(config.setupRequired),
    mode: config.mode,
    attachedToExistingTunnel: Boolean(config.attachedToExistingTunnel),
    repositories: (config.repositories ?? []).map((target) => ({ fullName: target.fullName, ...sanitizeTargetSettings(target) })),
    organizations: (config.organizations ?? []).map((target) => ({ login: target.login, ...sanitizeTargetSettings(target) })),
    hasStoredSecrets: Boolean(config.hasStoredSecrets),
  };
}

function sanitizeUrl(value: string | undefined): string | undefined {
  if (!value) {
    return undefined;
  }
  try {
    const url = new URL(value);
    url.username = "";
    url.password = "";
    url.search = "";
    url.hash = "";
    return url.toString();
  } catch {
    return "[invalid-url]";
  }
}

function sanitizeTargetSettings(target: RoutingTargetSettings): RoutingTargetSettings {
  const { hookId, enabled, issueAutomationEnabled, issueAutomationLabel, issueAutomationPrompt } = target;
  return {
    ...(hookId !== undefined && { hookId }),
    ...(enabled !== undefined && { enabled }),
    ...(issueAutomationEnabled !== undefined && { issueAutomationEnabled }),
    ...(issueAutomationLabel !== undefined && { issueAutomationLabel }),
    ...(issueAutomationPrompt !== undefined && { issueAutomationPrompt }),
  };
}
