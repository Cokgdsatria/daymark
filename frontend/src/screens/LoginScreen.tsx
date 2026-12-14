import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AuthField } from '../components/AuthField';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginScreen({ navigation }: Props) {
  const { signIn, sessionNotice, clearSessionNotice } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async () => {
    clearSessionNotice();
    const cleanEmail = email.trim();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setErrorMsg('Masukkan alamat email yang valid.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Kata sandi minimal 6 karakter.');
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);
    const { error } = await signIn(cleanEmail, password);
    setIsSubmitting(false);

    if (error) {
      setErrorMsg(error);
    }
  };

  const activeBanner = errorMsg ?? sessionNotice;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.logoBadge}>
            <Ionicons name="leaf" size={30} color="#FFFFFF" />
          </View>
          <Text style={styles.brand}>DAYMARK</Text>
          <Text style={styles.subtitle}>
            Atur maksimal 3 prioritas harian dengan ritme santai, tanpa rasa bersalah.
          </Text>

          {activeBanner ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{activeBanner}</Text>
            </View>
          ) : null}

          <AuthField
            label="Email"
            placeholder="nama@email.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            editable={!isSubmitting}
          />

          <AuthField
            label="Kata Sandi"
            isPassword
            placeholder="Minimal 6 karakter"
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            editable={!isSubmitting}
          />

          <Pressable
            style={[styles.primaryButton, isSubmitting && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryText}>MASUK</Text>
            )}
          </Pressable>

          <Pressable
            style={styles.linkButton}
            onPress={() => {
              setErrorMsg(null);
              navigation.navigate('Register');
            }}
            disabled={isSubmitting}
          >
            <Text style={styles.linkText}>Belum punya akun? Daftar di sini</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  container: { flexGrow: 1, justifyContent: 'center', padding: SPACING.lg },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    borderBottomWidth: 4,
    borderBottomColor: COLORS.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  brand: { fontSize: 28, fontWeight: '800', color: COLORS.textPrimary },
  subtitle: {
    marginTop: 6,
    marginBottom: SPACING.md,
    fontSize: 15,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  errorBanner: {
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  errorText: { color: COLORS.danger, fontSize: 13, fontWeight: '600' },
  primaryButton: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.primary,
    borderBottomWidth: 4,
    borderBottomColor: COLORS.primaryDark,
    paddingVertical: 15,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.7 },
  primaryText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
  linkButton: { marginTop: SPACING.md, alignItems: 'center', paddingVertical: 8 },
  linkText: { color: COLORS.blue, fontSize: 14, fontWeight: '700' },
});
