import React, { useEffect, useState } from "react";
import { Alert, SafeAreaView, ScrollView, Text, View } from "react-native";
import { api, errorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { Button, C, FieldInput, PageTitle, styles } from "../components/ui";
export default function ProfileScreen() {
  const { user, logout, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [busy, setBusy] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  useEffect(() => {
    setName(user?.name || "");
    setEmail(user?.email || "");
    setPhone(user?.phone || "");
  }, [user]);
  const changePassword = async () => {
    if (!currentPassword || newPassword.length < 8)
      return Alert.alert(
        "Periksa password",
        "Isi password saat ini dan password baru minimal 8 karakter.",
      );
    setBusy(true);
    try {
      await api.profile.changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      Alert.alert("Berhasil", "Password berhasil diperbarui.");
    } catch (e) {
      Alert.alert("Gagal mengubah password", errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    setBusy(true);
    try {
      await api.profile.update({ name, email, phone });
      await refreshUser();
      Alert.alert("Berhasil", "Profil diperbarui.");
    } catch (e) {
      Alert.alert("Gagal menyimpan", errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 18 }}>
        <PageTitle
          title="Akun Saya"
          subtitle="Kelola informasi akun MJB Court."
        />
        <View style={[styles.card, { alignItems: "center", padding: 24 }]}>
          <View
            style={{
              width: 76,
              height: 76,
              borderRadius: 38,
              backgroundColor: C.mint,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 32 }}>👤</Text>
          </View>
          <Text
            style={{
              fontSize: 18,
              fontWeight: "900",
              color: C.dark,
              marginTop: 12,
            }}
          >
            {user?.name}
          </Text>
          <Text style={{ color: C.muted, marginTop: 3 }}>{user?.email}</Text>
        </View>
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
        <Button
          title={busy ? "Menyimpan..." : "Simpan Perubahan"}
          onPress={save}
          disabled={busy}
        />
        <Text
          style={{
            fontSize: 16,
            fontWeight: "900",
            color: C.dark,
            marginTop: 24,
            marginBottom: 12,
          }}
        >
          Ubah Password
        </Text>
        <FieldInput
          label="Password saat ini"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry
        />
        <FieldInput
          label="Password baru (minimal 8 karakter)"
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
        />
        <Button
          title={busy ? "Memproses..." : "Ubah Password"}
          secondary
          onPress={changePassword}
          disabled={busy}
        />
        <Button
          title="Logout"
          secondary
          onPress={() =>
            Alert.alert(
              "Keluar dari akun?",
              "Kamu perlu login kembali untuk memesan lapangan.",
              [
                { text: "Batal", style: "cancel" },
                { text: "Logout", style: "destructive", onPress: logout },
              ],
            )
          }
        />
      </ScrollView>
    </SafeAreaView>
  );
}
