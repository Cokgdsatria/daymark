import React from 'react';
import { StyleSheet, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../constants/theme';
import { DashboardScreen } from '../screens/DashboardScreen';
import { FocusScreen } from '../screens/FocusScreen';
import { PlanScreen } from '../screens/PlanScreen';
import { ReflectionScreen } from '../screens/ReflectionScreen';
import { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_CONFIG: Record<
    keyof MainTabParamList,
    { label: string; active: IconName; inactive: IconName }
> = {
    Today: { label: 'Hari Ini', active: 'sunny', inactive: 'sunny-outline' },
    Plan: { label: 'Rencana', active: 'checkbox', inactive: 'checkbox-outline' },
    Focus: { label: 'Fokus', active: 'hourglass', inactive: 'hourglass-outline' },
    Reflection: { label: 'Refleksi', active: 'sparkles', inactive: 'sparkles-outline' },
};

export function MainTabNavigator() {
    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarActiveTintColor: COLORS.primary,
                tabBarInactiveTintColor: COLORS.textSecondary,
                tabBarLabelStyle: { fontSize: 11, fontWeight: '700', marginBottom: 4 },

                tabBarStyle: {
                    paddingTop: 6,
                    backgroundColor: COLORS.surface,
                    borderTopColor: COLORS.border,
                },

                tabBarIconStyle: {
                    width: 52,
                    height: 32,
                },

                tabBarIcon: ({ focused, color }) => {
                    const cfg = TAB_CONFIG[route.name];
                    return (
                        <View style={[styles.iconPill, focused && styles.iconPillActive]}>
                            <Ionicons
                                name={focused ? cfg.active : cfg.inactive}
                                size={20}
                                color={color}
                            />
                        </View>
                    );
                },
            })}
        >
            <Tab.Screen name="Today" component={DashboardScreen} options={{ title: TAB_CONFIG.Today.label }} />
            <Tab.Screen name="Plan" component={PlanScreen} options={{ title: TAB_CONFIG.Plan.label }} />
            <Tab.Screen name="Focus" component={FocusScreen} options={{ title: TAB_CONFIG.Focus.label }} />
            <Tab.Screen
                name="Reflection"
                component={ReflectionScreen}
                options={{ title: TAB_CONFIG.Reflection.label }}
            />
        </Tab.Navigator>
    )
}

const styles = StyleSheet.create({
    iconPill: {
        width: 48,
        height: 30,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: RADIUS.sm,
    },
    iconPillActive: {
        backgroundColor: COLORS.primarySoft,
        borderWidth: 1,
        borderColor: COLORS.primaryBorder,
    },
});