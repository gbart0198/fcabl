import {
    createSignal,
    createResource,
    createMemo,
    createEffect,
    For,
    Show,
    type JSX,
} from "solid-js";
import {
    fetchAllUsers,
    fetchPlayerPayments,
} from "@/api/admin";
import { fetchTeams } from "@/api/teams";
import { useAuth } from "@/store/auth";
import type { AdminUser, Team } from "@/types";

type TeamFilterValue = "all" | "unassigned" | number;

const IconX = (): JSX.Element => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="w-5 h-5"
    >
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
);

const IconSearch = (): JSX.Element => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="w-4 h-4"
    >
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
);

const IconUser = (): JSX.Element => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="w-4 h-4"
    >
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
    </svg>
);

const IconMail = (): JSX.Element => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="w-4 h-4"
    >
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
        <polyline points="22,6 12,13 2,6" />
    </svg>
);

const IconPhone = (): JSX.Element => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="w-4 h-4"
    >
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.4 2 2 0 0 1 3.6 1.22h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.8a16 16 0 0 0 6.29 6.29l.95-.95a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
);

const IconCalendar = (): JSX.Element => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="w-4 h-4"
    >
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
);

const IconTrophy = (): JSX.Element => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="w-4 h-4"
    >
        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
        <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
        <path d="M4 22h16" />
        <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
        <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
        <path d="M18 2H6v7a6 6 0 0 0 12 0V2z" />
    </svg>
);

const IconDollar = (): JSX.Element => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="w-4 h-4"
    >
        <line x1="12" y1="1" x2="12" y2="23" />
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
);

const IconCreditCard = (): JSX.Element => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="w-4 h-4"
    >
        <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
        <line x1="1" y1="10" x2="23" y2="10" />
    </svg>
);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatCents(cents: number): string {
    return `$${(cents / 100).toFixed(2)}`;
}

function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

function userInitials(user: AdminUser): string {
    return `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`.toUpperCase();
}

// ─── User Detail Modal ────────────────────────────────────────────────────────

interface UserDetailModalProps {
    user: AdminUser;
    onClose: () => void;
}

