import axios, { AxiosError } from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  ApiResult,
  AuthUser,
  Field,
  Booking,
  Availability,
  Price,
  Payment,
  BankAccount,
} from "../types/futsal";

// Android emulator: gunakan 10.0.2.2. HP fisik: ganti dengan IPv4 komputer di jaringan Wi-Fi yang sama.
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL || "http://192.168.100.116:3000";
export const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: { "Content-Type": "application/json" },
});
client.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
client.interceptors.response.use(
  (r) => r,
  async (error: AxiosError<any>) => {
    if (
      error.response?.status === 401 &&
      !String(error.config?.url || "").includes("/api/auth/")
    )
      await AsyncStorage.multiRemove(["token", "user"]);
    return Promise.reject(error);
  },
);
async function request<T>(
  promise: Promise<{ data: ApiResult<T> }>,
): Promise<T> {
  try {
    const { data } = await promise;
    if (!data.success)
      throw new Error(data.error || data.message || "Permintaan gagal");
    return data.data;
  } catch (e: any) {
    throw new Error(
      e.response?.data?.error ||
        e.response?.data?.message ||
        e.message ||
        "Tidak dapat terhubung ke server",
    );
  }
}
export const api = {
    time: () =>
    request<{ server_time: string }>(
      client.get("/api/time"),
    ),
    auth: {
    login: (email: string, password: string) =>
      request<{ token: string; user: AuthUser }>(
        client.post("/api/auth/login", { email, password }),
      ),
    register: (payload: {
      name: string;
      email: string;
      phone: string;
      password: string;
    }) =>
      request<{ token: string; user: AuthUser }>(
        client.post("/api/auth/register", payload),
      ),
    forgot: (email: string) =>
      request<null>(client.post("/api/auth/forgot-password", { email })),
    reset: (email: string, code: string, password: string) =>
      request<null>(
        client.post("/api/auth/reset-password", { email, code, password }),
      ),
  },
  fields: { list: () => request<Field[]>(client.get("/api/fields")) },
  prices: { list: () => request<Price[]>(client.get("/api/prices")) },
  bookings: {
    mine: () => request<Booking[]>(client.get("/api/bookings/me")),
    availability: (fieldId: number, date: string) =>
      request<Availability>(
        client.get("/api/bookings/availability", {
          params: { field_id: fieldId, date },
        }),
      ),
    create: (payload: {
      phone: string;
      field_id: number;
      booking_date: string;
      start_time: string;
      end_time: string;
      payment_method: string;
    }) => request<Booking>(client.post("/api/bookings", payload)),
    cancel: (id: number) =>
      request<Booking>(client.patch(`/api/bookings/${id}/cancel`)),
  },
  payments: {
    banks: () =>
      request<BankAccount[]>(client.get("/api/customer-payments/banks")),
    byBooking: (id: number) =>
      request<Payment>(client.get(`/api/customer-payments/booking/${id}`)),
    submitProof: (id: number, proof_uri: string, bank_account_id: number) =>
      request<Payment>(
        client.post(`/api/customer-payments/${id}/proof`, {
          proof_uri,
          bank_account_id,
        }),
      ),
  },
  profile: {
    get: () => request<AuthUser>(client.get("/api/profile")),

    update: (payload: { name: string; email: string; phone: string }) =>
      request<AuthUser>(client.put("/api/profile", payload)),

    // Upload foto profil
    uploadPhoto: (photo: {
      uri: string;
      name: string;
      type: string;
    }) => {
      const formData = new FormData();

      formData.append("photo", {
        uri: photo.uri,
        name: photo.name,
        type: photo.type,
      } as any);

      return request<{ profile_image: string }>(
        client.put("/api/profile/photo", formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }),
      );
    },

  changePassword: (current_password: string, new_password: string) =>
    request<null>(
      client.put("/api/profile/password", {
        current_password,
        new_password,
      }),
    ),
},
};
export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Terjadi kesalahan.";
}
