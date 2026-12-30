import React from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { C } from "./src/components/ui";
import WelcomeScreen from "./src/screens/WelcomeScreen";
import LoginScreen from "./src/screens/LoginScreen";
import RegisterScreen from "./src/screens/RegisterScreen";
import ForgotPasswordScreen from "./src/screens/ForgotPassword";
import HomeScreen from "./src/screens/HomeScreen";
import DetailHomeScreen from "./src/screens/DetailHomeScreen";
import CheckoutScreen from "./src/screens/CheckoutScreen";
import PaymentScreen from "./src/screens/PaymentScreen";
import MyBookScreen from "./src/screens/MyBookScreen";
import DetailMyBookScreen from "./src/screens/DetailMyBookScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();
function MainTabs() {
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: C.green,
        tabBarInactiveTintColor: "#87938C",
        tabBarStyle: {
          height: 62,
          paddingBottom: 8,
          paddingTop: 7,
          borderTopColor: "#E5ECE7",
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
        tabBarIcon: ({ color, size }) => {
          const icons: any = {
            Home: "home-outline",
            "My Book": "calendar-outline",
            Profile: "person-circle-outline",
          };
          return (
            <Ionicons
              name={icons[route.name] || "ellipse-outline"}
              size={size}
              color={color}
            />
          );
        },
      })}
    >
      <Tabs.Screen name="Home" component={HomeScreen} />
      <Tabs.Screen name="My Book" component={MyBookScreen} />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}

function Navigator() {
  const { user, loading, showLogin } = useAuth();

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: C.bg,
        }}
      >
        <ActivityIndicator size="large" color={C.green} />
        <Text style={{ color: C.muted, marginTop: 10 }}>Memuat akun...</Text>
      </View>
    );
  }

  const initialRoute = user ? "Main" : showLogin ? "Login" : "Welcome";

  return (
    <NavigationContainer>
      <Stack.Navigator
        key={user ? "authenticated" : showLogin ? "logged-out" : "guest"}
        initialRouteName={initialRoute}
        screenOptions={{
          headerTintColor: C.dark,
          headerTitleStyle: { fontWeight: "800" },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: C.bg },
        }}
      >
        {user ? (
          <>
            <Stack.Screen
              name="Main"
              component={MainTabs}
              options={{ headerShown: false }}
            />

            <Stack.Screen
              name="FieldDetail"
              component={DetailHomeScreen}
              options={{ title: "Detail Lapangan" }}
            />

            <Stack.Screen
              name="Checkout"
              component={CheckoutScreen}
              options={{ title: "Checkout" }}
            />

            <Stack.Screen
              name="Payment"
              component={PaymentScreen}
              options={{ title: "Pembayaran" }}
            />

            <Stack.Screen
              name="BookingDetail"
              component={DetailMyBookScreen}
              options={{ title: "Detail Pemesanan" }}
            />
          </>
        ) : (
          <>
            <Stack.Screen
              name="Welcome"
              component={WelcomeScreen}
              options={{ headerShown: false }}
            />

            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{ title: "Login" }}
            />

            <Stack.Screen
              name="Register"
              component={RegisterScreen}
              options={{ title: "Register" }}
            />
            <Stack.Screen
              name="ForgotPassword"
              component={ForgotPasswordScreen}
              options={{ title: "Lupa Password" }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Navigator />
    </AuthProvider>
  );
}
