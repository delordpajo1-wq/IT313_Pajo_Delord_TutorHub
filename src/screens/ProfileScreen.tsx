import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '@/context/AuthContext';
import { useProfileStore } from '@/stores/profileStore';
import {
  fetchProfile,
  updateProfile,
  uploadAvatar,
} from '@/services/profileService';

export function ProfileScreen() {
  const { user, signOut, updateUser } = useAuth();
  const profile = useProfileStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [campus, setCampus] = useState('USTP Villanueva Campus');
  const [bio, setBio] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let isMounted = true;
    (async () => {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        const data = await fetchProfile(user.id);
        if (!isMounted) return;
        if (data) {
          setFullName(data.fullName);
          setStudentId(data.studentId);
          setCampus(data.campus);
          setBio(data.bio);
          profile.setProfile({
            fullName: data.fullName,
            studentId: data.studentId,
            email: data.email || user.email,
            campus: data.campus,
            photoUri: data.avatarUrl,
          });
        } else {
          setFullName(user.fullName);
          setStudentId(user.studentId);
          setCampus(user.campus);
        }
      } catch (err) {
        Alert.alert('Profile load failed', err instanceof Error ? err.message : 'Unknown error');
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [user]);

  const startEditing = () => {
    setFullName(profile.fullName || user?.fullName || '');
    setStudentId(profile.studentId || user?.studentId || '');
    setCampus(profile.campus || user?.campus || 'USTP Villanueva Campus');
    setBio(profile ? bio : bio);
    setErrors({});
    setEditing(true);
  };

  const cancelEditing = () => {
    setEditing(false);
    setErrors({});
  };

  const saveChanges = async () => {
    if (!user) return;
    const next: Record<string, string> = {};
    if (!fullName.trim()) next.fullName = 'Full name is required.';
    if (studentId && !/^\\d{10}$/.test(studentId)) next.studentId = 'Student ID must be exactly 10 digits.';
    if (!campus.trim()) next.campus = 'Campus is required.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      const updated = await updateProfile(user.id, {
        fullName: fullName.trim(),
        studentId,
        campus: campus.trim(),
        bio: bio.trim(),
      });
      if (updated) {
        profile.updateProfile({
          fullName: updated.fullName,
          studentId: updated.studentId,
          campus: updated.campus,
        });
      }
      updateUser({
        fullName: fullName.trim(),
        studentId,
        campus: campus.trim(),
      });
      setEditing(false);
    } catch (err) {
      Alert.alert('Save failed', err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setSaving(false);
    }
  };

  const uploadPickedPhoto = async (uri: string) => {
    if (!user) return;
    setUploading(true);
    try {
      const url = await uploadAvatar(user.id, uri);
      await updateProfile(user.id, { avatarUrl: url });
      profile.setPhotoUri(url);
      updateUser({ photoUri: url });
      Alert.alert('Photo updated', 'Your profile photo has been updated.');
    } catch (err) {
      Alert.alert('Upload failed', err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setUploading(false);
    }
  };

  const pickFromGallery = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      if (!permission.canAskAgain) {
        Alert.alert(
          'Photo permission blocked',
          'Enable photo access in settings to choose a photo.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
          ],
        );
      } else {
        Alert.alert('Permission denied', 'Photo library permission is required.');
      }
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled) return;
    const uri = result.assets?.[0]?.uri;
    if (uri) await uploadPickedPhoto(uri);
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      if (!permission.canAskAgain) {
        Alert.alert(
          'Camera permission blocked',
          'Enable camera access in settings to take a photo.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
          ],
        );
      } else {
        Alert.alert('Permission denied', 'Camera permission is required to take a photo.');
      }
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled) return;
    const uri = result.assets?.[0]?.uri;
    if (uri) await uploadPickedPhoto(uri);
  };

  const removePhoto = () => {
    Alert.alert('Remove photo', 'Remove your profile photo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          if (!user) return;
          try {
            await updateProfile(user.id, { avatarUrl: null });
            profile.removePhoto();
            updateUser({ photoUri: null });
          } catch (err) {
            Alert.alert('Remove failed', err instanceof Error ? err.message : 'Unknown error');
          }
        },
      },
    ]);
  };

  const onLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  const displayName = profile.fullName || user?.fullName || 'Student';
  const displayStudentId = profile.studentId || user?.studentId || '';
  const displayEmail = profile.email || user?.email || '';
  const displayCampus = profile.campus || user?.campus || 'USTP Villanueva Campus';
  const photoUri = profile.photoUri;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1E3A8A" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.avatarSection}>
        {uploading ? (
          <View style={styles.avatarPlaceholder}>
            <ActivityIndicator color="#1E3A8A" />
          </View>
        ) : photoUri ? (
          <Image source={{ uri: photoUri }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Ionicons name="person" size={48} color="#94A3B8" />
          </View>
        )}
        <Text style={styles.name}>{displayName}</Text>
        <Text style={styles.subtitle}>{displayCampus}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Account Information</Text>

        {editing ? (
          <>
            <View style={styles.field}>
              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={[styles.input, errors.fullName && styles.inputError]}
                value={fullName}
                onChangeText={setFullName}
              />
              {errors.fullName ? <Text style={styles.error}>{errors.fullName}</Text> : null}
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Student ID</Text>
              <TextInput
                style={[styles.input, errors.studentId && styles.inputError]}
                value={studentId}
                onChangeText={setStudentId}
                keyboardType="number-pad"
                maxLength={10}
              />
              {errors.studentId ? <Text style={styles.error}>{errors.studentId}</Text> : null}
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Campus</Text>
              <TextInput
                style={[styles.input, errors.campus && styles.inputError]}
                value={campus}
                onChangeText={setCampus}
              />
              {errors.campus ? <Text style={styles.error}>{errors.campus}</Text> : null}
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Bio</Text>
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={bio}
                onChangeText={setBio}
                multiline
              />
            </View>
          </>
        ) : (
          <>
            <InfoRow label="Full Name" value={displayName} />
            <InfoRow label="Student ID" value={displayStudentId} />
            <InfoRow label="Email" value={displayEmail} />
            <InfoRow label="Campus" value={displayCampus} />
            {profile ? <InfoRow label="Bio" value={bio || '—'} /> : null}
          </>
        )}

        <View style={styles.actions}>
          {editing ? (
            <>
              <Button title={saving ? 'Saving...' : 'Save Changes'} onPress={saveChanges} disabled={saving} />
              <Button title="Cancel Editing" onPress={cancelEditing} variant="secondary" />
            </>
          ) : (
            <Button title="Edit Profile" onPress={startEditing} />
          )}

          <Button title="Change Profile Photo" onPress={pickFromGallery} variant="secondary" disabled={uploading} />
          <Button title="Take Photo" onPress={takePhoto} variant="secondary" disabled={uploading} />
          {photoUri ? (
            <Button title="Remove Photo" onPress={removePhoto} variant="danger" />
          ) : null}
          <Button title="Logout" onPress={onLogout} variant="danger" />
        </View>
      </View>
    </ScrollView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function Button({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
}) {
  const style =
    variant === 'primary'
      ? styles.primaryButton
      : variant === 'danger'
        ? styles.dangerButton
        : styles.secondaryButton;
  const textStyle = variant === 'secondary' ? styles.secondaryButtonText : styles.buttonText;
  return (
    <TouchableOpacity style={[style, disabled && styles.buttonDisabled]} onPress={onPress} disabled={disabled}>
      <Text style={textStyle}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 20, paddingBottom: 40 },
  avatarSection: { alignItems: 'center', marginBottom: 20 },
  avatar: { width: 112, height: 112, borderRadius: 56, marginBottom: 12 },
  avatarPlaceholder: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  name: { fontSize: 22, fontWeight: '700', color: '#1E2A3B' },
  subtitle: { fontSize: 14, color: '#64748B', marginTop: 4 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#1E2A3B', marginBottom: 12 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  infoLabel: { fontSize: 14, fontWeight: '600', color: '#374151' },
  infoValue: { fontSize: 14, color: '#111827', flexShrink: 1, textAlign: 'right' },
  field: { marginBottom: 12 },
  label: { fontSize: 14, fontWeight: '600', color: '#1E2A3B', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  inputMultiline: { minHeight: 80, textAlignVertical: 'top' },
  inputError: { borderColor: '#DC2626' },
  error: { marginTop: 4, fontSize: 12, color: '#DC2626' },
  actions: { marginTop: 16, gap: 10 },
  primaryButton: {
    backgroundColor: '#1E3A8A',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryButton: {
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  dangerButton: {
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  secondaryButtonText: { color: '#1E2A3B', fontSize: 15, fontWeight: '700' },
});