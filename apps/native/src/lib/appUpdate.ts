import Constants from "expo-constants";
import { Platform } from "react-native";

const RELEASE_OWNER = "yoh-space";
const RELEASE_REPOSITORY = "trinity-health-solution";
const UPDATE_MANIFEST_FILE = "trinity-health-update.json";
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 8_000;

export const APP_UPDATE_CONFIG = {
  latestReleaseApiUrl: `https://api.github.com/repos/${RELEASE_OWNER}/${RELEASE_REPOSITORY}/releases/latest`,
  manifestUrl: `https://github.com/${RELEASE_OWNER}/${RELEASE_REPOSITORY}/releases/latest/download/${UPDATE_MANIFEST_FILE}`,
  releasePageUrl: `https://github.com/${RELEASE_OWNER}/${RELEASE_REPOSITORY}/releases/latest`,
  apkUrl: `https://github.com/${RELEASE_OWNER}/${RELEASE_REPOSITORY}/releases/latest/download/trinity-health-release.apk`,
};

export interface AppUpdateManifest {
  version: string;
  versionCode?: number;
  releaseUrl: string;
  apkUrl: string;
  releaseNotes?: string;
  publishedAt?: string;
  mandatory?: boolean;
}

interface GitHubRelease {
  tag_name?: unknown;
  html_url?: unknown;
  body?: unknown;
  published_at?: unknown;
  assets?: unknown;
}

let lastCheckedAt = 0;
let cachedUpdate: AppUpdateManifest | null = null;

function versionParts(version: string): number[] | null {
  const match = version.trim().replace(/^v/i, "").match(/^(\d+)\.(\d+)\.(\d+)/);
  return match ? match.slice(1).map(Number) : null;
}

export function isNewerVersion(latest: string, current: string): boolean {
  const latestParts = versionParts(latest);
  const currentParts = versionParts(current);
  if (!latestParts || !currentParts) return false;

  for (let index = 0; index < 3; index += 1) {
    if (latestParts[index] !== currentParts[index]) {
      return latestParts[index] > currentParts[index];
    }
  }
  return false;
}

export function getCurrentAppVersion(): string {
  return Constants.expoConfig?.version ?? "0.0.0";
}

function isGitHubRelease(value: unknown): value is GitHubRelease {
  return Boolean(value && typeof value === "object");
}

function releaseToManifest(release: GitHubRelease): AppUpdateManifest | null {
  if (typeof release.tag_name !== "string") return null;
  const assets = Array.isArray(release.assets) ? release.assets : [];
  const apkAsset = assets.find(
    (asset) =>
      Boolean(asset) &&
      typeof asset === "object" &&
      (asset as { name?: unknown }).name === "trinity-health-release.apk",
  ) as { browser_download_url?: unknown } | undefined;

  return {
    version: release.tag_name,
    releaseUrl:
      typeof release.html_url === "string"
        ? release.html_url
        : APP_UPDATE_CONFIG.releasePageUrl,
    apkUrl:
      typeof apkAsset?.browser_download_url === "string"
        ? apkAsset.browser_download_url
        : APP_UPDATE_CONFIG.apkUrl,
    releaseNotes: typeof release.body === "string" ? release.body : undefined,
    publishedAt:
      typeof release.published_at === "string" ? release.published_at : undefined,
  };
}

export function getUpdateActionUrl(manifest: AppUpdateManifest): string {
  return Platform.OS === "android" ? manifest.apkUrl : manifest.releaseUrl;
}

export function getShortReleaseNotes(notes?: string): string | undefined {
  if (!notes?.trim()) return undefined;

  const text = notes
    .replace(/```[\s\S]*?```/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/^[-*]\s*\*{0,2}[^:]+:\*{0,2}\s*/gm, "")
    .replace(/\*{1,2}/g, "")
    .split(/\n+/)
    .map((line) => line.replace(/^[-•]\s*/, "").trim())
    .filter(
      (line) =>
        line.length > 8 &&
        !/download|archive|compatib|verification|sha-?256|android \d|iphone users/i.test(line),
    )
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  if (!text) return undefined;
  if (/automated release|updated lessons|offline sync|amhari/i.test(text)) {
    return "Better lessons, offline access, Amharic language support, and health features.";
  }

  return `${text.slice(0, 150).replace(/[.,;:!?\s]+$/, "")}.`;
}

export async function checkForAppUpdate(options?: {
  force?: boolean;
}): Promise<AppUpdateManifest | null> {
  const force = options?.force ?? false;
  const now = Date.now();
  if (!force && now - lastCheckedAt < CHECK_INTERVAL_MS) {
    return cachedUpdate;
  }

  lastCheckedAt = now;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(APP_UPDATE_CONFIG.latestReleaseApiUrl, {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      signal: controller.signal,
    });
    if (!response.ok) return null;

    const value: unknown = await response.json();
    if (!isGitHubRelease(value)) return null;
    const manifest = releaseToManifest(value);
    if (!manifest) return null;

    cachedUpdate = isNewerVersion(manifest.version, getCurrentAppVersion())
      ? manifest
      : null;
    return cachedUpdate;
  } catch {
    // Update checks are best-effort and must never prevent the app from opening.
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
