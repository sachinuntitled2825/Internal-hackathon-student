import { api } from "./axios";

export function studentAnalytics(studentId) {
  return api.get(`/analytics/student/${studentId}`).then((r) => r.data);
}

export function classAnalytics(classId) {
  return api.get(`/analytics/class/${classId}`).then((r) => r.data);
}
