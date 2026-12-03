import { AppText as Text } from './AppText';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { MaterialOverlay } from './MaterialOverlay';
import { MaterialButton } from './MaterialButton';
import { LinearProgress } from './MaterialProgress';
import * as Application from 'expo-application';
import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { getOfficialUpdate, latestReleaseApi, OfficialUpdate } from '../data/officialUpdates';
import { ThemeColors, useAppTheme } from './theme';

const packageName = 'com.charledave.jworganizer';
const checkInterval = 15 * 60 * 1000;
const resumeCheckInterval = 60 * 1000;

type UpdateState =
  | { update: OfficialUpdate; phase: 'downloading'; progress?: number }
  | { update: OfficialUpdate; phase: 'ready'; uri: string }
  | { update: OfficialUpdate; phase: 'error' };

async function isCompleteFile(uri: string, size: number) {
  const file = await FileSystem.getInfoAsync(uri);
  return file.exists && !file.isDirectory && file.size === size;
}

async function clearInstalledDownloads(installedBuild: number) {
  const directory = FileSystem.cacheDirectory;
  if (!directory) return;
  const filenames = await FileSystem.readDirectoryAsync(directory);
  await Promise.all(filenames.map(async (filename) => {
    const build = Number(/^jw-organizer-official-(\d+)\.apk(?:\.partial)?$/.exec(filename)?.[1]);
    if (build <= installedBuild) await FileSystem.deleteAsync(`${directory}${filename}`, { idempotent: true });
  }));
}

async function downloadUpdate(update: OfficialUpdate, onProgress: (value?: number) => void) {
  if (!FileSystem.cacheDirectory) throw new Error('Cache directory is unavailable');
  const destination = `${FileSystem.cacheDirectory}jw-organizer-official-${update.build}.apk`;
  if (await isCompleteFile(destination, update.size)) return destination;

  const temporary = `${destination}.partial`;
  await FileSystem.deleteAsync(temporary, { idempotent: true });
  try {
    const task = FileSystem.createDownloadResumable(update.apkUrl, temporary, {}, ({ totalBytesWritten }) => {
      onProgress(Math.min(100, Math.round((totalBytesWritten / update.size) * 100)));
    });
    const result = await task.downloadAsync();
    if (!result || result.status !== 200 || !(await isCompleteFile(temporary, update.size))) {
      throw new Error('Incomplete APK download');
    }
    await FileSystem.deleteAsync(destination, { idempotent: true });
    await FileSystem.moveAsync({ from: temporary, to: destination });
    return destination;
  } catch (error) {
    await FileSystem.deleteAsync(temporary, { idempotent: true }).catch(() => {});
    throw error;
  }
}

export function AppUpdateManager() {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  const installedBuild = Number(Application.nativeBuildVersion);
  const enabled = Platform.OS === 'android' && Application.applicationId === packageName &&
    Number.isSafeInteger(installedBuild) && installedBuild > 0;
  const [state, setState] = useState<UpdateState | null>(null);
  const [visible, setVisible] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [installMessage, setInstallMessage] = useState('');
  const checking = useRef(false);
  const lastCheck = useRef(0);
  const deferredBuild = useRef(0);

  const check = useCallback(async (force = false) => {
    if (!enabled || checking.current || AppState.currentState === 'background' ||
      (!force && Date.now() - lastCheck.current < resumeCheckInterval)) return;
    checking.current = true;
    lastCheck.current = Date.now();
    try {
      const response = await fetch(latestReleaseApi, { headers: { Accept: 'application/vnd.github+json' } });
      if (!response.ok) return;
      const update = getOfficialUpdate(await response.json(), installedBuild);
      if (!update) {
        setState(null);
        setVisible(false);
        return;
      }
      if (update.build <= deferredBuild.current) return;

      setInstallMessage('');
      setState({ update, phase: 'downloading' });
      setVisible(true);
      try {
        const uri = await downloadUpdate(update, (progress) => setState({ update, phase: 'downloading', progress }));
        setState({ update, phase: 'ready', uri });
      } catch {
        setState({ update, phase: 'error' });
      }
    } catch {
      // The next foreground check can retry after GitHub or the network recovers.
    } finally {
      checking.current = false;
    }
  }, [enabled, installedBuild]);

  useEffect(() => {
    if (!enabled) return;
    void clearInstalledDownloads(installedBuild).catch(() => {});
    void check();
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') void check();
    });
    const timer = setInterval(() => { if (AppState.currentState === 'active') void check(); }, checkInterval);
    return () => { subscription.remove(); clearInterval(timer); };
  }, [check, enabled, installedBuild]);

  const install = async () => {
    if (state?.phase !== 'ready' || installing) return;
    setInstalling(true);
    setInstallMessage('');
    try {
      if (!(await isCompleteFile(state.uri, state.update.size))) {
        setState({ update: state.update, phase: 'error' });
        return;
      }
      const contentUri = await FileSystem.getContentUriAsync(state.uri);
      await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
        data: contentUri, type: 'application/vnd.android.package-archive', flags: 1,
      });
    } catch {
      setInstallMessage('Allow JW Organizer to install apps in Android settings, then tap Install update again.');
      try {
        await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.MANAGE_UNKNOWN_APP_SOURCES, { data: `package:${packageName}` });
      } catch { /* This Android version may not offer per-app settings. */ }
    } finally {
      setInstalling(false);
    }
  };

  const later = () => {
    if (state) deferredBuild.current = state.update.build;
    setVisible(false);
  };
  if (!state) return null;

  const { update, phase } = state;
  const message = phase === 'downloading'
    ? (state.progress === undefined ? 'Downloading the official update…' : `Downloading the official update… ${state.progress}%`)
    : phase === 'error' ? 'The update could not be downloaded. Check your connection and try again.'
      : installMessage || 'The official update is ready. Android will ask you to confirm installation.';

  return <MaterialOverlay visible={visible} variant="dialog" icon="cloud_download" title="JW Organizer update"
    subtitle={update.name || `Build ${update.build}`} onClose={later}
    actions={<>
      <MaterialButton label="Later" variant="text" onPress={later} />
      {phase === 'ready' && <MaterialButton label="Install update" onPress={install} disabled={installing} />}
      {phase === 'error' && <MaterialButton label="Retry download" onPress={() => check(true)} />}
    </>}>
    {!!update.notes?.trim() && <Text style={styles.notes}>{update.notes.trim()}</Text>}
    <Text style={styles.message}>{message}</Text>
    {phase === 'downloading' && <View style={styles.progress}>
      <LinearProgress label="Downloading update" value={state.progress} />
    </View>}
  </MaterialOverlay>;
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  notes: { fontSize: 14, lineHeight: 20, color: colors.onSurfaceVariant },
  message: { fontSize: 14, lineHeight: 20, color: colors.onSurfaceVariant, marginTop: 8 },
  progress: { marginTop: 12, marginBottom: 4 },
});
