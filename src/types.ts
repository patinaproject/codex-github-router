import type { Readable, Writable } from "node:stream";

export interface RuntimeContext {
  cwd: string;
  env: NodeJS.ProcessEnv;
  stdin: Readable & { isTTY?: boolean; isRaw?: boolean; setRawMode?: (mode: boolean) => unknown };
  stdout: Writable & { isTTY?: boolean };
  stderr: Writable & { isTTY?: boolean };
}

export interface PathContext {
  env?: NodeJS.ProcessEnv;
  platform?: NodeJS.Platform;
  homedir?: string;
}

export interface RoutingTargetSettings {
  enabled?: boolean;
  hookId?: number | string;
  webhookSecret?: string;
  issueAutomationEnabled?: boolean;
  issueAutomationLabel?: string;
  issueAutomationPrompt?: string;
  /** Stored fields the router does not model. They are kept so a write-back preserves them. */
  [unmodelledField: string]: unknown;
}

export interface RepositoryRoutingTarget extends RoutingTargetSettings {
  fullName: string;
}

export interface OrganizationRoutingTarget extends RoutingTargetSettings {
  login: string;
}

export interface RouterConfig {
  version?: number | undefined;
  publicWebhookUrl?: string | undefined;
  localWebhookUrl?: string | undefined;
  setupRequired?: boolean | undefined;
  mode?: string | undefined;
  attachedToExistingTunnel?: boolean | undefined;
  repositories?: RepositoryRoutingTarget[];
  organizations?: OrganizationRoutingTarget[];
  hasStoredSecrets?: boolean;
  webhookSecret?: string;
}

export interface JsonObject {
  [key: string]: unknown;
}
