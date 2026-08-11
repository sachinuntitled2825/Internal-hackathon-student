import { api } from "./axios";

export function login(email, password) {
  return api.post("/auth/login", { email, password }).then((r) => r.data);
}

export function register(data) {
  return api.post("/auth/register", data).then((r) => r.data);
}

export function me() {
  return api.get("/auth/me").then((r) => r.data);
}
