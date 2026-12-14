import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { api, errorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { Price } from "../types/futsal";
import { Button, C, PageTitle, styles } from "../components/ui";
export default function CheckoutScreen({ route, navigation }: any) {
  const { field, date, start, duration, end } = route.params;
  const { user } = useAuth();
  const [prices, setPrices] = useState<Price[]>([]);
  const [priceError, setPriceError] = useState("");
  const [method, setMethod] = useState("Transfer Bank");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api.prices
      .list()
      .then(setPrices)
      .catch((e) => setPriceError(errorMessage(e)));
  }, []);
  const estimate = useMemo(() => {
    if (!prices.length) return null;
    const day = new Date(date + "T00:00:00").getDay();
    const period = day === 0 || day === 6 ? "Weekend" : "Weekday";
    const ranges = prices.filter(
      (p) =>
        p.field_id === field.id &&
        (p.period === period || p.period === "Semua Hari"),
    );
    let total = 0;
    const toMin = (v: string) => {
      const [h, m] = v.split(":").map(Number);
      return h * 60 + m;
    };
    for (let minute = toMin(start); minute < toMin(end); minute++) {
      const candidates = ranges.filter(
        (p) => minute >= toMin(p.start_time) && minute < toMin(p.end_time),
      );
      if (!candidates.length) return null;
      const chosen =
        candidates.find((p) => p.period === period) || candidates[0];
      total += Number(chosen.price) / 60;
    }
    return Math.round(total);
  }, [prices, date, field.id, start, end]);
  const submit = async () => {
    if (!user?.phone)
      return Alert.alert(
        "Nomor telepon belum tersedia",
        "Lengkapi nomor telepon pada halaman profil terlebih dahulu.",
      );
    setBusy(true);
    try {
      const booking = await api.bookings.create({
        phone: user.phone,
        field_id: field.id,
        booking_date: date,
        start_time: start,
        end_time: end,
        payment_method: method,
      });
      if (method === "Transfer Bank")
        navigation.replace("Payment", { booking });
      else {
        Alert.alert(
          "Booking berhasil",
          "Pemesanan tersimpan. Silakan lihat statusnya di My Book.",
        );
        navigation.navigate("Main", { screen: "My Book" });
      }
    } catch (e) {
      Alert.alert("Checkout gagal", errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const row = (a: string, b: string) => (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderColor: C.line,
      }}
    >
      <Text style={{ color: C.muted }}>{a}</Text>
      <Text
        style={{
          color: C.dark,
          fontWeight: "800",
          flexShrink: 1,
          textAlign: "right",
        }}
      >
        {b}
      </Text>
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 18 }}>
        <PageTitle
          title="Checkout"
          subtitle="Periksa kembali detail pemesanan sebelum melanjutkan."
        />
        <View style={styles.card}>
          {row("Lapangan", field.name)}
          {row(
            "Tanggal",
            new Date(date + "T00:00:00").toLocaleDateString("id-ID", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            }),
          )}
          {row("Jam", `${start} - ${end}`)}
          {row("Durasi", `${duration} jam`)}
          {row(
            "Estimasi harga",
            estimate === null
              ? "Tarif tidak tersedia"
              : `Rp ${estimate.toLocaleString("id-ID")}`,
          )}
          <Text
            style={{
              fontSize: 11,
              color: priceError ? C.red : C.muted,
              marginTop: 8,
            }}
          >
            {priceError ||
              "Total final dihitung dan divalidasi kembali oleh server berdasarkan tarif yang berlaku."}
          </Text>
        </View>
        <Text
          style={{
            fontWeight: "900",
            color: C.dark,
            fontSize: 16,
            marginBottom: 10,
          }}
        >
          Metode pembayaran
        </Text>
        {["Transfer Bank", "Bayar di Tempat"].map((m) => (
          <TouchableOpacity
            key={m}
            onPress={() => setMethod(m)}
            style={[
              styles.card,
              {
                flexDirection: "row",
                alignItems: "center",
                borderColor: method === m ? C.green : C.line,
                borderWidth: method === m ? 2 : 1,
              },
            ]}
          >
            <View
              style={{
                width: 22,
                height: 22,
                borderRadius: 11,
                borderWidth: 2,
                borderColor: method === m ? C.green : C.muted,
                alignItems: "center",
                justifyContent: "center",
                marginRight: 12,
              }}
            >
              {method === m && (
                <View
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 6,
                    backgroundColor: C.green,
                  }}
                />
              )}
            </View>
            <View>
              <Text style={{ fontWeight: "900", color: C.dark }}>{m}</Text>
              <Text style={{ fontSize: 12, color: C.muted, marginTop: 3 }}>
                {m === "Transfer Bank"
                  ? "Bayar dan unggah bukti dalam 10 menit."
                  : "Bayar langsung kepada petugas di lokasi."}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
        <Button
          title={busy ? "Menyimpan..." : "Konfirmasi Checkout"}
          onPress={submit}
          disabled={busy || estimate === null || !!priceError}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
