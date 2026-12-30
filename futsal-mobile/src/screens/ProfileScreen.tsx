
import React, { useEffect, useState } from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  Text,
  View,
  Image,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { api, errorMessage, API_BASE_URL } from "../api/client";
import { useAuth } from "../context/AuthContext";
import {
  Button,
  C,
  FieldInput,
  PageTitle,
  styles,
} from "../components/ui";
import * as ImagePicker from "expo-image-picker";

export default function ProfileScreen() {
  const { user, logout, refreshUser } = useAuth();

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");

  const hasProfileChanges =
  name !== (user?.name || "") ||
  email !== (user?.email || "") ||
  phone !== (user?.phone || "");

  const [busy, setBusy] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [profileImage, setProfileImage] = useState(
    user?.profile_image || null
  );

  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    setName(user?.name || "");
    setEmail(user?.email || "");
    setPhone(user?.phone || "");
    setProfileImage(user?.profile_image || null);
  }, [user]);

  const getImageUrl = (image: string | null) => {
    if (!image) return null;

    if (image.startsWith("http")) {
      return image;
    }

    return `${API_BASE_URL}${image}`;
  };

  // Pilih foto profil
  const pickProfilePhoto = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Izin diperlukan",
          "Izinkan akses galeri untuk memilih foto profil."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled) return;

      setPreviewImage(result.assets[0].uri);
    } catch (error) {
      Alert.alert("Gagal", "Tidak dapat membuka galeri.");
    }
  };

  // Upload foto profil
  const uploadPhoto = async () => {
    if (!previewImage) return;

    setUploadingPhoto(true);

    try {
      const filename = `profile-${Date.now()}.jpg`;

      const response = await api.profile.uploadPhoto({
        uri: previewImage,
        name: filename,
        type: "image/jpeg",
      });

      setProfileImage(response.profile_image);
      setPreviewImage(null);

      await refreshUser();

      Alert.alert("Berhasil", "Foto profil berhasil diperbarui.");
    } catch (error) {
      Alert.alert("Gagal upload foto", errorMessage(error));
    } finally {
      setUploadingPhoto(false);
    }
  };

  // Simpan informasi profil
  const save = async () => {
    if (!name.trim() || !email.trim()) {
      Alert.alert("Periksa data", "Nama dan email wajib diisi.");
      return;
    }

    setBusy(true);

    try {
      await api.profile.update({
        name,
        email,
        phone,
      });

      await refreshUser();

      Alert.alert("Berhasil", "Profil berhasil diperbarui.");
    } catch (error) {
      Alert.alert("Gagal menyimpan", errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  // Ubah password
  const changePassword = async () => {
    if (!currentPassword || newPassword.length < 8) {
      Alert.alert(
        "Periksa password",
        "Isi password saat ini dan password baru minimal 8 karakter."
      );
      return;
    }

    setBusy(true);

    try {
      await api.profile.changePassword(
        currentPassword,
        newPassword
      );

      setCurrentPassword("");
      setNewPassword("");
      setShowPasswordForm(false);

      Alert.alert(
        "Berhasil",
        "Password berhasil diperbarui."
      );
    } catch (error) {
      Alert.alert(
        "Gagal mengubah password",
        errorMessage(error)
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        contentContainerStyle={{
          padding: 18,
          paddingBottom: 35,
        }}
        showsVerticalScrollIndicator={false}
      >
        <PageTitle
          title="Akun Saya"
          subtitle="Kelola informasi akun MJB Court."
        />

        {/* PROFIL */}
        <View
          style={[
            styles.card,
            {
              alignItems: "center",
              padding: 24,
            },
          ]}
        >
          <Pressable
            onPress={pickProfilePhoto}
            disabled={uploadingPhoto}
            style={{
              width: 104,
              height: 104,
              borderRadius: 52,
              backgroundColor: C.mint,
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
              borderWidth: 3,
              borderColor: "#FFFFFF",
            }}
          >
            {(previewImage || getImageUrl(profileImage)) ? (
              <Image
                source={{
                  uri:
                    previewImage ||
                    getImageUrl(profileImage) ||
                    "",
                }}
                style={{
                  width: "100%",
                  height: "100%",
                }}
              />
            ) : (
              <Text style={{ fontSize: 42 }}>👤</Text>
            )}
          </Pressable>

          <Text
            style={{
              color: C.dark,
              fontWeight: "800",
              fontSize: 17,
              marginTop: 12,
            }}
          >
            {user?.name}
          </Text>

          <Text
            style={{
              color: C.muted,
              fontSize: 13,
              marginTop: 4,
            }}
          >
            {user?.email}
          </Text>

          <Pressable
            onPress={pickProfilePhoto}
            disabled={uploadingPhoto}
            style={{
              marginTop: 14,
              paddingVertical: 9,
              paddingHorizontal: 16,
              borderRadius: 20,
              backgroundColor: C.mint,
            }}
          >
            <Text
              style={{
                color: C.dark,
                fontWeight: "700",
                fontSize: 12,
              }}
            >
              Pilih Foto Profil
            </Text>
          </Pressable>

          {previewImage && (
            <View style={{ width: "100%", marginTop: 12 }}>
              <Text
                style={{
                  color: C.muted,
                  fontSize: 12,
                  textAlign: "center",
                  marginBottom: 10,
                }}
              >
                Preview foto profil baru
              </Text>

              <Button
                title={
                  uploadingPhoto
                    ? "Mengunggah..."
                    : "Simpan Foto Profil"
                }
                onPress={uploadPhoto}
                disabled={uploadingPhoto}
              />

              <Pressable
                onPress={() => setPreviewImage(null)}
                style={{ padding: 12 }}
              >
                <Text
                  style={{
                    color: C.muted,
                    textAlign: "center",
                    fontWeight: "600",
                  }}
                >
                  Batal
                </Text>
              </Pressable>
            </View>
          )}

          {uploadingPhoto && (
            <ActivityIndicator
              color={C.dark}
              style={{ marginTop: 10 }}
            />
          )}
        </View>

        {/* INFORMASI PRIBADI */}
        <Text
          style={{
            fontSize: 16,
            fontWeight: "900",
            color: C.dark,
            marginTop: 24,
            marginBottom: 12,
          }}
        >
          Informasi Pribadi
        </Text>

        <FieldInput
          label="Nama lengkap"
          value={name}
          onChangeText={setName}
        />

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

        {hasProfileChanges && (
          <View style={{ marginTop: 8 }}>
            <Button
              title={busy ? "Menyimpan..." : "Simpan Perubahan"}
              onPress={save}
              disabled={busy}
            />
          </View>
        )}

        {/* KEAMANAN AKUN */}
        <Text
          style={{
            fontSize: 16,
            fontWeight: "900",
            color: C.dark,
            marginTop: 28,
            marginBottom: 12,
          }}
        >
          Keamanan Akun
        </Text>

        <View style={styles.card}>
          <Pressable
            onPress={() => setShowPasswordForm(!showPasswordForm)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              padding: 16,
            }}
          >
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                backgroundColor: C.mint,
                alignItems: "center",
                justifyContent: "center",
                marginRight: 12,
              }}
            >
              <Text style={{ fontSize: 20 }}>🔒</Text>
            </View>

            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontWeight: "800",
                  color: C.dark,
                  fontSize: 14,
                }}
              >
                Ubah Password
              </Text>

              <Text
                style={{
                  fontSize: 12,
                  color: C.muted,
                  marginTop: 3,
                }}
              >
                Perbarui password untuk keamanan akun.
              </Text>
            </View>

            <Text
              style={{
                fontSize: 18,
                color: C.muted,
              }}
            >
              {showPasswordForm ? "⌃" : "⌄"}
            </Text>
          </Pressable>

          {showPasswordForm && (
            <View
              style={{
                paddingHorizontal: 16,
                paddingBottom: 16,
              }}
            >
              <View
                style={{
                  height: 1,
                  backgroundColor: "#E5E7EB",
                  marginBottom: 16,
                }}
              />

              <FieldInput
                label="Password saat ini"
                value={currentPassword}
                onChangeText={setCurrentPassword}
                secureTextEntry={!showCurrentPassword}
              />

              <Pressable
                onPress={() =>
                  setShowCurrentPassword(!showCurrentPassword)
                }
                style={{
                  alignSelf: "flex-end",
                  paddingVertical: 6,
                  marginTop: -8,
                  marginBottom: 8,
                }}
              >
                <Text style={{ color: C.dark, fontSize: 12 }}>
                  {showCurrentPassword
                    ? "Sembunyikan password"
                    : "Lihat password"}
                </Text>
              </Pressable>

              <FieldInput
                label="Password baru (minimal 8 karakter)"
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry={!showNewPassword}
              />

              <Pressable
                onPress={() =>
                  setShowNewPassword(!showNewPassword)
                }
                style={{
                  alignSelf: "flex-end",
                  paddingVertical: 6,
                  marginTop: -8,
                  marginBottom: 12,
                }}
              >
                <Text style={{ color: C.dark, fontSize: 12 }}>
                  {showNewPassword
                    ? "Sembunyikan password"
                    : "Lihat password"}
                </Text>
              </Pressable>

              <Button
                title={
                  busy ? "Memproses..." : "Simpan Password Baru"
                }
                onPress={changePassword}
                disabled={busy}
              />
            </View>
          )}
        </View>

        {/* LOGOUT */}
        <View style={{ marginTop: 28 }}>
          <Button
            title="Logout"
            secondary
            onPress={() =>
              Alert.alert(
                "Keluar dari akun?",
                "Kamu perlu login kembali untuk memesan lapangan.",
                [
                  {
                    text: "Batal",
                    style: "cancel",
                  },
                  {
                    text: "Logout",
                    style: "destructive",
                    onPress: logout,
                  },
                ]
              )
            }
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
