export const GITHUB_REPO = 'mdkhalilurrahaman526/Simple-Calculator';
export const APK_FILE_NAME = 'Simple-Calculator.apk';
export const DIRECT_APK_DOWNLOAD_URL = `https://github.com/${GITHUB_REPO}/releases/latest/download/${APK_FILE_NAME}`;
const RELEASES_API_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
const DISMISSED_TAG_KEY = 'calc_dismissed_update_tag';

export interface AppUpdateInfo {
  currentBuild: number;
  latestBuild: number;
  currentVersionLabel: string;
  latestVersionLabel: string;
  tagName: string;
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

export function parseReleaseBuildNumber(
  tagName: string,
  releaseName?: string
): number | null {
  // Matches workflow tags like "debug-version-2-1", "debug-apk-build-12-1", or "v2-1" / "v2"
  const tagMatch =
    /^(?:debug-version-|debug-apk-build-|v)(\d+)(?:-\d+)?$/i.exec(
      tagName.trim()
    );
  if (tagMatch) {
    return parseInt(tagMatch[1], 10);
  }

  // Matches release titles like "Debug Version 2" or "Version 2"
  if (typeof releaseName === 'string' && releaseName.trim()) {
    const titleMatch = /(?:debug\s*version|version|build)\s*#?(\d+)/i.exec(
      releaseName.trim()
    );
    if (titleMatch) {
      return parseInt(titleMatch[1], 10);
    }
  }

  // Fallback for numeric tags like "1.0.12" or "12"
  const numMatch = /(\d+)$/.exec(tagName.trim());
  if (numMatch) {
    return parseInt(numMatch[1], 10);
  }
  return null;
}

export function isUpdateDismissed(tagName: string): boolean {
  try {
    return localStorage.getItem(DISMISSED_TAG_KEY) === tagName;
  } catch {
    return false;
  }
}

export function dismissUpdateTag(tagName: string): void {
  try {
    localStorage.setItem(DISMISSED_TAG_KEY, tagName);
  } catch {
    // Ignore storage errors
  }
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
    const res = await fetch(RELEASES_API_URL, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      return null;
    }

    const data = (await res.json()) as GitHubLatestReleaseResponse;
    if (!data || data.draft || !data.tag_name) {
      return null;
    }

    const latestBuild = parseReleaseBuildNumber(data.tag_name, data.name);
    const currentBuild = getCurrentBuildNumber();

    if (latestBuild === null || latestBuild <= currentBuild) {
      return null;
    }

    if (isUpdateDismissed(data.tag_name)) {
      return null;
    }

    const apkAsset = data.assets?.find(
      (a) =>
        typeof a.name === 'string' &&
        a.name.toLowerCase().endsWith('.apk') &&
        typeof a.browser_download_url === 'string'
    );

    const downloadUrl = apkAsset?.browser_download_url || DIRECT_APK_DOWNLOAD_URL;
    const releaseUrl =
      data.html_url || `https://github.com/${GITHUB_REPO}/releases/latest`;

    return {
      currentBuild,
      latestBuild,
      currentVersionLabel: `Version ${currentBuild}`,
      latestVersionLabel: `Debug Version ${latestBuild}`,
      tagName: data.tag_name,
      downloadUrl,
      releaseUrl,
      publishedAt: data.published_at ?? null,
    };
  } catch {
    return null;
  }
}
