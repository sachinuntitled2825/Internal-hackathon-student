import { api } from "./axios";

export function markAttendance(payload) {
  return api.post("/attendance/mark", payload).then((r) => r.data);
}

export function attendanceForStudent(studentId) {
  return api.get(`/attendance/student/${studentId}`).then((r) => r.data);
}

export function attendanceForClass(classId) {
  return api.get(`/attendance/class/${classId}`).then((r) => r.data);
}
