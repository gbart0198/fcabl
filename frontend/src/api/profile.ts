import { apiClient } from "./client";

export interface UpdateProfilePayload {
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
    teamId?: number;
    jerseyNumber?: number;
}

export function partialUpdateProfile(
    userId: number,
    payload: UpdateProfilePayload,
): Promise<void> {
    return apiClient<void>(`/user/${userId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}
