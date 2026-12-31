import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  BackHandler,
  Image,
  Linking,
  Pressable,
  SafeAreaView,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import { api, errorMessage, API_BASE_URL } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { Button, C, FieldInput } from "../components/ui";

type Page = "menu" | "manage" | "password" | "about" | "help";

const TITLES: Record<Page, string> = {
  menu: "Profile",
  manage: "Manage Profile",
  password: "Password & Security",
  about: "About Us",
  help: "Help Center",
};

const card = { backgroundColor: "#FFFFFF", borderRadius: 16 } as const;
const paragraph = { color: C.dark, fontSize: 14, lineHeight: 22, marginBottom: 14 } as const;
const heading = { color: C.dark, fontSize: 18, fontWeight: "800", marginBottom: 6 } as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 22 }}>
      <Text style={{ color: C.muted, fontSize: 13, marginBottom: 8 }}>{title}</Text>
      <View style={card}>{children}</View>
    </View>
  );
}

function Row({
  icon,
  label,
  onPress,
  right,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress?: () => void;
  right?: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={{ flexDirection: "row", alignItems: "center", minHeight: 54, paddingHorizontal: 16 }}
    >
      <Ionicons name={icon} size={20} color={C.dark} />
      <Text style={{ flex: 1, marginLeft: 12, color: C.dark, fontWeight: "600" }}>{label}</Text>
      {right ?? <Ionicons name="chevron-forward" size={18} color={C.muted} />}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { user, logout, refreshUser } = useAuth();

  const [page, setPage] = useState<Page>("menu");
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [preview, setPreview] = useState<string | null>(null);
  const [notifications, setNotifications] = useState(true);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  const resetForm = useCallback(() => {
    setName(user?.name || "");
    setEmail(user?.email || "");
    setPreview(null);
    setCurrentPassword("");
    setNewPassword("");
    setShowPassword(false);
  }, [user]);

  useEffect(() => {
    setName(user?.name || "");
    setEmail(user?.email || "");
  }, [user]);

  const goBack = useCallback(() => {
    resetForm();
    setPage("menu");
  }, [resetForm]);

  // Tombol back Android kembali ke menu, bukan keluar halaman
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (page === "menu") return false;
        goBack();
        return true;
      });
      return () => sub.remove();
    }, [page, goBack])
  );

  const image = user?.profile_image;
  const serverPhoto = image
    ? image.startsWith("http")
      ? image
      : `${API_BASE_URL}${image}`
    : null;
  const photo = preview || serverPhoto;

  const hasChanges =
    !!preview || name !== (user?.name || "") || email !== (user?.email || "");

  const avatar = (size: number) => (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: C.mint,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      {photo ? (
        <Image source={{ uri: photo }} style={{ width: size, height: size }} />
      ) : (
        <Ionicons name="person" size={size / 2} color={C.dark} />
      )}
    </View>
  );

  const pickPhoto = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Izin diperlukan", "Izinkan akses galeri untuk memilih foto profil.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled) setPreview(result.assets[0].uri);
    } catch {
      Alert.alert("Gagal", "Tidak dapat membuka galeri.");
    }
  };

  const saveProfile = async () => {
    if (!name.trim() || !email.trim()) {
      Alert.alert("Periksa data", "Nama dan email wajib diisi.");
      return;
    }
    setBusy(true);
    try {
      if (preview) {
        await api.profile.uploadPhoto({
          uri: preview,
          name: `profile-${Date.now()}.jpg`,
          type: "image/jpeg",
        });
        setPreview(null);
      }
      // nomor telepon lama tetap dikirim supaya tidak terhapus
      await api.profile.update({ name, email, phone: user?.phone || "" });
      await refreshUser();
      Alert.alert("Berhasil", "Profil berhasil diperbarui.");
      setPage("menu");
    } catch (error) {
      await refreshUser();
      Alert.alert("Gagal menyimpan", errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async () => {
    if (!currentPassword || newPassword.length < 8) {
      Alert.alert("Periksa password", "Isi password saat ini dan password baru minimal 8 karakter.");
      return;
    }
    setBusy(true);
    try {
      await api.profile.changePassword(currentPassword, newPassword);
      Alert.alert("Berhasil", "Password berhasil diperbarui.");
      goBack();
    } catch (error) {
      Alert.alert("Gagal mengubah password", errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const confirmLogout = () =>
    Alert.alert("Keluar dari akun?", "Kamu perlu login kembali untuk memesan lapangan.", [
      { text: "Batal", style: "cancel" },
      { text: "Logout", style: "destructive", onPress: logout },
    ]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ height: 56, justifyContent: "center", alignItems: "center" }}>
        <Text style={{ color: C.dark, fontSize: 17, fontWeight: "800" }}>{TITLES[page]}</Text>
        {page !== "menu" && (
          <Pressable
            onPress={goBack}
            disabled={busy}
            accessibilityLabel="Kembali"
            style={{ position: "absolute", left: 8, padding: 10 }}
          >
            <Ionicons name="arrow-back" size={22} color={C.dark} />
          </Pressable>
        )}
      </View>

      <ScrollView
        key={page}
        contentContainerStyle={{ padding: 18, paddingBottom: 36 }}
        keyboardShouldPersistTaps="handled"
      >
        {page === "menu" && (
          <>
            <View style={[card, { flexDirection: "row", alignItems: "center", padding: 16 }]}>
              {avatar(64)}
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={{ color: C.dark, fontSize: 17, fontWeight: "800" }}>{user?.name}</Text>
                <Text style={{ color: C.muted, fontSize: 13, marginTop: 3 }}>{user?.email}</Text>
              </View>

              <Pressable
                onPress={confirmLogout}
                accessibilityLabel="Logout"
                style={{ padding: 10 }}
              >
                <Ionicons name="log-out-outline" size={24} color="#D64545" />
              </Pressable>
            </View>

            <Section title="Account">
              <Row icon="person-circle-outline" label="Manage Profile" onPress={() => setPage("manage")} />
              <Row icon="lock-closed-outline" label="Password & Security" onPress={() => setPage("password")} />
              <Row
                icon="notifications-outline"
                label="Notifications"
                right={
                  <Switch
                    value={notifications}
                    onValueChange={setNotifications}
                    trackColor={{ true: C.green }}
                  />
                }
              />
            </Section>

            <Section title="Preferences">
              <Row icon="information-circle-outline" label="About Us" onPress={() => setPage("about")} />
            </Section>

            <Section title="Support">
              <Row icon="help-circle-outline" label="Help Center" onPress={() => setPage("help")} />
            </Section>
          </>
        )}

        {page === "manage" && (
          <>
            <Pressable onPress={pickPhoto} disabled={busy} style={{ alignItems: "center", marginBottom: 22 }}>
              {avatar(108)}
              <Text style={{ color: C.green, fontWeight: "700", marginTop: 10 }}>Ganti foto</Text>
            </Pressable>
            <FieldInput label="Nama lengkap" value={name} onChangeText={setName} />
            <FieldInput
              label="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
            />
            <Button
              title={busy ? "Menyimpan..." : "Simpan Perubahan"}
              onPress={saveProfile}
              disabled={busy || !hasChanges}
            />
          </>
        )}

        {page === "password" && (
          <>
            <FieldInput
              label="Password saat ini"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry={!showPassword}
            />
            <FieldInput
              label="Password baru (minimal 8 karakter)"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry={!showPassword}
            />
            <Pressable onPress={() => setShowPassword(!showPassword)} style={{ paddingVertical: 10 }}>
              <Text style={{ color: C.dark, fontSize: 13 }}>
                {showPassword ? "Sembunyikan password" : "Lihat password"}
              </Text>
            </Pressable>
            <Button
              title={busy ? "Memproses..." : "Simpan Password Baru"}
              onPress={changePassword}
              disabled={busy}
            />
          </>
        )}

        {page === "about" && (
          <View style={[card, { padding: 20 }]}>
            <Text style={heading}>Welcome to MJB Court!</Text>
            <Text style={paragraph}>
              MJB Court hadir sebagai solusi praktis untuk memudahkan pelanggan dalam melakukan pemesanan lapangan olahraga secara online. Kami berkomitmen untuk memberikan pengalaman booking yang mudah, cepat, dan nyaman melalui satu platform digital.
            </Text>
            <Text style={paragraph}>
              Melalui aplikasi MJB Court, pengguna dapat melihat dan memesan jadwal lapangan, melakukan pembayaran, mengunggah bukti pembayaran, serta mengelola akun secara praktis tanpa harus melalui proses pemesanan yang rumit.
            </Text>
            <Text style={paragraph}>
              Kami percaya bahwa kemudahan akses dan pelayanan yang baik merupakan bagian penting dalam memberikan pengalaman olahraga yang lebih menyenangkan.
            </Text>
            <Text style={[paragraph, { fontWeight: "800", marginBottom: 0 }]}>
              MJB Court – Book Your Court, Enjoy Your Game!
            </Text>
          </View>
        )}

        {page === "help" && (
          <>
            <View style={[card, { padding: 20 }]}>
              <Text style={heading}>How Can We Help You?</Text>
              <Text style={paragraph}>Selamat datang di Pusat Bantuan MJB Court!</Text>
              <Text style={paragraph}>
                Kami siap membantu Anda apabila mengalami kendala atau memiliki pertanyaan terkait penggunaan aplikasi MJB Court, mulai dari proses pemesanan lapangan, pembayaran, jadwal booking, hingga pengelolaan akun.
              </Text>
              <Text style={[paragraph, { marginBottom: 0 }]}>
                Jika membutuhkan bantuan lebih lanjut, silakan hubungi tim MJB Court melalui kontak berikut:
              </Text>
            </View>

            <Section title="Contact Us">
              <Row
                icon="logo-whatsapp"
                label="WhatsApp / Telepon: 0895626401020"
                onPress={() => Linking.openURL("https://wa.me/62895626401020")}
              />
              <Row
                icon="mail-outline"
                label="Email: MJBcourt@gmail.com"
                onPress={() => Linking.openURL("mailto:MJBcourt@gmail.com")}
              />
            </Section>

            <Text style={[paragraph, { marginTop: 18 }]}>
              Tim kami akan berusaha memberikan bantuan dan solusi terbaik untuk setiap pertanyaan maupun kendala yang Anda alami.
            </Text>
            <Text style={[paragraph, { fontWeight: "800" }]}>MJB Court – We're Here to Help You!</Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}