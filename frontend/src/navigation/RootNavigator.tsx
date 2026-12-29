import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { OnboardingModal } from '../components/OnBoardingModal';
import { COLORS } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { AddTaskScreen } from '../screens/AddTaskScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { MainTabNavigator } from './MainTabNavigator';
import { BiometricLockScreen } from '../screens/BiometricLockScreen';
import { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator(){
    const {
        session,
        isInitializing,
        isBiometricLocked,
        showOnboarding,
        closeOnboarding,
    } = useAuth();

    if (isInitializing) {
        return (
            <View style={styles.loadingWrap}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
        );
    }

    if (session && isBiometricLocked){
        return <BiometricLockScreen/>
    }
    return (
        <>
            <NavigationContainer>
                <Stack.Navigator>
                    {session ? (
                        <>
                            <Stack.Screen 
                                name="MainTabs"
                                component={MainTabNavigator}
                                options={{ headerShown: false }}
                            />
                            <Stack.Screen 
                                name="AddTask"
                                component={AddTaskScreen}
                                options={{ headerShown: false, presentation: 'modal' }}
                            />

                            <Stack.Screen
                                name="Settings"
                                component={SettingsScreen}
                                options={{ title: 'Profil & Pengaturan', headerBackTitle: 'Kembali' }}
                            />
                        </>
                    ) : (
                        <>
                            <Stack.Screen 
                                name="Login"
                                component={LoginScreen}
                                options={{
                                    title: 'DAYMARK',
                                    headerTitleAlign: 'center',
                                    headerBackVisible: false,
                                    headerStyle: { backgroundColor: COLORS.surface },
                                    headerTitleStyle: {
                                        color: COLORS.primaryDark,
                                        fontWeight: '800',
                                        fontSize: 20,
                                    },
                                }}
                            />
                            <Stack.Screen 
                                name="Register"
                                component={RegisterScreen}
                                options={{
                                    title: 'Daftar Akun',
                                    headerBackTitle: 'Kembali',
                                    headerTintColor: COLORS.blue,
                                    headerTitleAlign: 'center',
                                    headerStyle: { backgroundColor: COLORS.surface },
                                    headerTitleStyle: {
                                        color: COLORS.textPrimary,
                                        fontWeight: '700',
                                    },
                                }}
                            />
                        </>
                    )}
                </Stack.Navigator>
            </NavigationContainer>
            {session && !isBiometricLocked ? (
                <OnboardingModal visible={showOnboarding} onClose={closeOnboarding} />
            ) : null}
        </>
    );
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});