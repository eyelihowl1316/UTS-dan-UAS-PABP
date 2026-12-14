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
import type { Availability, Field } from "../types/futsal";
import { Button, C, Loading, PageTitle, styles } from "../components/ui";
const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const add = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
const plus = (time: string, h: number) => {
  const [a, b] = time.split(":").map(Number);
  const m = a * 60 + b + h * 60;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
export default function DetailHomeScreen({ route, navigation }: any) {
  const field: Field = route.params.field;
  const [date, setDate] = useState(dateKey(new Date()));
  const [duration, setDuration] = useState(1);
  const [start, setStart] = useState("");
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [busy, setBusy] = useState(true);
  const [err, setErr] = useState("");
  useEffect(() => {
    let active = true;
    setBusy(true);
    setStart("");
    api.bookings
      .availability(field.id, date)
      .then((v) => {
        if (active) {
          setAvailability(v);
          setErr("");
        }
      })
      .catch((e) => {
        if (active) setErr(errorMessage(e));
      })
      .finally(() => active && setBusy(false));
    return () => {
      active = false;
    };
  }, [field.id, date]);
  const slots = useMemo(() => {
    if (
      !availability?.is_open ||
      !availability.open_time ||
      !availability.close_time
    )
      return [];
    const out: string[] = [];
    for (
      let t = availability.open_time;
      plus(t, 1) <= availability.close_time;
      t = plus(t, 1)
    ) {
      const end = plus(t, duration);
      if (end > availability.close_time) continue;
      if (availability.booked.some((b) => t < b.end_time && end > b.start_time))
        continue;
      if (
        date === dateKey(new Date()) &&
        t <=
          `${String(new Date().getHours()).padStart(2, "0")}:${String(new Date().getMinutes()).padStart(2, "0")}`
      )
        continue;
      out.push(t);
    }
    return out;
  }, [availability, duration, date]);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 30 }}>
        <PageTitle
          title={field.name}
          subtitle={`${field.surface_type} · ${field.capacity}`}
        />
        <View
          style={[
            styles.card,
            { backgroundColor: C.mint, alignItems: "center", padding: 28 },
          ]}
        >
          <Text style={{ fontSize: 56 }}>⚽</Text>
          <Text style={{ color: C.green, fontWeight: "900" }}>MJB COURT</Text>
          <Text
            style={{
              color: C.dark,
              fontWeight: "900",
              fontSize: 18,
              marginTop: 12,
            }}
          >
            Rp {field.hourly_rate.toLocaleString("id-ID")} / jam
          </Text>
        </View>
        <Text
          style={{
            fontWeight: "900",
            color: C.dark,
            fontSize: 16,
            marginVertical: 12,
          }}
        >
          Pilih tanggal
        </Text>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {[0, 1, 2].map((n) => {
            const d = add(new Date(), n);
            const k = dateKey(d);
            return (
              <TouchableOpacity
                key={k}
                onPress={() => setDate(k)}
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: date === k ? C.green : "white",
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: date === k ? C.green : C.line,
                }}
              >
                <Text
                  style={{
                    color: date === k ? "white" : C.dark,
                    fontWeight: "800",
                  }}
                >
                  {["Hari ini", "Besok", "Lusa"][n]}
                </Text>
                <Text
                  style={{
                    color: date === k ? "white" : C.muted,
                    fontSize: 11,
                    marginTop: 4,
                  }}
                >
                  {d.toLocaleDateString("id-ID", {
                    day: "2-digit",
                    month: "short",
                  })}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Text
          style={{
            fontWeight: "900",
            color: C.dark,
            fontSize: 16,
            marginTop: 20,
            marginBottom: 10,
          }}
        >
          Durasi sewa
        </Text>
        <View style={{ flexDirection: "row", gap: 9 }}>
          {[1, 2, 3].map((n) => (
            <TouchableOpacity
              key={n}
              onPress={() => {
                setDuration(n);
                setStart("");
              }}
              style={{
                padding: 12,
                paddingHorizontal: 20,
                borderRadius: 11,
                backgroundColor: duration === n ? C.green : "white",
                borderWidth: 1,
                borderColor: duration === n ? C.green : C.line,
              }}
            >
              <Text
                style={{
                  fontWeight: "800",
                  color: duration === n ? "white" : C.dark,
                }}
              >
                {n} jam
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text
          style={{
            fontWeight: "900",
            color: C.dark,
            fontSize: 16,
            marginTop: 20,
            marginBottom: 10,
          }}
        >
          Pilih jam mulai
        </Text>
        {busy ? (
          <Loading />
        ) : err ? (
          <Text style={{ color: C.red }}>{err}</Text>
        ) : !availability?.is_open ? (
          <Text style={{ color: C.red }}>
            Lapangan sedang tidak tersedia pada tanggal ini.
          </Text>
        ) : (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {slots.map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setStart(t)}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  backgroundColor: start === t ? C.green : "white",
                  borderWidth: 1,
                  borderColor: start === t ? C.green : C.line,
                }}
              >
                <Text
                  style={{
                    color: start === t ? "white" : C.dark,
                    fontWeight: "800",
                  }}
                >
                  {t} - {plus(t, duration)}
                </Text>
              </TouchableOpacity>
            ))}
            {!slots.length && (
              <Text style={{ color: C.muted }}>
                Tidak ada jam tersedia untuk durasi ini.
              </Text>
            )}
          </View>
        )}
        <View style={{ marginTop: 20 }}>
          <Button
            title="Lanjut ke Checkout"
            disabled={!start || busy}
            onPress={() =>
              navigation.navigate("Checkout", {
                field,
                date,
                start,
                duration,
                end: plus(start, duration),
              })
            }
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
