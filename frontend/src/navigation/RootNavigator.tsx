import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AddTaskScreen } from '../screens/AddTaskScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { MainTabNavigator } from './MainTabNavigator';
import { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

type RootNavigatorProps = {
    isAuthenticated: boolean;
    onLoginSuccess: () => void;
    onLogout: () => void;
};

export function RootNavigator({
    isAuthenticated,
    onLoginSuccess,
    onLogout,
}: RootNavigatorProps) {
    return (
        <NavigationContainer>
            <Stack.Navigator>
                {isAuthenticated ? (
                    <>
                        <Stack.Screen 
                            name="MainTabs"
                            component={MainTabNavigator}
                            options={{ headerShown: false }}
                        />
                        <Stack.Screen 
                            name="AddTask"
                            component={AddTaskScreen}
                            options={{ headerShown: false, presentation: 'modal'}}
                        />
                        <Stack.Screen 
                        name="Settings" 
                        options={{ title: 'Pengaturan', headerBackTitle: 'Kembali'}}>
                            {() => <SettingsScreen onLogout={onLogout} />}
                        </Stack.Screen>
                    </>
                ) : (
                    <>
                        <Stack.Screen name="Login" options={{ headerShown: false }}>
                            {(props) => <LoginScreen {...props} onLoginSuccess={onLoginSuccess}/>}
                        </Stack.Screen>

                        <Stack.Screen 
                            name="Register"
                            component={RegisterScreen}
                            options={{ title: 'Daftar Akun' }}
                        />
                    </>
                )}
            </Stack.Navigator>
        </NavigationContainer>
    )
}