function UserDetailModal(props: UserDetailModalProps): JSX.Element {
    const auth = useAuth();
    const canAccessAdmin = createMemo(
        () => !auth.isAuthLoading() && auth.isAuthenticated() && auth.isAdmin(),
    );
    const [teamsRes] = createResource(
        () => (canAccessAdmin() ? true : undefined),
        fetchTeams,
    );
    const teamMap = createMemo<Map<number, Team>>(() => {
        const map = new Map<number, Team>();
        for (const t of teamsRes()?.data ?? []) map.set(t.id, t);
        return map;
    });

    const hasPlayerProfile = createMemo(
        () => props.user.teamId != null || props.user.jerseyNumber != null || props.user.feeRemainder != null,
    );

    const [payments] = createResource(
        () => (canAccessAdmin() && hasPlayerProfile() ? props.user.id : undefined),
        (uid) => fetchPlayerPayments(uid),
    );

    const user = props.user;

    return (
        <>
            <style>{`
        .udm-overlay {
          position: fixed; inset: 0;
          background: rgba(16, 24, 40, 0.48); backdrop-filter: blur(2px);
          display: flex; align-items: center; justify-content: center;
          z-index: 1000; padding: 1rem;
          animation: udmFadeIn 0.2s ease both;
        }
        @keyframes udmFadeIn { from { opacity: 0; } to { opacity: 1; } }
        .udm-panel {
          background: var(--surface); border: 1px solid var(--line);
          border-radius: 20px; width: 100%; max-width: 700px; max-height: 88vh;
          display: flex; flex-direction: column;
          box-shadow: var(--shadow-lg);
          animation: udmSlideUp 0.25s cubic-bezier(0.16,1,0.3,1) both; overflow: hidden;
        }
        @keyframes udmSlideUp {
          from { opacity: 0; transform: translateY(24px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .udm-header {
          display: flex; align-items: center; gap: 0.6rem;
          padding: 1.25rem 1.5rem; border-bottom: 1px solid var(--line);
          background: var(--surface);
          flex-shrink: 0;
        }
        .udm-header-title {
          font-family: 'Inter Tight', 'Inter', sans-serif; font-size: 1.15rem;
          font-weight: 600; letter-spacing: -0.01em;
          color: var(--ink); flex: 1;
        }
        .udm-close-btn {
          display: flex; align-items: center; justify-content: center;
          width: 32px; height: 32px;
          background: var(--surface-2); border: 1px solid var(--line);
          border-radius: 8px; color: var(--ink-3); cursor: pointer;
          transition: background 0.15s, color 0.15s; flex-shrink: 0;
        }
        .udm-close-btn:hover { background: var(--line); color: var(--ink); }
        .udm-close-btn svg { width: 16px; height: 16px; }
        .udm-body {
          flex: 1; overflow-y: auto; padding: 1.25rem 1.5rem 1.5rem;
          background: var(--surface);
          font-family: 'DM Sans', system-ui, sans-serif;
        }
        .udm-body::-webkit-scrollbar { width: 4px; }
        .udm-body::-webkit-scrollbar-track { background: transparent; }
        .udm-body::-webkit-scrollbar-thumb { background: var(--line-strong); border-radius: 2px; }

        .udm-full-loading {
          display: flex; align-items: center; justify-content: center;
          gap: 0.75rem; min-height: 80px;
          color: var(--ink-3); font-size: 0.88rem;
        }
        .udm-spinner {
          width: 20px; height: 20px;
          border: 2px solid var(--line); border-top-color: var(--brand);
          border-radius: 50%; animation: udmSpin 0.7s linear infinite; flex-shrink: 0;
        }
        @keyframes udmSpin { to { transform: rotate(360deg); } }

        .udm-detail-section { margin-bottom: 1.5rem; }
        .udm-section-heading {
          display: flex; align-items: center; gap: 0.5rem;
          font-family: 'Inter', system-ui, sans-serif; font-size: 0.7rem;
          font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em;
          color: var(--ink-3); margin-bottom: 0.75rem;
        }
        .udm-profile-card {
          background: var(--surface); border: 1px solid var(--line);
          border-radius: 14px; padding: 1.25rem 1.25rem 1rem;
        }
        .udm-profile-top {
          display: flex; align-items: center; gap: 1rem;
          margin-bottom: 1.1rem; padding-bottom: 1rem;
          border-bottom: 1px solid var(--line);
        }
        .udm-profile-avatar {
          width: 52px; height: 52px; min-width: 52px; border-radius: 50%;
          background: var(--brand-soft); border: 1px solid #c7d7fe;
          color: var(--brand); display: flex; align-items: center; justify-content: center;
          font-family: 'Inter Tight', 'Inter', sans-serif; font-size: 1.05rem; font-weight: 600;
          letter-spacing: 0.01em;
        }
        .udm-profile-fullname {
          font-family: 'Inter Tight', 'Inter', sans-serif; font-size: 1.3rem; font-weight: 600;
          letter-spacing: -0.02em; color: var(--ink); line-height: 1.15;
        }
        .udm-profile-id { font-size: 0.72rem; color: var(--ink-4); margin-top: 0.2rem; }
        .udm-field-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem 1.5rem; }
        @media (max-width: 520px) { .udm-field-grid { grid-template-columns: 1fr; } }
        .udm-field { display: flex; flex-direction: column; gap: 0.2rem; }
        .udm-field-label {
          display: flex; align-items: center; gap: 0.35rem;
          font-size: 0.7rem; font-weight: 500; text-transform: uppercase;
          letter-spacing: 0.06em; color: var(--ink-3);
        }
        .udm-field-value { font-size: 0.9rem; color: var(--ink); font-weight: 500; overflow-wrap: anywhere; }
        .udm-field-value-muted { color: var(--ink-4); font-style: italic; }
        .udm-role-badge {
          font-size: 0.65rem; font-weight: 700; letter-spacing: 0.06em;
          text-transform: uppercase; border-radius: 4px; padding: 0.15rem 0.45rem; flex-shrink: 0;
        }
        .udm-role-admin { background: var(--brand-soft); border: 1px solid #c7d7fe; color: var(--brand); }
        .udm-role-player { background: var(--surface-2); border: 1px solid var(--line); color: var(--ink-2); }
        .udm-player-card {
          background: var(--surface); border: 1px solid var(--line);
          border-radius: 14px; padding: 1.1rem 1.25rem;
          display: flex; flex-direction: column; gap: 0.85rem;
        }
        .udm-player-row-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 0.75rem 1.5rem; }
        .udm-no-player {
          background: var(--surface-2); border: 1px dashed var(--line-strong);
          border-radius: 14px; padding: 1.5rem; text-align: center;
          color: var(--ink-3); font-size: 0.84rem;
        }
        .udm-fee-owed {
          display: inline-flex; align-items: center; gap: 0.3rem;
          background: var(--danger-soft); border: 1px solid #fecdca;
          color: var(--danger); border-radius: 6px; padding: 0.2rem 0.55rem;
          font-size: 0.78rem; font-weight: 600;
        }
        .udm-fee-paid {
          display: inline-flex; align-items: center; gap: 0.3rem;
          background: var(--success-soft); border: 1px solid #abefc6;
          color: var(--success); border-radius: 6px; padding: 0.2rem 0.55rem;
          font-size: 0.78rem; font-weight: 600;
        }
        .udm-payments-list { display: flex; flex-direction: column; gap: 0.4rem; }
        .udm-payment-row {
          display: flex; align-items: center; gap: 0.85rem;
          background: var(--surface-2); border: 1px solid var(--line);
          border-radius: 10px; padding: 0.75rem 1rem;
        }
        .udm-payment-amount {
          font-family: 'Inter Tight', 'Inter', sans-serif; font-size: 1.1rem; font-weight: 600;
          color: var(--ink); letter-spacing: -0.01em; min-width: 64px;
        }
        .udm-payment-info { flex: 1; min-width: 0; }
        .udm-payment-date { font-size: 0.82rem; color: var(--ink-3); }
        .udm-payment-txn {
          font-size: 0.7rem; color: var(--ink-4); margin-top: 0.1rem;
          overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
          max-width: 240px; font-family: ui-monospace, monospace;
        }
        .udm-status-pill {
          font-size: 0.67rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase;
          border-radius: 5px; padding: 0.2rem 0.5rem; flex-shrink: 0;
        }
        .udm-status-completed { background: var(--success-soft); border: 1px solid #abefc6; color: var(--success); }
        .udm-status-pending { background: var(--accent-soft); border: 1px solid #fedf89; color: #8a4b0f; }
        .udm-status-failed { background: var(--danger-soft); border: 1px solid #fecdca; color: var(--danger); }
        .udm-no-payments {
          background: var(--surface-2); border: 1px dashed var(--line-strong);
          border-radius: 10px; padding: 1.25rem; text-align: center;
          color: var(--ink-3); font-size: 0.84rem;
        }
      `}</style>

            <div
                class="udm-overlay"
                onClick={(e) => {
                    if (e.target === e.currentTarget) props.onClose();
                }}
            >
                <div class="udm-panel">
                    <div class="udm-header">
                        <span class="udm-header-title">
                            {user.firstName} {user.lastName}
                        </span>
                        <button
                            class="udm-close-btn"
                            onClick={props.onClose}
                            aria-label="Close"
                        >
                            <IconX />
                        </button>
                    </div>
                    <div class="udm-body">
                        {/* ── Account ── */}
                        <div class="udm-detail-section">
                            <div class="udm-section-heading">
                                <IconUser />
                                Account
                            </div>
                            <div class="udm-profile-card">
                                <div class="udm-profile-top">
                                    <div class="udm-profile-avatar">{userInitials(user)}</div>
                                    <div>
                                        <div class="udm-profile-fullname">
                                            {user.firstName} {user.lastName}
                                        </div>
                                        <div class="udm-profile-id">ID #{user.id}</div>
                                    </div>
                                    <span
                                        class={`udm-role-badge ${user.role === "admin" ? "udm-role-admin" : "udm-role-player"}`}
                                        style="margin-left:auto;align-self:flex-start;"
                                    >
                                        {user.role}
                                    </span>
                                </div>
                                <div class="udm-field-grid">
                                    <div class="udm-field">
                                        <div class="udm-field-label">
                                            <IconMail />
                                            Email
                                        </div>
                                        <div class="udm-field-value">{user.email}</div>
                                    </div>
                                    <div class="udm-field">
                                        <div class="udm-field-label">
                                            <IconPhone />
                                            Phone
                                        </div>
                                        <div
                                            class={
                                                user.phoneNumber
                                                    ? "udm-field-value"
                                                    : "udm-field-value udm-field-value-muted"
                                            }
                                        >
                                            {user.phoneNumber ?? "Not provided"}
                                        </div>
                                    </div>
                                    <div class="udm-field">
                                        <div class="udm-field-label">
                                            <IconCalendar />
                                            Joined
                                        </div>
                                        <div
                                            class={
                                                user.createdAt
                                                    ? "udm-field-value"
                                                    : "udm-field-value udm-field-value-muted"
                                            }
                                        >
                                            {user.createdAt ? formatDate(user.createdAt) : "—"}
                                        </div>
                                    </div>
                                    <div class="udm-field">
                                        <div class="udm-field-label">
                                            <IconCalendar />
                                            Last updated
                                        </div>
                                        <div
                                            class={
                                                user.updatedAt
                                                    ? "udm-field-value"
                                                    : "udm-field-value udm-field-value-muted"
                                            }
                                        >
                                            {user.updatedAt ? formatDate(user.updatedAt) : "—"}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ── Player Profile ── */}
                        <div class="udm-detail-section">
                            <div class="udm-section-heading">
                                <IconTrophy />
                                Player profile
                            </div>
                            <Show
                                when={hasPlayerProfile()}
                                fallback={
                                    <div class="udm-no-player">
                                        No player profile registered.
                                    </div>
                                }
                            >
                                <div class="udm-player-card">
                                    <div class="udm-player-row-grid">
                                        <div class="udm-field">
                                            <div class="udm-field-label">
                                                <IconTrophy />
                                                Team
                                            </div>
                                            <div
                                                class={
                                                    user.teamId != null
                                                        ? "udm-field-value"
                                                        : "udm-field-value udm-field-value-muted"
                                                }
                                            >
                                                {user.teamId != null
                                                    ? (teamMap().get(user.teamId)?.name ?? `Team #${user.teamId}`)
                                                    : "Unassigned"}
                                            </div>
                                        </div>
                                        <div class="udm-field">
                                            <div class="udm-field-label">Jersey #</div>
                                            <div
                                                class={
                                                    user.jerseyNumber != null
                                                        ? "udm-field-value"
                                                        : "udm-field-value udm-field-value-muted"
                                                }
                                            >
                                                {user.jerseyNumber != null ? `#${user.jerseyNumber}` : "—"}
                                            </div>
                                        </div>
                                        <div class="udm-field">
                                            <div class="udm-field-label">
                                                <IconDollar />
                                                Fee remainder
                                            </div>
                                            <div class="udm-field-value">
                                                <Show
                                                    when={(user.feeRemainder ?? 0) > 0}
                                                    fallback={<span class="udm-fee-paid">Paid in full</span>}
                                                >
                                                    <span class="udm-fee-owed">
                                                        {formatCents(user.feeRemainder ?? 0)} owed
                                                    </span>
                                                </Show>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </Show>
                        </div>

                        {/* ── Payment History ── */}
                        <Show when={hasPlayerProfile()}>
                            <div class="udm-detail-section">
                                <div class="udm-section-heading">
                                    <IconCreditCard />
                                    Payment history
                                </div>
                                <Show
                                    when={!payments.loading}
                                    fallback={
                                        <div class="udm-full-loading">
                                            <div class="udm-spinner" />
                                            Loading payments…
                                        </div>
                                    }
                                >
                                    <Show
                                        when={(payments() ?? []).length > 0}
                                        fallback={
                                            <div class="udm-no-payments">No payments on record.</div>
                                        }
                                    >
                                        <div class="udm-payments-list">
                                            <For each={payments()}>
                                                {(pmt) => (
                                                    <div class="udm-payment-row">
                                                        <div class="udm-payment-amount">
                                                            {formatCents(pmt.amount)}
                                                        </div>
                                                        <div class="udm-payment-info">
                                                            <div class="udm-payment-date">
                                                                {formatDate(pmt.paymentDate)}
                                                            </div>
                                                            <div class="udm-payment-txn">
                                                                {pmt.transactionId}
                                                            </div>
                                                        </div>
                                                        <span
                                                            class={`udm-status-pill udm-status-${pmt.status}`}
                                                        >
                                                            {pmt.status}
                                                        </span>
                                                    </div>
                                                )}
                                            </For>
                                        </div>
                                    </Show>
                                </Show>
                            </div>
                        </Show>
                    </div>
                </div>
            </div>
        </>
    );
}

