import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

type AuthFieldProps = {
  label: string;
  isPassword?: boolean;
} & Omit<TextInputProps, 'secureTextEntry'>;

export function AuthField({ label, isPassword = false, style, ...rest }: AuthFieldProps) {
  const [hidden, setHidden] = useState(isPassword);

  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputBox}>
        <TextInput
          style={[styles.input, style]}
          placeholderTextColor={COLORS.textSecondary}
          secureTextEntry={isPassword ? hidden : false}
          {...rest}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            style={styles.eyeBtn}
            accessibilityLabel={`Tampilkan atau sembunyikan ${label}`}
          >
            <Ionicons
              name={hidden ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={COLORS.textSecondary}
            />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fieldWrap: {
    marginTop: SPACING.sm,
  },
  label: {
    marginBottom: 6,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
  },
  input: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  eyeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
});
