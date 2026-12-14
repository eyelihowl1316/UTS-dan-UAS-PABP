import React from "react";
import { Image, SafeAreaView, Text, View } from "react-native";
import { Button, C } from "../components/ui";
export default function WelcomeScreen({ navigation }: any) {
  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: C.dark,
        justifyContent: "center",
        padding: 26,
      }}
    >
      <View style={{ alignItems: "center", marginBottom: 55 }}>
        <View
          style={{
            width: 120,
            height: 120,
            borderRadius: 28,
            backgroundColor: "#FFFFFF",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          <Image
            source={require("../../assets/MJBCourt Logo.png")}
            resizeMode="contain"
            style={{ width: 112, height: 112 }}
          />
        </View>
        <Text
          style={{
            fontSize: 35,
            fontWeight: "900",
            color: "white",
            marginTop: 22,
          }}
        >
          MJB<Text style={{ color: "#86D5A8" }}>Court</Text>
        </Text>
        <Text
          style={{
            color: "#D0E3D7",
            letterSpacing: 3,
            fontSize: 11,
            fontWeight: "800",
            marginTop: 4,
          }}
        >
          SPORTS MANAGEMENT
        </Text>
        <Text
          style={{
            color: "#D0E3D7",
            textAlign: "center",
            lineHeight: 23,
            marginTop: 22,
          }}
        >
          Pesan lapangan futsal dengan mudah. Pilih jadwal, lakukan pembayaran,
          dan pantau booking langsung dari ponselmu.
        </Text>
      </View>
      <Button
        title="Masuk ke Akun"
        onPress={() => navigation.navigate("Login")}
      />
      <Button
        title="Buat Akun Baru"
        secondary
        onPress={() => navigation.navigate("Register")}
      />
    </SafeAreaView>
  );
}
