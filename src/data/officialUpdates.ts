const repository = 'charledave2/jw-organizer';
const apkName = 'app-release.apk';
export const latestReleaseApi = `https://api.github.com/repos/${repository}/releases/latest`;

type Release = {
  tag_name?: string;
  name?: string;
  body?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: { name?: string; state?: string; size?: number; browser_download_url?: string }[];
};

export type OfficialUpdate = {
  build: number;
  apkUrl: string;
  size: number;
  name?: string;
  notes?: string;
};

export function getOfficialUpdate(release: Release | null, installedBuild: number): OfficialUpdate | null {
  if (!release || release.draft !== false || release.prerelease !== false) return null;
  const match = /^build-([1-9]\d*)$/.exec(release.tag_name ?? '');
  const build = Number(match?.[1]);
  if (!Number.isSafeInteger(build) || build <= installedBuild) return null;
  const apkUrl = `https://github.com/${repository}/releases/download/build-${build}/${apkName}`;
  const asset = release.assets?.find((candidate) => candidate.name === apkName &&
    candidate.state === 'uploaded' && candidate.browser_download_url === apkUrl);
  if (!asset?.size || !Number.isSafeInteger(asset.size) || asset.size < 0) return null;
  return { build, apkUrl, size: asset.size, name: release.name, notes: release.body };
}
