import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'> & {
    onLoginSuccess: () => void;
};

export function LoginScreen({ navigation, onLoginSuccess }: Props){
    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.container}>
                <View style={styles.logoBadge}>
                    <Ionicons name="leaf" size={32} color="#FFFFFF"/>
                </View>
                <Text style={styles.brand}>DAYMARK</Text>
                <Text  style={styles.subtitle}>
                    Atur maksimal 3 prioritas harian dengan ritme santai, tanpa rasa bersalah
                </Text>

                <Pressable
                    style={styles.primaryButton} onPress={onLoginSuccess}
                >
                    <Text style={styles.primaryText}>MASUK (PREVIEW UI)</Text>
                </Pressable>

                <Pressable
                    style={styles.linkButton}
                    onPress={() => navigation.navigate('Register')}
                >
                    <Text style={styles.linkText}>Belum punya akun? Daftar di sini</Text>
                </Pressable>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: COLORS.background },
    container: { flex: 1, justifyContent: 'center', padding: SPACING.lg },
    logoBadge: {
        width: 60,
        height: 60,
        borderRadius: RADIUS.lg,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: SPACING.md,
    },
    brand: { fontSize: 28, fontWeight: '800', color: COLORS.textPrimary },
    subtitle: { marginTop: 8, fontSize: 15, color: COLORS.textSecondary, lineHeight: 22},
    primaryButton: {
        marginTop: SPACING.lg,
        backgroundColor: COLORS.primary,
        borderBottomWidth: 4,
        borderBottomColor: COLORS.primaryDark,
        paddingVertical: 14,
        borderRadius: RADIUS.md,
        alignItems: 'center',
    },
    primaryText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800', letterSpacing: 0.4 },
    linkButton: { marginTop: SPACING.md, alignItems: 'center', paddingVertical: 8},
    linkText: { color: COLORS.blue, fontSize: 14, fontWeight: '700'},
});