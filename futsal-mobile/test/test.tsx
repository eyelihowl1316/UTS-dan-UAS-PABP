import React, { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Image,
  RefreshControl,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { api, errorMessage } from "../src/api/client";
import type { Field } from "../src/types/futsal";
import { C, Loading, styles } from "../src/components/ui";
export default function TestFieldList({ navigation }: { navigation: any }) {
  const [fields, setFields] = useState<Field[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      setError("");
      setFields(await api.fields.list());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  const data = fields.filter(
    (f) =>
      f.name.toLowerCase().includes(query.toLowerCase()) ||
      f.surface_type.toLowerCase().includes(query.toLowerCase()),
  );
  if (loading) return <Loading />;
  return (
    <View style={{ flex: 1 }}>
      <TextInput
        placeholder="Cari nama atau jenis lapangan..."
        value={query}
        onChangeText={setQuery}
        style={[styles.input, { marginBottom: 14 }]}
      />
      {error ? (
        <TouchableOpacity onPress={load}>
          <Text style={{ color: C.red, marginBottom: 12 }}>
            {error} · Ketuk untuk mencoba lagi
          </Text>
        </TouchableOpacity>
      ) : null}
      <FlatList
        data={data}
        keyExtractor={(i) => String(i.id)}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={C.green}
          />
        }
        ListEmptyComponent={
          <Text style={{ color: C.muted, textAlign: "center", marginTop: 35 }}>
            Belum ada lapangan yang tersedia.
          </Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => navigation.navigate("FieldDetail", { field: item })}
            style={styles.card}
          >
            <Image
              source={require("../assets/Lapangan.png")}
              resizeMode="cover"
              style={{
                height: 140,
                width: "100%",
                borderRadius: 13,
                marginBottom: 13,
              }}
            />
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: 17, fontWeight: "900", color: C.dark }}>
                {item.name}
              </Text>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "800",
                  color: item.status === "Aktif" ? C.green : C.red,
                }}
              >
                {item.status}
              </Text>
            </View>
            <Text style={{ color: C.muted, marginTop: 5 }}>
              {item.surface_type} · {item.capacity}
            </Text>
            <Text
              style={{
                fontSize: 16,
                color: C.green,
                fontWeight: "900",
                marginTop: 10,
              }}
            >
              Rp {Number(item.hourly_rate).toLocaleString("id-ID")}{" "}
              <Text style={{ fontSize: 11, color: C.muted, fontWeight: "500" }}>
                / jam
              </Text>
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
