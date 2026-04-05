import { apiClient } from "./client";

export interface UpdateProfilePayload {
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
    teamId?: number;
    jerseyNumber?: number;
}

/**
 * Partially updates the user's profile fields.
 * Returns 204 No Content on success.
 * Phone number must be in E.164 format (e.g. +12035551234).
 */
export function partialUpdateProfile(
    userId: number,
    payload: UpdateProfilePayload,
): Promise<void> {
    return apiClient<void>(`/user/${userId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}
