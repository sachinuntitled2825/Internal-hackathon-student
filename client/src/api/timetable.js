import { api } from "./axios";

export function getTimetable(studentId) {
  return api.get(`/timetable/${studentId}`).then((r) => r.data);
}

export function getFreePeriods(studentId) {
  return api.get(`/freeperiods/${studentId}`).then((r) => r.data);
}

export function getSuggestions(studentId) {
  return api.get(`/suggestions/${studentId}`).then((r) => r.data);
}

export function getTasks(studentId) {
  return api.get(`/tasks/${studentId}`).then((r) => r.data);
}

export function createTask(data) {
  return api.post("/tasks", data).then((r) => r.data);
}

export function toggleTask(id) {
  return api.patch(`/tasks/${id}`).then((r) => r.data);
}
