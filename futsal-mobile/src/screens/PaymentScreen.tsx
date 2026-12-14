import React, { useEffect, useState } from "react";
import {
  Alert,
  Image,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { api, errorMessage } from "../api/client";
import type { BankAccount } from "../types/futsal";
import { Button, C, PageTitle, styles } from "../components/ui";
export default function PaymentScreen({ route, navigation }: any) {
  const { booking } = route.params;
  const [proof, setProof] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(600);
  const [clockAnchor, setClockAnchor] = useState<{
    server: number;
    mono: number;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [selectedBankId, setSelectedBankId] = useState<number | null>(null);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  useEffect(() => {
    api.payments
      .banks()
      .then(setBanks)
      .catch(() => setBanks([]));
  }, []);
  useEffect(() => {
    let active = true;
    api
      .time()
      .then(({ server_time }) => {
        if (active)
          setClockAnchor({
            server: new Date(server_time).getTime(),
            mono: performance.now(),
          });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const expiry = booking.expires_at
      ? new Date(booking.expires_at).getTime()
      : Date.now() + 600000;
    const tick = () => {
      const now = clockAnchor
        ? clockAnchor.server + (performance.now() - clockAnchor.mono)
        : Date.now();
      setRemaining(Math.max(0, Math.floor((expiry - now) / 1000)));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [booking.expires_at, clockAnchor]);
  const choose = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted)
      return Alert.alert(
        "Izin diperlukan",
        "Izinkan akses galeri untuk memilih bukti transfer.",
      );
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.55,
      base64: true,
    });
    if (!r.canceled && r.assets[0].base64)
      setProof(`data:image/jpeg;base64,${r.assets[0].base64}`);
  };
  const submit = async () => {
    if (!proof)
      return Alert.alert(
        "Bukti belum dipilih",
        "Pilih foto bukti transfer terlebih dahulu.",
      );
    setBusy(true);
    try {
      if (!selectedBankId)
        return Alert.alert(
          "Pilih rekening",
          "Pilih rekening tujuan transfer terlebih dahulu.",
        );
      await api.payments.submitProof(booking.id, proof, selectedBankId);
      Alert.alert(
        "Bukti terkirim",
        "Bukti pembayaran menunggu verifikasi petugas.",
        [
          {
            text: "Lihat My Book",
            onPress: () => navigation.navigate("Main", { screen: "My Book" }),
          },
        ],
      );
    } catch (e) {
      Alert.alert("Gagal mengirim bukti", errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const fmt = `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 18 }}>
        <PageTitle
          title="Pembayaran"
          subtitle="Selesaikan transfer dan kirim bukti sebelum batas waktu."
        />
        <View
          style={[
            styles.card,
            { backgroundColor: C.dark, alignItems: "center" },
          ]}
        >
          <Text style={{ color: "#D6E8DC", fontWeight: "700" }}>
            SISA WAKTU PEMBAYARAN
          </Text>
          <Text
            style={{
              fontSize: 38,
              color: "white",
              fontWeight: "900",
              marginVertical: 8,
            }}
          >
            {fmt}
          </Text>
          <Text style={{ color: "#D6E8DC" }}>
            Booking {booking.booking_code}
          </Text>
        </View>
        {remaining === 0 && (
          <Text style={{ color: C.red, fontWeight: "800", marginBottom: 12 }}>
            Waktu pembayaran habis. Server akan menolak bukti yang terlambat.
          </Text>
        )}
        <View style={styles.card}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "900",
              color: C.dark,
              marginBottom: 12,
            }}
          >
            Informasi transfer
          </Text>
          {banks.length ? (
            banks.map((b) => (
              <TouchableOpacity
                key={b.id}
                onPress={() => setSelectedBankId(b.id)}
                style={{
                  padding: 12,
                  backgroundColor: selectedBankId === b.id ? C.mint : "white",
                  borderRadius: 12,
                  marginBottom: 8,
                  borderWidth: 1,
                  borderColor: selectedBankId === b.id ? C.green : C.line,
                }}
              >
                <Text style={{ fontWeight: "900", color: C.green }}>
                  {b.bank_name}
                </Text>
                <Text
                  style={{
                    fontWeight: "900",
                    fontSize: 18,
                    color: C.dark,
                    marginTop: 4,
                  }}
                >
                  {b.account_number}
                </Text>
                <Text style={{ color: C.muted, fontSize: 12 }}>
                  a.n. {b.account_holder}
                </Text>
                {selectedBankId === b.id && (
                  <Text
                    style={{
                      color: C.green,
                      fontSize: 11,
                      fontWeight: "900",
                      marginTop: 5,
                    }}
                  >
                    REKENING DIPILIH
                  </Text>
                )}
              </TouchableOpacity>
            ))
          ) : (
            <Text style={{ color: C.muted, lineHeight: 22 }}>
              Belum ada rekening yang didaftarkan. Hubungi petugas MJB Court
              untuk memperoleh nomor rekening resmi sebelum transfer.
            </Text>
          )}
          <View
            style={{
              backgroundColor: C.mint,
              padding: 13,
              borderRadius: 12,
              marginTop: 12,
            }}
          >
            <Text style={{ fontWeight: "900", color: C.green }}>
              Total pembayaran
            </Text>
            <Text
              style={{
                fontWeight: "900",
                fontSize: 22,
                color: C.dark,
                marginTop: 4,
              }}
            >
              Rp {Number(booking.total_amount).toLocaleString("id-ID")}
            </Text>
          </View>
        </View>
        <View style={styles.card}>
          {booking.rejection_reason && (
            <Text style={{ color: C.red, marginBottom: 10 }}>
              Bukti sebelumnya ditolak: {booking.rejection_reason}
            </Text>
          )}
          <Text
            style={{
              fontWeight: "900",
              color: C.dark,
              fontSize: 16,
              marginBottom: 8,
            }}
          >
            Unggah bukti pembayaran
          </Text>
          <Button
            title="Pilih Foto dari Galeri"
            secondary
            onPress={choose}
            disabled={remaining === 0}
          />
          {proof && (
            <Image
              source={{ uri: proof }}
              style={{
                width: "100%",
                height: 190,
                borderRadius: 12,
                marginTop: 14,
              }}
            />
          )}
          <Button
            title={busy ? "Mengirim..." : "Kirim Bukti Pembayaran"}
            onPress={submit}
            disabled={busy || remaining === 0 || !proof || !selectedBankId}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
