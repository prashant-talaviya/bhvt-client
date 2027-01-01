import axios from "axios";
export type Result<T> = {
  data: T;
  message: string;
  meta?: { page: number; limit: number; totalPages: number; total: number };
};
export const base =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3000/api/v1";
// Public storefront requests never send cookies or enter the session retry interceptor.
const storefront = axios.create({
  baseURL: base,
  adapter: "fetch",
  withCredentials: false,
  timeout: 13000,
});
const client = axios.create({
  baseURL: base,
  withCredentials: true,
  timeout: 13000,
  headers: { "X-Bhavyta": "1" },
});
const locks = new Map<string, Promise<unknown>>();
client.interceptors.response.use(
  (r) => r,
  async (error) => {
    const config = error.config,
      url: string = config?.url || "";
    if (
      error.response?.status !== 401 ||
      config?.retried ||
      url === "auth/session" ||
      /auth\/(login|verify-otp|send-otp|register|logout|refresh-token)/.test(
        url,
      )
    )
      throw error;
    const prefix =
      url.startsWith("admin/") || url.startsWith("uploads") ? "admin/" : "";
    config.retried = true;
    if (!locks.has(prefix))
      locks.set(
        prefix,
        client
          .post(prefix + "auth/refresh-token", {})
          .finally(() => locks.delete(prefix)),
      );
    await locks.get(prefix);
    return client(config);
  },
);
export async function read<T>(url: string) {
  const resource = url.split(/[/?]/, 1)[0];
  const publicRead =
    [
      "products",
      "categories",
      "banners",
      "reviews",
      "deals",
      "health",
    ].includes(resource) || url === "checkout/options";
  const api = publicRead ? storefront : client;
  return (await api.get<Result<T>>(url)).data;
}
export async function write<T = unknown>(
  url: string,
  data: unknown = {},
  method = "POST",
  key?: string,
) {
  const api = url === "enquiries" ? storefront : client;
  return (
    await api.request<Result<T>>({
      url,
      method,
      timeout:
        data instanceof FormData
          ? 90000
          : url === "admin/ekart/send"
            ? 40000
            : 13000,
      data,
      headers: { "X-Bhavyta": "1", ...(key ? { "Idempotency-Key": key } : {}) },
    })
  ).data.data;
}
export function message(e: unknown) {
  return axios.isAxiosError(e)
    ? e.response?.data?.message || "Cannot reach the store. Please try again."
    : e instanceof Error
      ? e.message
      : "Please try again.";
}
