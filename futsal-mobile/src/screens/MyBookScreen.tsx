import React, { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  RefreshControl,
  SafeAreaView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { api, errorMessage } from "../api/client";
import type { Booking } from "../types/futsal";
import { C, Loading, PageTitle, styles } from "../components/ui";


const label = (b: Booking) =>
  b.refund_status ||
  (b.status === "Dibatalkan"
    ? "Dibatalkan"
    : b.payment_expired
      ? "Kedaluwarsa"
      : b.rejection_reason
        ? "Ditolak"
        : b.status === "Dikonfirmasi"
          ? "Dikonfirmasi"
          : b.has_proof && b.payment_status === "Menunggu"
            ? "Menunggu Verifikasi"
            : b.payment_status === "Lunas"
              ? new Date(`${b.booking_date}T${b.end_time}:00`).getTime() <
                Date.now()
                ? "Selesai"
                : "Berhasil"
              : b.status === "Menunggu"
                ? "Menunggu Pembayaran"
                : b.status);

const color = (s: string) =>
  s === "Berhasil" || s === "Selesai" || s === "Dikonfirmasi"
    ? C.green
    : s === "Dibatalkan" || s === "Kedaluwarsa" || s === "Ditolak"
      ? C.red
      : C.orange;
export default function MyBookScreen({ navigation }: any) {
  const [data, setData] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const load = useCallback(async () => {
    try {
      setErr("");
      setData(await api.bookings.mine());
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  useEffect(() => {
    const unsub = navigation.addListener("focus", load);
    load();
    return unsub;
  }, [navigation, load]);
  if (loading) return <Loading />;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, padding: 18 }}>
      <PageTitle title="My Book" subtitle="Riwayat pemesanan lapanganmu." />
      <FlatList
        data={data}
        keyExtractor={(x) => String(x.id)}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
        ListEmptyComponent={
          <Text style={{ textAlign: "center", color: C.muted, marginTop: 40 }}>
            Belum ada riwayat pemesanan.
          </Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() =>
              navigation.navigate("BookingDetail", { booking: item })
            }
            style={styles.card}
          >
            <View
              style={{ flexDirection: "row", justifyContent: "space-between" }}
            >
              <Text style={{ fontWeight: "900", fontSize: 16, color: C.dark }}>
                {item.field_name}
              </Text>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "900",
                  color: color(label(item)),
                }}
              >
                {label(item)}
              </Text>
            </View>
            <Text style={{ color: C.muted, marginTop: 7 }}>
              {item.booking_code}
            </Text>
            <Text style={{ color: C.muted, marginTop: 4 }}>
              {new Date(item.booking_date + "T00:00:00").toLocaleDateString(
                "id-ID",
                { day: "numeric", month: "long", year: "numeric" },
              )}{" "}
              · {item.start_time}–{item.end_time}
            </Text>
            <Text
              style={{
                fontWeight: "900",
                fontSize: 15,
                color: C.green,
                marginTop: 10,
              }}
            >
              Rp {Number(item.total_amount).toLocaleString("id-ID")}
            </Text>
            <Text style={{ color: C.muted, fontSize: 11, marginTop: 5 }}>
              Status pembayaran:{" "}
              {item.status === "Dibatalkan" && item.payment_status !== "Lunas"
                ? "Tidak berlaku (booking dibatalkan)"
                : item.has_proof && item.payment_status === "Menunggu"
                  ? "Menunggu Verifikasi"
                  : item.payment_status}
              {item.refund_status ? ` · ${item.refund_status}` : ""}
            </Text>
          </TouchableOpacity>
        )}
      />
      {err ? <Text style={{ color: C.red }}>{err}</Text> : null}
    </SafeAreaView>
  );
}
