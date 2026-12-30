import React, { useState } from "react";
import { Alert, SafeAreaView, ScrollView, Text, View } from "react-native";
import { api, errorMessage } from "../api/client";
import type { Booking } from "../types/futsal";
import { Button, C, PageTitle, styles } from "../components/ui";
import { useAutoRefresh } from "../hooks/useAutoRefresh";

export default function DetailMyBookScreen({ route, navigation }: any) {
  const [booking, setBooking] = useState<Booking>(route.params.booking);
  const [busy, setBusy] = useState(false);

  // Ambil data terbaru dari server
  const load = async () => {
    const list = await api.bookings.mine();
    const latest = list.find((item) => item.id === booking.id);
    if (latest) setBooking(latest);
  };
  useAutoRefresh(load);

  const start = new Date(
    `${booking.booking_date}T${booking.start_time}:00`,
  ).getTime();
  const canCancel =
    start - Date.now() > 60 * 60 * 1000 &&
    booking.status !== "Dibatalkan" &&
    booking.status !== "Selesai";
  const cancel = () =>
    Alert.alert(
      "Batalkan pemesanan?",
      "Pemesanan akan dibatalkan jika masih memenuhi batas waktu.",
      [
        { text: "Kembali", style: "cancel" },
        {
          text: "Ya, batalkan",
          style: "destructive",
          onPress: async () => {
            setBusy(true);
            try {
              await api.bookings.cancel(booking.id);
              Alert.alert("Berhasil", "Pemesanan dibatalkan.");
              navigation.goBack();
            } catch (e) {
              Alert.alert("Tidak dapat membatalkan", errorMessage(e));
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  const row = (a: string, b: string) => (
    <View
      style={{
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderColor: C.line,
        flexDirection: "row",
        justifyContent: "space-between",
      }}
    >
      <Text style={{ color: C.muted }}>{a}</Text>
      <Text
        style={{
          fontWeight: "800",
          color: C.dark,
          textAlign: "right",
          flexShrink: 1,
        }}
      >
        {b}
      </Text>
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 18 }}>
        <PageTitle title="Detail Booking" subtitle={booking.booking_code} />
        <View style={styles.card}>
          {row("Lapangan", booking.field_name)}
          {row("Kode booking", booking.booking_code)}
          {row("Tanggal", booking.booking_date)}
          {row("Jam", `${booking.start_time} - ${booking.end_time}`)}
          {row(
            "Total biaya",
            `Rp ${Number(booking.total_amount).toLocaleString("id-ID")}`,
          )}
          {row("Metode pembayaran", booking.payment_method || "Transfer Bank")}
          {row("Status booking", booking.status)}
          {row("Status pembayaran", booking.payment_status)}
          {booking.payment_expired
            ? row("Status pembayaran", "Kedaluwarsa")
            : null}
          {booking.has_proof
            ? row("Bukti pembayaran", "Sudah dikirim · Menunggu verifikasi")
            : null}
          {booking.rejection_reason
            ? row("Alasan penolakan", booking.rejection_reason)
            : null}
          {booking.refund_status
            ? row("Status refund", booking.refund_status)
            : null}
          {booking.refund_requested_at
            ? row("Waktu pengajuan refund", booking.refund_requested_at)
            : null}
          {booking.refund_completed_at
            ? row("Waktu refund selesai", booking.refund_completed_at)
            : null}
          {booking.refund_amount
            ? row(
                "Nominal refund",
                `Rp ${Number(booking.refund_amount).toLocaleString("id-ID")}`,
              )
            : null}
        </View>
        {booking.status === "Menunggu" &&
          booking.payment_method === "Transfer Bank" && (
            <Button
              title={busy ? "Memproses..." : "Batalkan Pemesanan"}
              secondary
              onPress={cancel}
              disabled={busy}
            />
          )}
        <Text
          style={{
            color: C.muted,
            fontSize: 12,
            lineHeight: 18,
            marginTop: 14,
          }}
        >
          Pembatalan hanya dapat dilakukan lebih dari satu jam sebelum jadwal
          dimulai. Refund untuk booking yang sudah lunas perlu diproses dan
          dikonfirmasi oleh petugas.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}