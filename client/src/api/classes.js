import { api } from "./axios";

export function listClasses(teacherId) {
  return api.get("/classes", { params: { teacherId } }).then((r) => r.data);
}

export function createClass(data) {
  return api.post("/classes", data).then((r) => r.data);
}
