import React from "react";
import {
  ActivityIndicator,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  StyleSheet,
} from "react-native";
export const C = {
  green: "#16734D",
  dark: "#123B2C",
  mint: "#EAF5EF",
  bg: "#F5F7F5",
  text: "#17251E",
  muted: "#718078",
  line: "#E1E9E3",
  white: "#FFFFFF",
  red: "#C94343",
  orange: "#D98B28",
};
export function Button({
  title,
  onPress,
  secondary = false,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        secondary && styles.secondary,
        disabled && { opacity: 0.5 },
      ]}
    >
      <Text style={[styles.buttonText, secondary && { color: C.green }]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}
export function FieldInput({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: any;
}) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor="#9AA69F"
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize="none"
        style={styles.input}
      />
    </View>
  );
}
export function Loading() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator size="large" color={C.green} />
    </View>
  );
}
export function PageTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={styles.title}>{title}</Text>
      {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
}
export const styles = StyleSheet.create({
  button: {
    backgroundColor: C.green,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  secondary: {
    backgroundColor: C.mint,
    borderWidth: 1,
    borderColor: "#D4E9DB",
  },
  buttonText: { color: "white", fontSize: 15, fontWeight: "800" },
  label: { color: C.text, fontWeight: "700", fontSize: 13, marginBottom: 7 },
  input: {
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: C.text,
    backgroundColor: "white",
  },
  title: { fontSize: 25, fontWeight: "900", color: C.dark },
  subtitle: { fontSize: 13, color: C.muted, marginTop: 5, lineHeight: 19 },
  card: {
    backgroundColor: "white",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: C.line,
    marginBottom: 12,
  },
});
