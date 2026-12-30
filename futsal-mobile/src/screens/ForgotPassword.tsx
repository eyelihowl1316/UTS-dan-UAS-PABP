import React, { useState } from "react";
import { Alert, SafeAreaView, ScrollView, TextInput } from "react-native";
import { api, errorMessage } from "../api/client";
import { Button, C, PageTitle } from "../components/ui";

const input = {
  borderWidth: 1,
  borderColor: C.line,
  borderRadius: 10,
  padding: 14,
  marginBottom: 12,
  backgroundColor: "#fff",
  color: C.dark,
};

export default function ForgotPasswordScreen({ navigation }: any) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      Alert.alert("Gagal", errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const sendCode = () =>
    run(async () => {
      await api.auth.forgot(email.trim());
      setSent(true);
      Alert.alert("Cek email", "Kode sudah dikirim.");
    });

  const reset = () =>
    run(async () => {
      await api.auth.reset(email.trim(), code.trim(), password);
      Alert.alert("Berhasil", "Silakan login dengan password baru.");
      navigation.goBack();
    });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 18 }} keyboardShouldPersistTaps="handled">
        <PageTitle
          title="Lupa Password"
          subtitle={sent ? "Masukkan kode dari email." : "Kode dikirim ke email kamu."}
        />
        <TextInput
          style={input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          editable={!sent}
        />
        {sent && (
          <>
            <TextInput
              style={input}
              placeholder="Kode 6 digit"
              value={code}
              onChangeText={setCode}
              keyboardType="number-pad"
              maxLength={6}
            />
            <TextInput
              style={input}
              placeholder="Password baru (min. 8 karakter)"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </>
        )}
        <Button
          title={busy ? "Memproses..." : sent ? "Ganti Password" : "Kirim Kode"}
          onPress={sent ? reset : sendCode}
          disabled={busy}
        />
        {sent && (
          <Button title="Ubah email / kirim ulang" secondary disabled={busy} onPress={() => setSent(false)} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}