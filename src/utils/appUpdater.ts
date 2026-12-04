import { Capacitor, registerPlugin } from '@capacitor/core';

export const GITHUB_REPO = 'mdkhalilurrahaman526/Simple-Calculator';
export const APK_FILE_NAME = 'Simple-Calculator.apk';
export const BUNDLE_FILE_NAME = 'web-bundle.zip';
export const DIRECT_APK_DOWNLOAD_URL = `https://github.com/${GITHUB_REPO}/releases/latest/download/${APK_FILE_NAME}`;
export const DIRECT_BUNDLE_DOWNLOAD_URL = `https://github.com/${GITHUB_REPO}/releases/latest/download/${BUNDLE_FILE_NAME}`;
const RELEASES_API_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;

interface LiveUpdatePluginInterface {
  getActiveBuild: () => Promise<{ buildNumber: number; isLiveBundle: boolean }>;
  applyUpdate: (options: {
    bundleUrl: string;
    buildNumber: number;
  }) => Promise<{ applied: boolean; buildNumber: number }>;
}

const LiveUpdate = registerPlugin<LiveUpdatePluginInterface>('LiveUpdate');

export interface AppUpdateInfo {
  currentBuild: number;
  latestBuild: number;
  currentVersionLabel: string;
  latestVersionLabel: string;
  tagName: string;
  bundleUrl: string | null;
  downloadUrl: string;
  releaseUrl: string;
  publishedAt: string | null;
}

export function getCurrentBuildNumber(): number {
  const raw = import.meta.env.VITE_APP_BUILD_NUMBER;
  if (typeof raw === 'string' && /^\d+$/.test(raw.trim())) {
    const num = parseInt(raw.trim(), 10);
    return num > 0 ? num : 1;
  }
  return 1;
}

async function getInstalledBuildNumber(): Promise<number> {
  const embeddedBuild = getCurrentBuildNumber();
  if (!Capacitor.isNativePlatform()) {
    return embeddedBuild;
  }
  try {
    const res = await LiveUpdate.getActiveBuild();
    if (typeof res?.buildNumber === 'number' && res.buildNumber > embeddedBuild) {
      return res.buildNumber;
    }
  } catch {
    // Fallback to embedded build number
  }
  return embeddedBuild;
}

export function parseReleaseBuildNumber(
  tagName: string,
  releaseName?: string
): number | null {
  const tagMatch =
    /^(?:debug-version-|debug-apk-build-|v)(\d+)(?:-\d+)?$/i.exec(
      tagName.trim()
    );
  if (tagMatch) {
    return parseInt(tagMatch[1], 10);
  }

  if (typeof releaseName === 'string' && releaseName.trim()) {
    const titleMatch = /(?:debug\s*version|version|build)\s*#?(\d+)/i.exec(
      releaseName.trim()
    );
    if (titleMatch) {
      return parseInt(titleMatch[1], 10);
    }
  }

  const numMatch = /(\d+)$/.exec(tagName.trim());
  if (numMatch) {
    return parseInt(numMatch[1], 10);
  }
  return null;
}

interface GitHubReleaseAsset {
  name?: string;
  browser_download_url?: string;
}

interface GitHubLatestReleaseResponse {
  name?: string;
  tag_name?: string;
  html_url?: string;
  published_at?: string;
  draft?: boolean;
  assets?: GitHubReleaseAsset[];
}

export async function checkForAppUpdate(): Promise<AppUpdateInfo | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  try {
    const [res, currentBuild] = await Promise.all([
      fetch(RELEASES_API_URL, {
        headers: {
          Accept: 'application/vnd.github+json',
        },
        cache: 'no-store',
      }),
      getInstalledBuildNumber(),
    ]);

    if (!res.ok) {
      return null;
    }

    const data = (await res.json()) as GitHubLatestReleaseResponse;
    if (!data || data.draft || !data.tag_name) {
      return null;
    }

    const latestBuild = parseReleaseBuildNumber(data.tag_name, data.name);
    if (latestBuild === null || latestBuild <= currentBuild) {
      return null;
    }

    const bundleAsset = data.assets?.find(
      (a) =>
        typeof a.name === 'string' &&
        a.name.toLowerCase() === BUNDLE_FILE_NAME &&
        typeof a.browser_download_url === 'string'
    );

    const apkAsset = data.assets?.find(
      (a) =>
        typeof a.name === 'string' &&
        a.name.toLowerCase().endsWith('.apk') &&
        typeof a.browser_download_url === 'string'
    );

    return {
      currentBuild,
      latestBuild,
      currentVersionLabel: `Version ${currentBuild}`,
      latestVersionLabel: `Debug Version ${latestBuild}`,
      tagName: data.tag_name,
      bundleUrl: bundleAsset?.browser_download_url ?? null,
      downloadUrl: apkAsset?.browser_download_url || DIRECT_APK_DOWNLOAD_URL,
      releaseUrl:
        data.html_url || `https://github.com/${GITHUB_REPO}/releases/latest`,
      publishedAt: data.published_at ?? null,
    };
  } catch {
    return null;
  }
}

export async function applyInAppUpdate(update: AppUpdateInfo): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    window.location.reload();
    return;
  }

  const targetBundleUrl = update.bundleUrl || DIRECT_BUNDLE_DOWNLOAD_URL;
  await LiveUpdate.applyUpdate({
    bundleUrl: targetBundleUrl,
    buildNumber: update.latestBuild,
  });
}
