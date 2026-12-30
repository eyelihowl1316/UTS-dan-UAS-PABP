export type UserRole = "owner" | "admin" | "customer";
export interface AuthUser {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  profile_image?: string | null;
}
export interface Field {
  id: number;
  name: string;
  surface_type: string;
  capacity: string;
  status: "Aktif" | "Perawatan";
  hourly_rate: number;
}
export interface OperatingSchedule {
  id: number;
  day_label: string;
  open_time: string;
  close_time: string;
  status: "Buka" | "Tutup";
}
export interface Price {
  id: number;
  field_id: number;
  field_name: string;
  period: string;
  start_time: string;
  end_time: string;
  price: number;
}
export interface Booking {
  id: number;
  booking_code: string;
  customer: string;
  phone: string;
  field_id: number;
  field_name: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  total_amount: number;
  status: string;
  payment_status: string;
  user_id?: number;
  payment_method?: string;
  proof_uri?: string;
  has_proof?: number;
  rejection_reason?: string;
  payment_expired?: number;
  refund_status?: string;
  refund_amount?: number;
  refund_requested_at?: string;
  refund_completed_at?: string;
  expires_at?: string;
}
export interface Availability {
  field_id: number;
  field_name: string;
  date: string;
  is_open: boolean;
  open_time: string | null;
  close_time: string | null;
  booked: { start_time: string; end_time: string }[];
}
export interface Payment {
  id: number;
  transaction_code: string;
  booking_id: number;
  booking_code: string;
  customer: string;
  method: string;
  amount: number;
  status: string;
  proof_uri?: string;
}
export interface ApiResult<T> {
  success: boolean;
  message: string;
  data: T;
  error?: string;
}

export interface BankAccount {
  id: number;
  bank_name: string;
  account_number: string;
  account_holder: string;
}
