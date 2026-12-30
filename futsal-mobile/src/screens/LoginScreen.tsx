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
export default function LoginScreen({ navigation }: any) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!email.trim() || !password)
      return Alert.alert("Periksa data", "Email dan password wajib diisi.");
    setBusy(true);
    try {
      await login(email, password);
    } catch (e) {
      Alert.alert("Login gagal", errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1, justifyContent: "center", padding: 24 }}
      >
        <Text style={{ fontSize: 36, marginBottom: 8 }}>⚽</Text>
        <PageTitle
          title="Selamat datang!"
          subtitle="Masuk untuk mulai memesan lapangan MJB Court."
        />
        <FieldInput
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="nama@email.com"
          keyboardType="email-address"
        />
        <FieldInput
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        <Button
          title={busy ? "Memproses..." : "Login"}
          onPress={submit}
          disabled={busy}
        />

        <Text
          onPress={() => navigation.navigate("ForgotPassword")}
          style={{ textAlign: "right", marginVertical: 10, fontWeight: "700" }}
        >
          Lupa password?
        </Text>
        <TouchableOpacity
          onPress={() => navigation.navigate("Register")}
          style={{ padding: 18, alignItems: "center" }}
        >
          <Text style={{ color: C.muted }}>
            Belum punya akun?{" "}
            <Text style={{ color: C.green, fontWeight: "800" }}>
              Daftar sekarang
            </Text>
          </Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