// ─── User Management Tab ──────────────────────────────────────────────────────

const PAGE_SIZE = 10;

export default function UserManagementTab(): JSX.Element {
    const auth = useAuth();
    const canAccessAdmin = createMemo(
        () => !auth.isAuthLoading() && auth.isAuthenticated() && auth.isAdmin(),
    );
    const [selectedUser, setSelectedUser] = createSignal<AdminUser | null>(null);
    const [search, setSearch] = createSignal("");
    const [teamFilter, setTeamFilter] = createSignal<TeamFilterValue>("all");
    const [currentPage, setCurrentPage] = createSignal(1);

    const [users] = createResource(
        () => (canAccessAdmin() ? true : undefined),
        fetchAllUsers,
    );
    const [teamsRes] = createResource(
        () => (canAccessAdmin() ? true : undefined),
        fetchTeams,
    );
    const teams = createMemo<Team[]>(() => teamsRes()?.data ?? []);
    const teamMap = createMemo<Map<number, Team>>(() => {
        const map = new Map<number, Team>();
        for (const t of teams()) map.set(t.id, t);
        return map;
    });

    const filteredUsers = createMemo(() => {
        const all = users() ?? [];
        const q = search().trim().toLowerCase();
        const team = teamFilter();
        return all.filter((u) => {
            if (team === "unassigned" && u.teamId != null) return false;
            if (team !== "all" && team !== "unassigned" && u.teamId !== team) {
                return false;
            }
            if (!q) return true;
            return (
                `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                (u.phoneNumber ?? "").toLowerCase().includes(q)
            );
        });
    });

    const totalPages = createMemo(() =>
        Math.max(1, Math.ceil(filteredUsers().length / PAGE_SIZE)),
    );
    const paginatedUsers = createMemo(() => {
        const start = (currentPage() - 1) * PAGE_SIZE;
        return filteredUsers().slice(start, start + PAGE_SIZE);
    });

    // Reset to page 1 whenever search or team filter changes
    createEffect(() => {
        search();
        teamFilter();
        setCurrentPage(1);
    });

    const PaginationBar = (): JSX.Element => (
        <Show when={totalPages() > 1}>
            <div class="umt-pagination">
                <button
                    class="umt-page-btn"
                    disabled={currentPage() === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        width="16"
                        height="16"
                    >
                        <polyline points="15 18 9 12 15 6" />
                    </svg>
                </button>
                <span class="umt-page-info">
                    Page {currentPage()} of {totalPages()}
                </span>
                <button
                    class="umt-page-btn"
                    disabled={currentPage() === totalPages()}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages(), p + 1))}
                    aria-label="Next page"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        width="16"
                        height="16"
                    >
                        <polyline points="9 18 15 12 9 6" />
                    </svg>
                </button>
            </div>
        </Show>
    );

    return (
        <>
            <style>{`
        .umt-filters-row {
          display: flex; flex-wrap: wrap; align-items: flex-end;
          gap: 0.75rem; margin-bottom: 1rem;
        }
        .umt-search-wrap { position: relative; flex: 1 1 220px; min-width: 200px; }
        .umt-search-icon {
          position: absolute; left: 0.85rem; top: 50%;
          transform: translateY(-50%); color: var(--ink-4);
          pointer-events: none; display: flex;
        }
        .umt-search-input {
          width: 100%; background: var(--surface);
          border: 1px solid var(--line-strong); border-radius: 9px;
          padding: 0.65rem 1rem 0.65rem 2.4rem; color: var(--ink); font-size: 0.88rem;
          font-family: inherit; outline: none;
          transition: border-color 0.15s, box-shadow 0.15s; box-sizing: border-box;
        }
        .umt-search-input::placeholder { color: var(--ink-4); }
        .umt-search-input:focus { border-color: var(--brand); box-shadow: 0 0 0 3px rgba(22, 87, 214, 0.12); }
        .umt-filter-group { display: flex; flex-direction: column; gap: 0.35rem; }
        .umt-filter-label {
          font-size: 0.7rem; font-weight: 600; text-transform: uppercase;
          letter-spacing: 0.08em; color: rgba(255,255,255,0.4);
        }
        .umt-filter-select {
          background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09);
          border-radius: 10px; padding: 0.6rem 0.75rem; font-size: 0.85rem;
          color: #fff; outline: none; transition: border-color 0.15s ease;
          min-width: 160px; font-family: 'DM Sans', system-ui, sans-serif;
        }
        .umt-filter-select:focus { border-color: rgba(212,185,63,0.45); }
        .umt-filter-select option { background: #0d1b2e; }
        .umt-result-count { font-size: 0.73rem; color: rgba(255,255,255,0.25); margin-bottom: 0.6rem; padding-left: 0.1rem; }

        .umt-full-loading {
          display: flex; align-items: center; justify-content: center;
          gap: 0.75rem; min-height: 180px;
          color: rgba(255,255,255,0.3); font-size: 0.88rem;
        }
        .umt-spinner {
          width: 20px; height: 20px;
          border: 2px solid rgba(212,185,63,0.2); border-top-color: #d4b93f;
          border-radius: 50%; animation: umtSpin 0.7s linear infinite; flex-shrink: 0;
        }
        @keyframes umtSpin { to { transform: rotate(360deg); } }

        .umt-user-list { display: flex; flex-direction: column; gap: 0.4rem; }
        .umt-user-row {
          display: flex; align-items: center; gap: 0.9rem;
          background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06);
          border-radius: 12px; padding: 0.85rem 1rem;
          cursor: pointer; transition: background 0.15s, border-color 0.15s;
        }
        .umt-user-row:hover { background: rgba(255,255,255,0.06); border-color: rgba(212,185,63,0.2); }
        .umt-user-avatar {
          width: 38px; height: 38px; min-width: 38px; border-radius: 50%;
          background: var(--brand-soft); border: 1px solid #c7d7fe;
          color: var(--brand); display: flex; align-items: center; justify-content: center;
          font-family: 'Inter Tight', sans-serif; font-size: 0.82rem;
          font-weight: 700; letter-spacing: 0.01em;
        }
        .umt-badges {
          display: flex; align-items: center; gap: 0.35rem;
          flex-shrink: 0;
        }
        @media (max-width: 640px) {
          .umt-user-row { flex-wrap: wrap; row-gap: 0.6rem; }
          .umt-badges {
            width: calc(100% - 50px);
            margin-left: 50px;
            flex-wrap: wrap;
          }
        }
        .umt-user-name { font-size: 0.9rem; font-weight: 600; color: rgba(255,255,255,0.9); }
        .umt-user-meta { font-size: 0.76rem; color: rgba(255,255,255,0.35); margin-top: 0.1rem; }
        .umt-role-badge {
          font-size: 0.65rem; font-weight: 700; letter-spacing: 0.08em;
          text-transform: uppercase; border-radius: 4px; padding: 0.15rem 0.45rem; flex-shrink: 0;
        }
        .umt-role-admin { background: rgba(212,185,63,0.12); border: 1px solid rgba(212,185,63,0.3); color: #d4b93f; }
        .umt-role-verified {background: rgba(111,207,151,0.1); border: 1px solid rgba(111,207,151,0.25); color: #6fcf97;}
        .umt-role-player { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: rgba(255,255,255,0.4); }
        .umt-paid-badge {
          font-size: 0.65rem; font-weight: 700; letter-spacing: 0.08em;
          text-transform: uppercase; border-radius: 4px; padding: 0.15rem 0.45rem; flex-shrink: 0;
          background: rgba(111,207,151,0.1); border: 1px solid rgba(111,207,151,0.25); color: #6fcf97;
        }
        .umt-row-chevron { color: rgba(255,255,255,0.18); margin-left: auto; flex-shrink: 0; }
        .umt-empty { text-align: center; color: rgba(255,255,255,0.25); font-size: 0.84rem; padding: 2.5rem 0; }
        .umt-banner-error {
          padding: 0.85rem 1rem; border-radius: 10px; font-size: 0.84rem; margin-bottom: 1rem;
          background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.25); color: #f87171;
        }

        .umt-pagination {
          display: flex; align-items: center; justify-content: center;
          gap: 0.75rem; padding: 0.5rem 0;
        }
        .umt-page-btn {
          display: flex; align-items: center; justify-content: center;
          width: 32px; height: 32px; border-radius: 8px;
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
          color: rgba(255,255,255,0.7); cursor: pointer; transition: all 0.15s ease;
          flex-shrink: 0;
        }
        .umt-page-btn:hover:not(:disabled) { background: rgba(212,185,63,0.12); border-color: rgba(212,185,63,0.35); color: #d4b93f; }
        .umt-page-btn:disabled { opacity: 0.3; cursor: not-allowed; }
        .umt-page-info {
          font-size: 0.8rem; font-weight: 600; color: rgba(255,255,255,0.45);
          letter-spacing: 0.03em; min-width: 100px; text-align: center;
        }
      `}</style>

            <Show
                when={!users.loading}
                fallback={
                    <div class="umt-full-loading">
                        <div class="umt-spinner" />
                        Loading users…
                    </div>
                }
            >
                <Show
                    when={!users.error}
                    fallback={
                        <div class="umt-banner-error">
                            Failed to load users. {String(users.error)}
                        </div>
                    }
                >
                    <div class="umt-filters-row">
                        <div class="umt-search-wrap">
                            <span class="umt-search-icon">
                                <IconSearch />
                            </span>
                            <input
                                class="umt-search-input"
                                type="text"
                                placeholder="Search by name, email, or phone…"
                                value={search()}
                                onInput={(e) => setSearch(e.currentTarget.value)}
                            />
                        </div>
                        <div class="umt-filter-group">
                            <span class="umt-filter-label">Team</span>
                            <select
                                class="umt-filter-select"
                                value={String(teamFilter())}
                                onChange={(e) => {
                                    const val = e.currentTarget.value;
                                    if (val === "all" || val === "unassigned") {
                                        setTeamFilter(val);
                                    } else {
                                        setTeamFilter(parseInt(val, 10));
                                    }
                                }}
                            >
                                <option value="all">All Teams</option>
                                <option value="unassigned">Unassigned</option>
                                <For each={teams()}>
                                    {(team) => (
                                        <option value={team.id}>{team.name}</option>
                                    )}
                                </For>
                            </select>
                        </div>
                    </div>
                    <Show when={search().trim() || teamFilter() !== "all"}>
                        <div class="umt-result-count">
                            {filteredUsers().length} result
                            {filteredUsers().length !== 1 ? "s" : ""}
                        </div>
                    </Show>
                    <div class="umt-user-list">
                        <Show
                            when={filteredUsers().length > 0}
                            fallback={
                                <div class="umt-empty">No users match your filters.</div>
                            }
                        >
                            <PaginationBar />
                            <For each={paginatedUsers()}>
                                {(user) => (
                                    <div
                                        class="umt-user-row"
                                        onClick={() => setSelectedUser(user)}
                                    >
                                        <div class="umt-user-avatar">{userInitials(user)}</div>
                                        <div style="flex:1;min-width:0;">
                                            <div class="umt-user-name">
                                                {user.firstName} {user.lastName}
                                            </div>
                                            <div class="umt-user-meta">
                                                {user.email}
                                                {user.teamId != null
                                                    ? ` • ${teamMap().get(user.teamId)?.name ?? `Team #${user.teamId}`}`
                                                    : ""}
                                            </div>
                                        </div>
                                        <div class="umt-badges">
                                            <Show
                                                when={
                                                    user.feeRemainder != null &&
                                                    user.feeRemainder <= 0
                                                }
                                            >
                                                <span class="umt-paid-badge">Paid</span>
                                            </Show>
                                            <Show when={user.emailVerified}>
                                                <span class="umt-role-badge umt-role-verified">Verified</span>
                                            </Show>
                                            <span
                                                class={`umt-role-badge ${user.role === "admin" ? "umt-role-admin" : "umt-role-player"}`}
                                            >
                                                {user.role}
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </For>
                            <PaginationBar />
                        </Show>
                    </div>
                </Show>
            </Show>

            <Show when={selectedUser() !== null}>
                <UserDetailModal
                    user={selectedUser()!}
                    onClose={() => setSelectedUser(null)}
                />
            </Show>
        </>
    );
}
