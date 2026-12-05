
import { apiRequest } from "../../lib/api";

export function updateSettings(payload) {
  return apiRequest("/users/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function changePassword(payload) {
  return apiRequest("/auth/change-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteAccount(currentPassword) {
  return apiRequest("/users/me", {
    method: "DELETE",
    body: JSON.stringify({ currentPassword }),
  });
}
