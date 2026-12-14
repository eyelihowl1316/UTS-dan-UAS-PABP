import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { Button, C, FieldInput, PageTitle } from "../components/ui";
import { errorMessage } from "../api/client";
export default function RegisterScreen({ navigation }: any) {
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!name.trim() || !email.trim() || !phone.trim() || !password || !confirm)
      return Alert.alert("Periksa data", "Semua kolom wajib diisi.");
    if (password.length < 8)
      return Alert.alert(
        "Password tidak valid",
        "Password minimal 8 karakter.",
      );
    if (password !== confirm)
      return Alert.alert(
        "Password tidak cocok",
        "Konfirmasi password harus sama.",
      );
    setBusy(true);
    try {
      await register({ name, email, phone, password });
      Alert.alert(
        "Pendaftaran berhasil",
        "Silakan login menggunakan akun yang baru dibuat.",
        [{ text: "Login", onPress: () => navigation.replace("Login") }],
      );
    } catch (e) {
      Alert.alert("Pendaftaran gagal", errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1, padding: 24 }}
      >
        <PageTitle
          title="Buat akun"
          subtitle="Daftarkan diri untuk memesan lapangan MJB Court."
        />
        <FieldInput label="Nama lengkap" value={name} onChangeText={setName} />
        <FieldInput
          label="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
        />
        <FieldInput
          label="Nomor telepon"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <FieldInput
          label="Password (minimal 8 karakter)"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        <FieldInput
          label="Konfirmasi password"
          value={confirm}
          onChangeText={setConfirm}
          secureTextEntry
        />
        <Button
          title={busy ? "Mendaftarkan..." : "Register"}
          onPress={submit}
          disabled={busy}
        />
        <TouchableOpacity
          onPress={() => navigation.navigate("Login")}
          style={{ padding: 16, alignItems: "center" }}
        >
          <Text style={{ color: C.muted }}>
            Sudah punya akun?{" "}
            <Text style={{ color: C.green, fontWeight: "800" }}>Login</Text>
          </Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
