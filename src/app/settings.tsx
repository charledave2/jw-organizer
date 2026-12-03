import { AppText as Text, AppTextInput as TextInput } from '../ui/AppText';
import { useCallback, useState } from 'react';
import { MaterialOverlay } from '../ui/MaterialOverlay';
import { MaterialButton } from '../ui/MaterialButton';
import { MaterialSegments, MaterialSwitch } from '../ui/MaterialSelection';
import { PalettePicker } from '../ui/PalettePicker';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { Image, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import * as Application from 'expo-application';
import * as Notifications from 'expo-notifications';
import * as LocalAuthentication from 'expo-local-authentication';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as IntentLauncher from 'expo-intent-launcher';
import appConfig from '../../app.json';
import { createLocalBackup, getAppSetting, lastBackupExportKey, restoreLocalBackup, setAppSetting } from '../data/database';
import { refreshScheduledReminders } from '../data/notifications';
import { useTracker } from '../state/TrackerContext';
import { materialType, materialStyles, ThemeColors, useAppTheme } from '../ui/theme';

type LocalBackup = Awaited<ReturnType<typeof createLocalBackup>> & { profilePhotoBase64?: string };

const appVersion = Platform.OS === 'web' ? appConfig.expo.version :
  Application.nativeApplicationVersion ?? appConfig.expo.version;
const appBuild = Platform.OS === 'web' ? undefined :
  Application.nativeBuildVersion ?? Constants.expoConfig?.android?.versionCode;

export default function SettingsScreen() {
  const { colors, preference, setMode, reloadPreferences } = useAppTheme();
  const styles = createStyles(colors);
  const { refreshSessions } = useTracker();
  const [enabled, setEnabled] = useState(true);
  const [permission, setPermission] = useState<Notifications.PermissionResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('Publisher');
  const [profileMessage, setProfileMessage] = useState('');
  const [photo, setPhoto] = useState('');
  const [profileEditorOpen, setProfileEditorOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [backupMessage, setBackupMessage] = useState('');
  const [lastBackupExport, setLastBackupExport] = useState('');
  const [exporting, setExporting] = useState(false);
  const [pendingBackup, setPendingBackup] = useState<LocalBackup>();
  const [restoring, setRestoring] = useState(false);
  const [batteryInfoOpen, setBatteryInfoOpen] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const refresh = useCallback(async () => {
    const value = await getAppSetting('reminder_notifications_enabled', '1');
    setEnabled(value === '1');
    setPermission(await Notifications.getPermissionsAsync());
    setName(await getAppSetting('profile_name', ''));
    setRole(await getAppSetting('profile_role', 'Publisher'));
    setPhoto(await getAppSetting('profile_photo', ''));
    setLastBackupExport(await getAppSetting(lastBackupExportKey));
    setBiometricEnabled((await getAppSetting('biometric_enabled', '0')) === '1');
    setBiometricAvailable(await LocalAuthentication.hasHardwareAsync() && await LocalAuthentication.isEnrolledAsync());
  }, []);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const changeNotifications = async (next: boolean) => {
    setBusy(true); setMessage('');
    try {
      if (next) {
        const response = await refreshScheduledReminders(true, true);
        setPermission(response);
        if (!response.granted) {
          setEnabled(false);
          await setAppSetting('reminder_notifications_enabled', '0');
          setMessage(response.canAskAgain ? 'Notification permission is not enabled yet. You can try again.' : 'Permission is blocked. Open system settings to allow notifications.');
        } else {
          setEnabled(true);
          await setAppSetting('reminder_notifications_enabled', '1');
          setMessage('Notifications are enabled and scheduled alerts have been restored.');
        }
      } else {
        await setAppSetting('reminder_notifications_enabled', '0');
        await refreshScheduledReminders(false);
        setEnabled(false);
        setPermission(await Notifications.getPermissionsAsync());
        setMessage('All scheduled alerts are off. Reminders remain saved on this device.');
      }
    } catch {
      setMessage('The notification setting could not be changed. Try again.');
      await refresh();
    } finally { setBusy(false); }
  };
  const openSystemSettings = async () => { try { await Linking.openSettings(); } catch { setMessage('System settings could not be opened on this device.'); } };
  const openBatterySettings = async () => {
    if (Platform.OS !== 'android') { setBatteryInfoOpen(true); return; }
    try { await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.IGNORE_BATTERY_OPTIMIZATION_SETTINGS); }
    catch { try { await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.BATTERY_SAVER_SETTINGS); } catch { setMessage('Battery settings could not be opened on this device.'); } }
  };
  const saveProfile = async () => { await setAppSetting('profile_name', name.trim()); await setAppSetting('profile_role', role.trim() || 'Publisher'); await setAppSetting('profile_photo', photo); setProfileMessage('Profile saved on this device.'); setProfileEditorOpen(false); };
  const choosePhoto = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) { setProfileMessage('Allow photo access to choose an image.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (result.canceled || !result.assets[0]) return;
    const destination = `${FileSystem.documentDirectory}profile-${Date.now()}.jpg`;
    await FileSystem.copyAsync({ from: result.assets[0].uri, to: destination });
    setPhoto(destination);
    setProfileMessage('Profile photo updated. Save the profile to confirm.');
  };
  const exportBackup = async () => {
    if (exporting) return;
    setExporting(true);
    setBackupMessage('');
    try {
      let exportDirectory: string | undefined;
      if (Platform.OS === 'android') {
        const permission = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
        if (!permission.granted) return;
        exportDirectory = permission.directoryUri;
      }
      const backup = await createLocalBackup() as LocalBackup;
      const profilePhoto = await getAppSetting('profile_photo', '');
      if (profilePhoto && profilePhoto.startsWith(FileSystem.documentDirectory ?? '\u0000')) {
        backup.profilePhotoBase64 = await FileSystem.readAsStringAsync(profilePhoto, { encoding: FileSystem.EncodingType.Base64 });
      }
      const filename = `jw-organizer-backup-${backup.createdAt.replace(/[:.]/g, '-')}`;
      const contents = JSON.stringify(backup);
      if (exportDirectory) {
        const storage = FileSystem.StorageAccessFramework;
        const uri = await storage.createFileAsync(exportDirectory, filename, 'application/json');
        try {
          await storage.writeAsStringAsync(uri, contents, { encoding: FileSystem.EncodingType.UTF8 });
        } catch (error) {
          await storage.deleteAsync(uri, { idempotent: true }).catch(() => {});
          throw error;
        }
      } else if (Platform.OS === 'web') {
        const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `${filename}.json`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else {
        if (!FileSystem.cacheDirectory || !(await Sharing.isAvailableAsync())) throw new Error('Sharing is unavailable.');
        const uri = `${FileSystem.cacheDirectory}${filename}.json`;
        await FileSystem.writeAsStringAsync(uri, contents, { encoding: FileSystem.EncodingType.UTF8 });
        await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Save JW Organizer backup' });
        setBackupMessage('Use Save to Files in the share sheet to keep a copy.');
        return;
      }
      setLastBackupExport(backup.createdAt);
      try {
        await setAppSetting(lastBackupExportKey, backup.createdAt);
        setBackupMessage(Platform.OS === 'web' ? 'Backup download requested.' : 'Backup saved in the selected folder.');
      } catch {
        setBackupMessage('Backup export started, but its date could not be recorded.');
      }
    } catch { setBackupMessage('Backup could not be exported. Try again.'); }
    finally { setExporting(false); }
  };
  const importBackup = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/json'], copyToCacheDirectory: true });
      if (picked.canceled || !picked.assets[0]) return;
      const asset = picked.assets[0];
      const contents = Platform.OS === 'web' && asset.file ? await asset.file.text() :
        await FileSystem.readAsStringAsync(asset.uri, { encoding: FileSystem.EncodingType.UTF8 });
      const parsed = JSON.parse(contents) as LocalBackup;
      if (parsed?.format !== 'jw-organizer-backup' || parsed.version !== 1 || !parsed.tables) {
        throw new Error('Invalid backup file.');
      }
      setPendingBackup(parsed);
    } catch { setBackupMessage('Backup could not be read. Choose a valid JW Organizer JSON backup.'); }
  };
  const cancelRestore = () => { if (!restoring) setPendingBackup(undefined); };
  const restoreBackup = async () => {
    if (!pendingBackup || restoring) return;
    setRestoring(true);
    try {
      if (pendingBackup.profilePhotoBase64 && Platform.OS !== 'web') {
        const settings = pendingBackup.tables.app_settings as { setting_key: string; setting_value: string }[];
        const photoSetting = settings.find((item) => item.setting_key === 'profile_photo');
        if (photoSetting) {
          const photoUri = `${FileSystem.documentDirectory}profile-restored-${Date.now()}.jpg`;
          await FileSystem.writeAsStringAsync(photoUri, pendingBackup.profilePhotoBase64, { encoding: FileSystem.EncodingType.Base64 });
          photoSetting.setting_value = photoUri;
        }
      }
      await restoreLocalBackup(pendingBackup);
      await reloadPreferences();
      await refreshSessions();
      if (Platform.OS !== 'web') {
        const notificationsEnabled = (await getAppSetting('reminder_notifications_enabled', '1')) === '1';
        await refreshScheduledReminders(notificationsEnabled);
      }
      await refresh();
      setBackupMessage('Backup restored. Data and reminders have been refreshed.');
    } catch (error) {
      setBackupMessage(error instanceof Error ? error.message : 'Backup could not be restored.');
    } finally {
      setPendingBackup(undefined);
      setRestoring(false);
    }
  };
  const changeBiometric = async (next: boolean) => {
    setMessage('');
    if (!next) { await setAppSetting('biometric_enabled', '0'); setBiometricEnabled(false); setMessage('App lock is off.'); return; }
    const supported = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    setBiometricAvailable(supported && enrolled);
    if (!supported || !enrolled) { setMessage('Set up fingerprint or face unlock in Android Settings first.'); return; }
    const result = await LocalAuthentication.authenticateAsync({ promptMessage: 'Enable biometric lock', promptDescription: 'Confirm your fingerprint or face unlock.', cancelLabel: 'Cancel', biometricsSecurityLevel: 'weak' });
    if (!result.success) { setMessage('Biometric lock could not be enabled.'); return; }
    await setAppSetting('biometric_enabled', '1'); setBiometricEnabled(true); setMessage('Biometric lock is enabled. Authentication will be required the next time you open the app.');
  };

  return <SafeAreaView style={styles.safe} edges={['top']}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <View style={styles.header}><Text accessibilityRole="header" style={styles.heading}>Settings</Text></View>
    <Text style={styles.section}>Profile</Text>
    <View style={styles.card}>
      <View style={styles.profileRow}>
        <View style={styles.profilePhoto}>{photo ? <Image source={{ uri: photo }} style={styles.profileImage} /> : <MaterialSymbol name="person" size={25} color={colors.primary} />}</View>
        <View style={styles.rowBody}><Text style={styles.title}>{name.trim() || 'User name'}</Text><Text style={styles.meta}>{role.trim() || 'Role'}</Text></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Edit profile" onPress={() => setProfileEditorOpen(true)} style={styles.iconAction}><MaterialSymbol name="edit" size={19} color={colors.primary} /></Pressable>
      </View>
      {profileMessage ? <Text style={styles.profileMessage}>{profileMessage}</Text> : null}
    </View>

    <Text style={styles.section}>Appearance</Text>
    <View style={styles.card}>
      <Text style={styles.title}>Theme</Text>
      <MaterialSegments label="App theme" value={preference} onChange={setMode}
        options={[{ value: 'system', label: 'Follow system' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
      <PalettePicker />
    </View>

    <Text style={styles.section}>Security</Text>
    <View style={styles.card}><View style={styles.row}><View style={styles.iconBox}><MaterialSymbol name="fingerprint" size={19} color={colors.primary} /></View><View style={styles.rowBody}><Text style={styles.title}>Biometric authentication</Text><Text style={styles.meta}>{biometricAvailable ? 'Use fingerprint or face unlock when opening the app.' : 'Set up fingerprint or face unlock on your device first.'}</Text></View><MaterialSwitch label="Biometric authentication" value={biometricEnabled} onChange={changeBiometric} /></View></View>

    <Text style={styles.section}>Notifications</Text>
    <View style={styles.card}>
      <View style={styles.row}><View style={styles.iconBox}><MaterialSymbol name="notifications" size={19} color={colors.primary} /></View><View style={styles.rowBody}><Text style={styles.title}>Reminder notifications</Text></View><MaterialSwitch label="Reminder notifications" value={enabled} onChange={changeNotifications} disabled={busy} /></View>
      <View style={styles.divider} />
      <View style={styles.statusRow}><View style={[styles.statusDot, permission?.granted ? styles.statusOn : styles.statusOff]} /><Text style={styles.statusText}>{permission?.granted ? 'Allowed in Android' : permission?.canAskAgain === false ? 'Blocked in Android' : 'Not enabled in Android'}</Text></View>
      {permission?.granted ? null : <View style={styles.permissionAction}><MaterialButton label="Open permission settings" icon="settings" variant="tonal" onPress={openSystemSettings} /></View>}
    </View>

    <Text style={styles.section}>Reminder troubleshooting</Text>
    <Pressable accessibilityRole="button" onPress={openBatterySettings} style={styles.card}>
      <View style={styles.row}><View style={styles.iconBox}><MaterialSymbol name="battery_charging_full" size={19} color={colors.primary} /></View><View style={styles.rowBody}><Text style={styles.title}>Allow background activity</Text><Text style={styles.meta}>For longer sessions, set JW Organizer to Unrestricted in Android battery settings. The system may still manage apps based on your device settings.</Text></View><MaterialSymbol name="chevron_right" size={18} color={colors.onSurfaceVariant} /></View>
    </Pressable>
    {message ? <View style={styles.message}><MaterialSymbol name="info" size={17} color={colors.primary} /><Text style={styles.messageText}>{message}</Text></View> : null}

    <Text style={styles.section}>Data &amp; backup</Text>
    <View style={styles.card}>
      <Text style={styles.title}>Saved on this device</Text>
      <Text style={styles.meta}>Your plans, notes, records, and reminders are stored locally.</Text>
      <View style={styles.divider} />
      <Pressable accessibilityRole="button" accessibilityLabel="Backup and restore"
        onPress={() => { setBackupMessage(''); setBackupOpen(true); }} style={styles.settingsAction}>
        <View style={styles.rowBody}>
          <Text style={styles.title}>Backup and restore</Text>
          <Text style={styles.meta}>{lastBackupExport ? `Last backup export: ${new Date(lastBackupExport).toLocaleString()}` : 'No backup export yet'}</Text>
        </View>
        <MaterialSymbol name="chevron_right" size={18} color={colors.onSurfaceVariant} />
      </Pressable>
    </View>

    <Text style={styles.section}>About</Text>
    <View style={styles.card}>
      <Text style={styles.title}>JW Organizer</Text>
      <Text style={styles.meta}>Version {appVersion ?? 'unavailable'}{appBuild ? ` · Build ${appBuild}` : ''}</Text>
    </View>
  </ScrollView>
  <MaterialOverlay visible={profileEditorOpen} title="Edit profile" onClose={() => setProfileEditorOpen(false)}
    actions={<MaterialButton label="Save profile" onPress={saveProfile} />}>
      <Pressable accessibilityRole="button" accessibilityLabel="Choose photo" onPress={choosePhoto} style={styles.photoPicker}>{photo ? <Image source={{ uri: photo }} style={styles.photoPreview} /> : <View style={styles.photoPlaceholder}><MaterialSymbol name="person" size={30} color={colors.primary} /></View>}<View style={styles.photoHint}><MaterialSymbol name="photo_camera" size={16} color={colors.primary} /><Text style={styles.secondaryText}>Choose photo</Text></View></Pressable>
      <Text style={styles.fieldLabel}>Name</Text><TextInput value={name} onChangeText={(value) => { setName(value); setProfileMessage(''); }} placeholder="Enter a name" placeholderTextColor={colors.onSurfaceVariant} style={styles.input} />
      <Text style={styles.fieldLabel}>Role</Text><TextInput value={role} onChangeText={(value) => { setRole(value); setProfileMessage(''); }} placeholder="Example: Publisher" placeholderTextColor={colors.onSurfaceVariant} style={styles.input} />
    {profileMessage && <Text style={styles.profileMessage}>{profileMessage}</Text>}
  </MaterialOverlay>
  <MaterialOverlay visible={backupOpen} title={pendingBackup ? 'Restore backup?' : 'Backup and restore'}
    variant={pendingBackup ? 'dialog' : 'sheet'} icon={pendingBackup ? 'refresh' : undefined}
    onClose={pendingBackup ? cancelRestore : () => setBackupOpen(false)}
    actions={pendingBackup && <>
      <MaterialButton label="Cancel" variant="text" disabled={restoring} onPress={cancelRestore} />
      <MaterialButton label={restoring ? 'Restoring…' : 'Restore'} variant="destructive" disabled={restoring} onPress={restoreBackup} />
    </>}>
    {pendingBackup ? <Text style={styles.dialogMessage}>This will replace the current local app data.</Text> : <>
      <Text style={styles.meta}>Export a local JSON backup or restore an existing backup file.</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Create backup" disabled={exporting} onPress={exportBackup} style={styles.backupAction}><View style={styles.iconBox}><MaterialSymbol name="download_for_offline" size={19} color={colors.primary} /></View><View style={styles.rowBody}><Text style={styles.title}>{exporting ? 'Exporting…' : 'Create backup'}</Text><Text style={styles.meta}>{Platform.OS === 'android' ? 'Choose a folder for the backup file.' : 'Export a copy of your data.'}</Text></View><MaterialSymbol name="chevron_right" size={18} color={colors.onSurfaceVariant} /></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Restore backup" disabled={exporting} onPress={importBackup} style={styles.backupAction}><View style={styles.iconBox}><MaterialSymbol name="refresh" size={19} color={colors.primary} /></View><View style={styles.rowBody}><Text style={styles.title}>Restore backup</Text><Text style={styles.meta}>Choose an existing JSON backup. Confirmation is required before restoring.</Text></View><MaterialSymbol name="chevron_right" size={18} color={colors.onSurfaceVariant} /></Pressable>
      {backupMessage ? <Text style={styles.profileMessage}>{backupMessage}</Text> : null}
    </>}
  </MaterialOverlay>
  <MaterialOverlay visible={batteryInfoOpen} variant="dialog" icon="info" title="Battery settings"
    onClose={() => setBatteryInfoOpen(false)}
    actions={<MaterialButton label="OK" variant="text" onPress={() => setBatteryInfoOpen(false)} />}>
    <Text style={styles.dialogMessage}>Battery optimization controls are available in Android system settings.</Text>
  </MaterialOverlay>
  </SafeAreaView>;
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.background},
  content: materialStyles.page,
  header: materialStyles.pageHeader,
  heading: { ...materialStyles.headline, color: colors.onSurface },
  section:{ ...materialType.titleMedium, color:colors.onSurface,marginTop:23,marginBottom:10 },
  card:{padding:12,borderRadius:18,borderWidth:1,borderColor:colors.outlineVariant,backgroundColor:colors.surface},
  row:{flexDirection:'row',alignItems:'center',gap:11},
  profileRow:{flexDirection:'row',alignItems:'center',gap:12},
  profilePhoto:{width:58,height:58,borderRadius:29,backgroundColor:colors.secondaryContainer,alignItems:'center',justifyContent:'center',overflow:'hidden'},
  profileImage:{width:'100%',height:'100%'},
  iconAction:{width:48,height:48,borderRadius:16,backgroundColor:colors.secondaryContainer,alignItems:'center',justifyContent:'center'},
  iconBox:{width:39,height:39,borderRadius:13,alignItems:'center',justifyContent:'center',backgroundColor:colors.secondaryContainer},
  rowBody:{flex:1},
  title:{ ...materialType.titleMedium, color:colors.onSurface },
  meta:{ ...materialType.bodySmall, color:colors.onSurfaceVariant,marginTop:4 },
  divider:{height:1,backgroundColor:colors.outlineVariant,marginVertical:11},
  fieldLabel: { ...materialStyles.fieldLabel, color: colors.onSurface },
  input: { ...materialStyles.outlinedField, borderColor: colors.outline, color: colors.onSurface, backgroundColor: colors.surface },


  profileMessage:{fontSize:10,color:colors.primary,marginTop:8},
  statusRow:{flexDirection:'row',alignItems:'center',gap:8},
  statusDot:{width:8,height:8,borderRadius:4},
  statusOn:{backgroundColor:colors.primary},
  statusOff:{backgroundColor:colors.tertiary},
  statusText:{fontSize:11,color:colors.onSurfaceVariant},
  permissionAction:{marginTop:12},
  secondaryText:{fontSize:11,fontWeight:'700',color:colors.onSecondaryContainer},
  message:{flexDirection:'row',alignItems:'flex-start',gap:7,padding:11,marginTop:9,borderRadius:13,backgroundColor:colors.secondaryContainer},
  messageText:{flex:1,fontSize:11,color:colors.onSecondaryContainer,lineHeight:16},
  settingsAction: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 },




  dialogMessage: { ...materialStyles.body, color: colors.onSurfaceVariant },
  photoPicker:{alignItems:'center',marginBottom:6},
  photoPreview:{width:84,height:84,borderRadius:42},
  photoPlaceholder:{width:84,height:84,borderRadius:42,backgroundColor:colors.secondaryContainer,alignItems:'center',justifyContent:'center'},
  photoHint:{flexDirection:'row',alignItems:'center',gap:6,marginTop:8},
  backupAction:{flexDirection:'row',alignItems:'center',gap:11,paddingVertical:12,borderBottomWidth:1,borderBottomColor:colors.outlineVariant},
});
