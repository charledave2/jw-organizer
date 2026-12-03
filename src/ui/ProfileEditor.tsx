import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Image, Platform, Pressable, StyleSheet, View } from 'react-native';
import { getLocalProfile, LocalProfile, saveLocalProfile } from '../data/database';
import { AppText as Text, AppTextInput as TextInput } from './AppText';
import { MaterialButton } from './MaterialButton';
import { MaterialOverlay } from './MaterialOverlay';
import { MaterialSymbol } from './MaterialSymbol';
import { materialStyles, materialType, useAppTheme } from './theme';

const initialProfile: LocalProfile = { name: '', role: 'Publisher', photo: '' };

export function useProfile() {
  const [profile, setProfile] = useState<LocalProfile | null>(null);
  const refreshProfile = useCallback(async () => setProfile(await getLocalProfile()), []);
  useFocusEffect(useCallback(() => {
    let active = true;
    getLocalProfile().then((value) => { if (active) setProfile(value); }).catch(() => {});
    return () => { active = false; };
  }, []));
  return { profile: profile ?? initialProfile, ready: profile !== null, setProfile, refreshProfile };
}

export function ProfileEditor({ profile, onClose, onSave }: {
  profile: LocalProfile; onClose: () => void; onSave: (profile: LocalProfile) => void;
}) {
  const { colors } = useAppTheme();
  const [name, setName] = useState(profile.name);
  const [role, setRole] = useState(profile.role);
  const [pickedPhoto, setPickedPhoto] = useState('');
  const [message, setMessage] = useState('');
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const photo = pickedPhoto || profile.photo;

  const choosePhoto = async () => {
    setPicking(true);
    setMessage('');
    try {
      if (Platform.OS !== 'web') {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          setMessage('Allow photo access to choose an image.');
          return;
        }
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8,
        base64: Platform.OS === 'web',
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (Platform.OS === 'web') {
        URL.revokeObjectURL(asset.uri);
        if (!asset.base64) throw new Error('No image data');
        setPickedPhoto(`data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`);
      } else setPickedPhoto(asset.uri);
    } catch {
      setMessage('Could not open that photo. Try again.');
    } finally {
      setPicking(false);
    }
  };

  const save = async () => {
    if (saving || picking) return;
    setSaving(true);
    setMessage('');
    let savedFile: string | undefined;
    const updatedProfile = { name: name.trim(), role: role.trim() || 'Publisher', photo };
    try {
      if (pickedPhoto && Platform.OS !== 'web') {
        if (!FileSystem.documentDirectory) throw new Error('No document directory');
        savedFile = `${FileSystem.documentDirectory}profile-${Date.now()}.jpg`;
        await FileSystem.copyAsync({ from: pickedPhoto, to: savedFile });
        updatedProfile.photo = savedFile;
      }
      await saveLocalProfile(updatedProfile);
    } catch {
      if (savedFile) await FileSystem.deleteAsync(savedFile, { idempotent: true }).catch(() => {});
      setSaving(false);
      setMessage('Could not save your profile. Try again.');
      return;
    }
    onSave(updatedProfile);
  };
  const fieldStyle = [materialStyles.outlinedField, { borderColor: colors.outline, color: colors.onSurface, backgroundColor: colors.surface }];
  const labelStyle = [materialStyles.fieldLabel, { color: colors.onSurface }];

  return <MaterialOverlay visible title="Edit profile" onClose={() => { if (!saving) onClose(); }}
    actions={<MaterialButton label={saving ? 'Saving…' : 'Save profile'} disabled={saving || picking} onPress={save} />}>
    <Pressable accessibilityRole="button" accessibilityLabel="Choose photo" onPress={choosePhoto} disabled={saving || picking} style={styles.photoPicker}>
      {photo ? <Image source={{ uri: photo }} style={styles.photo} /> :
        <View style={[styles.placeholder, { backgroundColor: colors.secondaryContainer }]}>
          <MaterialSymbol name="person" size={30} color={colors.primary} />
        </View>}
      <View style={styles.photoHint}>
        <MaterialSymbol name="photo_camera" size={16} color={colors.primary} />
        <Text style={[materialType.labelLarge, { color: colors.primary }]}>Choose photo</Text>
      </View>
    </Pressable>
    <Text style={labelStyle}>Name</Text>
    <TextInput accessibilityLabel="Name" value={name} editable={!saving} onChangeText={setName}
      placeholder="Enter a name" placeholderTextColor={colors.onSurfaceVariant} style={fieldStyle} />
    <Text style={labelStyle}>Role</Text>
    <TextInput accessibilityLabel="Role" value={role} editable={!saving} onChangeText={setRole}
      placeholder="Example: Publisher" placeholderTextColor={colors.onSurfaceVariant} style={fieldStyle} />
    {message && <Text accessibilityRole="alert" style={[styles.message, { color: colors.error }]}>{message}</Text>}
  </MaterialOverlay>;
}

const styles = StyleSheet.create({
  photoPicker: { alignSelf: 'center', alignItems: 'center', padding: 8 },
  photo: { width: 80, height: 80, borderRadius: 40 },
  placeholder: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  photoHint: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  message: { ...materialType.bodySmall, marginTop: 8 },
});
