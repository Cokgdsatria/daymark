import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const BIOMETRIC_PREF_KEY = 'daymark_biometric_lock_enabled';

export async function isBiometricAvailable(): Promise<boolean> {
  const [hasHardware, isEnrolled] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
  ]);
  return hasHardware && isEnrolled;
}

export async function getBiometricPreference(): Promise<boolean> {
    const saved = await SecureStore.getItemAsync(BIOMETRIC_PREF_KEY)
    if (saved === null) {
        return true;
    }
    return saved === 'true';
}

export async function setBiometricPreference(enabled: boolean): Promise<void> {
  await SecureStore.setItemAsync(BIOMETRIC_PREF_KEY, enabled ? 'true' : 'false');
}

export async function promptBiometricUnlock(): Promise<boolean> {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Buka kunci DAYMARK',
    cancelLabel: 'Batal',
    disableDeviceFallback: false, // Izinkan fallback Passcode/PIN HP jika Face ID gagal
  });
  return result.success;
}