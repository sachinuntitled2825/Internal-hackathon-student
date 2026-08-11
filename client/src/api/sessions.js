import { api } from "./axios";

export function startSession(classId, durationMinutes) {
  return api.post("/sessions/start", { classId, durationMinutes }).then((r) => r.data);
}

export function getSessionToken(sessionId) {
  return api.get(`/sessions/${sessionId}/token`).then((r) => r.data);
}

export function getSessionDetail(sessionId) {
  return api.get(`/sessions/${sessionId}`).then((r) => r.data);
}

export function endSession(sessionId) {
  return api.post(`/sessions/${sessionId}/end`).then((r) => r.data);
}
