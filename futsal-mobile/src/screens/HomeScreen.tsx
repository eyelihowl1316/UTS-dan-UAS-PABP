import React from "react";
import { SafeAreaView, Text, View } from "react-native";
import TestFieldList from "../../test/test";
import { C } from "../components/ui";
import { useAuth } from "../context/AuthContext";
export default function HomeScreen({ navigation }: any) {
  const { user } = useAuth();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, padding: 18 }}>
      <View style={{ marginBottom: 18 }}>
        <Text style={{ color: C.muted, fontSize: 12, fontWeight: "700" }}>
          MJB COURT · PELANGGAN
        </Text>
        <Text
          style={{
            fontSize: 24,
            fontWeight: "900",
            color: C.dark,
            marginTop: 4,
          }}
        >
          Halo, {user?.name?.split(" ")[0] || "Teman"} 👋
        </Text>
        <Text style={{ color: C.muted, marginTop: 4 }}>
          Pilih lapangan dan temukan jadwal bermainmu.
        </Text>
      </View>
      <TestFieldList navigation={navigation} />
    </SafeAreaView>
  );
}
