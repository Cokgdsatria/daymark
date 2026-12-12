import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SPACING } from '../constants/theme';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Register'>;

export function RegisterScreen({ navigation }: Props){
    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.container}>
                <Text style={styles.title}>Buat Akun DAYMARK</Text>
                <Text style={styles.subtitle}>
                    Form pendaftaran Supabase Auth akan dihubungkan pada tahap Selasa, 1 Desember.
                </Text>

                <Pressable style={styles.linkButton} onPress={() => navigation.goBack()}>
                    <Text style={styles.linkText}>Sudah punya akun? Kembali ke Masuk</Text>
                </Pressable>
            </View>
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: COLORS.background },
    container: { flex: 1, justifyContent: 'center', padding: SPACING.lg },
    title: { fontSize: 24, fontWeight: '800', color: COLORS.textPrimary },
    subtitle: { marginTop: 8, fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },
    linkButton: { marginTop: SPACING.lg, paddingVertical: 8 },
    linkText: { color: COLORS.blue, fontSize: 14, fontWeight: '700' },
})