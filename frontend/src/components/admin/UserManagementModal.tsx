import {
    createSignal,
    createResource,
    createMemo,
    For,
    Show,
    type JSX,
} from 'solid-js';
import {
    fetchAllUsers,
    fetchPlayerIdForUser,
    fetchPlayerById,
    fetchPlayerPayments,
} from '@/api/admin';
import { fetchTeams } from '@/api/teams';
import type { AdminUser, Team } from '@/types';

// ─── Icons ────────────────────────────────────────────────────────────────────

const IconX = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
);

const IconChevronLeft = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <polyline points="15 18 9 12 15 6" />
    </svg>
);

const IconChevronRight = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <polyline points="9 18 15 12 9 6" />
    </svg>
);

const IconSearch = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
);

const IconUser = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
    </svg>
);

const IconMail = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
        <polyline points="22,6 12,13 2,6" />
    </svg>
);

const IconPhone = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.4 2 2 0 0 1 3.6 1.22h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.8a16 16 0 0 0 6.29 6.29l.95-.95a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
);

const IconCalendar = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
);

const IconShield = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
);

const IconTrophy = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
        <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
        <path d="M4 22h16" />
        <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
        <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
        <path d="M18 2H6v7a6 6 0 0 0 12 0V2z" />
    </svg>
);

const IconDollar = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <line x1="12" y1="1" x2="12" y2="23" />
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
);

const IconCreditCard = (): JSX.Element => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
        <line x1="1" y1="10" x2="23" y2="10" />
    </svg>
);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatCents(cents: number): string {
    return `$${(cents / 100).toFixed(2)}`;
}

function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}

function userInitials(user: AdminUser): string {
    return `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase();
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
    onClose: () => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function UserManagementModal(props: Props): JSX.Element {
    // ── View: 'list' | 'detail' ──────────────────────────────────────────────
    const [view, setView] = createSignal<'list' | 'detail'>('list');
    const [selectedUser, setSelectedUser] = createSignal<AdminUser | null>(null);
    const [search, setSearch] = createSignal('');

    // ── Remote data: user list + teams (fetched once) ─────────────────────────
    const [users] = createResource(fetchAllUsers);
    const [teamsRes] = createResource(fetchTeams);
    const teamMap = createMemo<Map<number, Team>>(() => {
        const map = new Map<number, Team>();
        for (const t of teamsRes()?.data ?? []) map.set(t.id, t);
        return map;
    });

    // ── Remote data: player id for selected user ───────────────────────────────
    const [playerId] = createResource(
        () => (view() === 'detail' ? selectedUser()?.id : undefined),
        (userId) => fetchPlayerIdForUser(userId),
    );

    // ── Remote data: full player details (keyed on playerId) ──────────────────
    const [playerProfile] = createResource(
        () => (view() === 'detail' && playerId() != null ? playerId()! : undefined),
        (pid) => fetchPlayerById(pid),
    );

    const [payments] = createResource(
        () => (view() === 'detail' && playerProfile() ? selectedUser()?.id : undefined),
        (uid) => fetchPlayerPayments(uid),
    );

    // ── Filtered list ─────────────────────────────────────────────────────────
    const filteredUsers = createMemo(() => {
        const all = users() ?? [];
        const q = search().trim().toLowerCase();
        if (!q) return all;
        return all.filter(
            (u) =>
                `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                (u.phoneNumber ?? '').toLowerCase().includes(q),
        );
    });

    // ── Navigation ────────────────────────────────────────────────────────────
    function openDetail(user: AdminUser) {
        setSelectedUser(user);
        setView('detail');
    }

    function backToList() {
        setView('list');
        setSelectedUser(null);
    }

    return (
        <>
            <style>{`
        /* ── Backdrop / Panel ────────────────────────────────────────── */
        .umm-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(5, 10, 20, 0.78);
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 1rem;
          animation: ummFadeIn 0.2s ease both;
        }

        @keyframes ummFadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }

        .umm-panel {
          background: #0d1b2e;
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 20px;
          width: 100%;
          max-width: 760px;
          max-height: 88vh;
          display: flex;
          flex-direction: column;
          box-shadow: 0 32px 80px rgba(0, 0, 0, 0.7);
          animation: ummSlideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1) both;
          overflow: hidden;
        }

        @keyframes ummSlideUp {
          from { opacity: 0; transform: translateY(24px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }

        /* ── Header ─────────────────────────────────────────────────── */
        .umm-header {
          display: flex;
          align-items: center;
          gap: 0.6rem;
          padding: 1.25rem 1.5rem;
          border-bottom: 1px solid rgba(255, 255, 255, 0.06);
          flex-shrink: 0;
        }

        .umm-back-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          background: none;
          border: none;
          color: rgba(255, 255, 255, 0.45);
          font-size: 0.78rem;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          cursor: pointer;
          padding: 0.3rem 0.5rem;
          border-radius: 6px;
          transition: color 0.15s, background 0.15s;
        }

        .umm-back-btn:hover {
          color: rgba(255, 255, 255, 0.8);
          background: rgba(255, 255, 255, 0.06);
        }

        .umm-header-title {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.15rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: #ffffff;
          flex: 1;
        }

        .umm-close-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 8px;
          color: rgba(255, 255, 255, 0.5);
          cursor: pointer;
          transition: background 0.15s, color 0.15s;
          flex-shrink: 0;
        }

        .umm-close-btn:hover {
          background: rgba(255, 255, 255, 0.1);
          color: #fff;
        }

        /* ── Body ───────────────────────────────────────────────────── */
        .umm-body {
          flex: 1;
          overflow-y: auto;
          padding: 1.25rem 1.5rem 1.5rem;
          font-family: 'DM Sans', system-ui, sans-serif;
        }

        .umm-body::-webkit-scrollbar { width: 4px; }
        .umm-body::-webkit-scrollbar-track { background: transparent; }
        .umm-body::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }

        /* ── Loading / Error / Empty ────────────────────────────────── */
        .umm-full-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.75rem;
          min-height: 180px;
          color: rgba(255, 255, 255, 0.3);
          font-size: 0.88rem;
        }

        .umm-spinner {
          width: 20px;
          height: 20px;
          border: 2px solid rgba(212, 185, 63, 0.2);
          border-top-color: #d4b93f;
          border-radius: 50%;
          animation: ummSpin 0.7s linear infinite;
          flex-shrink: 0;
        }

        @keyframes ummSpin {
          to { transform: rotate(360deg); }
        }

        .umm-banner {
          padding: 0.85rem 1rem;
          border-radius: 10px;
          font-size: 0.84rem;
          margin-bottom: 1rem;
        }

        .umm-banner-error {
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.25);
          color: #f87171;
        }

        /* ── Search ─────────────────────────────────────────────────── */
        .umm-search-wrap {
          position: relative;
          margin-bottom: 1rem;
        }

        .umm-search-icon {
          position: absolute;
          left: 0.85rem;
          top: 50%;
          transform: translateY(-50%);
          color: rgba(255, 255, 255, 0.3);
          pointer-events: none;
          display: flex;
        }

        .umm-search-input {
          width: 100%;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.09);
          border-radius: 10px;
          padding: 0.65rem 1rem 0.65rem 2.4rem;
          color: #fff;
          font-size: 0.88rem;
          font-family: 'DM Sans', system-ui, sans-serif;
          outline: none;
          transition: border-color 0.15s, background 0.15s;
          box-sizing: border-box;
        }

        .umm-search-input::placeholder { color: rgba(255, 255, 255, 0.25); }

        .umm-search-input:focus {
          border-color: rgba(212, 185, 63, 0.45);
          background: rgba(255, 255, 255, 0.06);
        }

        /* ── User list ──────────────────────────────────────────────── */
        .umm-user-list {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }

        .umm-user-row {
          display: flex;
          align-items: center;
          gap: 0.9rem;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.06);
          border-radius: 12px;
          padding: 0.85rem 1rem;
          cursor: pointer;
          transition: background 0.15s, border-color 0.15s;
        }

        .umm-user-row:hover {
          background: rgba(255, 255, 255, 0.06);
          border-color: rgba(212, 185, 63, 0.2);
        }

        .umm-user-avatar {
          width: 38px;
          height: 38px;
          min-width: 38px;
          border-radius: 50%;
          background: rgba(212, 185, 63, 0.12);
          border: 1px solid rgba(212, 185, 63, 0.22);
          color: #d4b93f;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 0.85rem;
          font-weight: 700;
          letter-spacing: 0.04em;
        }

        .umm-user-name {
          font-size: 0.9rem;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.9);
        }

        .umm-user-meta {
          font-size: 0.76rem;
          color: rgba(255, 255, 255, 0.35);
          margin-top: 0.1rem;
        }

        .umm-role-badge {
          font-size: 0.65rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          border-radius: 4px;
          padding: 0.15rem 0.45rem;
          flex-shrink: 0;
        }

        .umm-role-admin {
          background: rgba(212, 185, 63, 0.12);
          border: 1px solid rgba(212, 185, 63, 0.3);
          color: #d4b93f;
        }

        .umm-role-player {
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: rgba(255, 255, 255, 0.4);
        }

        .umm-row-chevron {
          color: rgba(255, 255, 255, 0.18);
          margin-left: auto;
          flex-shrink: 0;
        }

        .umm-empty {
          text-align: center;
          color: rgba(255, 255, 255, 0.25);
          font-size: 0.84rem;
          padding: 2.5rem 0;
        }

        /* ── Detail view ────────────────────────────────────────────── */
        .umm-detail-section {
          margin-bottom: 1.5rem;
        }

        .umm-section-heading {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 0.78rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: rgba(255, 255, 255, 0.3);
          margin-bottom: 0.75rem;
        }

        .umm-profile-card {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.07);
          border-radius: 14px;
          padding: 1.25rem 1.25rem 1rem;
        }

        .umm-profile-top {
          display: flex;
          align-items: center;
          gap: 1rem;
          margin-bottom: 1.1rem;
          padding-bottom: 1rem;
          border-bottom: 1px solid rgba(255, 255, 255, 0.06);
        }

        .umm-profile-avatar {
          width: 52px;
          height: 52px;
          min-width: 52px;
          border-radius: 50%;
          background: rgba(212, 185, 63, 0.12);
          border: 1px solid rgba(212, 185, 63, 0.25);
          color: #d4b93f;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.1rem;
          font-weight: 700;
          letter-spacing: 0.04em;
        }

        .umm-profile-fullname {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.35rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: #fff;
          line-height: 1.1;
        }

        .umm-profile-id {
          font-size: 0.72rem;
          color: rgba(255, 255, 255, 0.28);
          margin-top: 0.2rem;
        }

        .umm-field-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.75rem 1.5rem;
        }

        @media (max-width: 520px) {
          .umm-field-grid { grid-template-columns: 1fr; }
        }

        .umm-field {
          display: flex;
          flex-direction: column;
          gap: 0.2rem;
        }

        .umm-field-label {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          font-size: 0.7rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: rgba(255, 255, 255, 0.28);
        }

        .umm-field-value {
          font-size: 0.9rem;
          color: rgba(255, 255, 255, 0.85);
          font-weight: 500;
        }

        .umm-field-value-muted {
          color: rgba(255, 255, 255, 0.3);
          font-style: italic;
        }

        /* ── Player profile card ────────────────────────────────────── */
        .umm-player-card {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.07);
          border-radius: 14px;
          padding: 1.1rem 1.25rem;
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
        }

        .umm-player-row-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
          gap: 0.75rem 1.5rem;
        }

        .umm-no-player {
          background: rgba(255, 255, 255, 0.02);
          border: 1px dashed rgba(255, 255, 255, 0.08);
          border-radius: 14px;
          padding: 1.5rem;
          text-align: center;
          color: rgba(255, 255, 255, 0.25);
          font-size: 0.84rem;
        }

        .umm-fee-owed {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.25);
          color: #f87171;
          border-radius: 6px;
          padding: 0.2rem 0.55rem;
          font-size: 0.78rem;
          font-weight: 700;
        }

        .umm-fee-paid {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          background: rgba(111, 207, 151, 0.1);
          border: 1px solid rgba(111, 207, 151, 0.25);
          color: #6fcf97;
          border-radius: 6px;
          padding: 0.2rem 0.55rem;
          font-size: 0.78rem;
          font-weight: 700;
        }

        /* ── Payments ────────────────────────────────────────────────── */
        .umm-payments-list {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }

        .umm-payment-row {
          display: flex;
          align-items: center;
          gap: 0.85rem;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.06);
          border-radius: 10px;
          padding: 0.75rem 1rem;
        }

        .umm-payment-amount {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.15rem;
          font-weight: 700;
          color: #fff;
          letter-spacing: 0.02em;
          min-width: 64px;
        }

        .umm-payment-info {
          flex: 1;
          min-width: 0;
        }

        .umm-payment-date {
          font-size: 0.82rem;
          color: rgba(255, 255, 255, 0.55);
        }

        .umm-payment-txn {
          font-size: 0.7rem;
          color: rgba(255, 255, 255, 0.22);
          margin-top: 0.1rem;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          max-width: 240px;
          font-family: monospace;
        }

        .umm-status-pill {
          font-size: 0.67rem;
          font-weight: 700;
          letter-spacing: 0.07em;
          text-transform: uppercase;
          border-radius: 5px;
          padding: 0.2rem 0.5rem;
          flex-shrink: 0;
        }

        .umm-status-completed {
          background: rgba(111, 207, 151, 0.12);
          border: 1px solid rgba(111, 207, 151, 0.28);
          color: #6fcf97;
        }

        .umm-status-pending {
          background: rgba(212, 185, 63, 0.1);
          border: 1px solid rgba(212, 185, 63, 0.25);
          color: #d4b93f;
        }

        .umm-status-failed {
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.25);
          color: #f87171;
        }

        .umm-no-payments {
          background: rgba(255, 255, 255, 0.02);
          border: 1px dashed rgba(255, 255, 255, 0.08);
          border-radius: 10px;
          padding: 1.25rem;
          text-align: center;
          color: rgba(255, 255, 255, 0.25);
          font-size: 0.84rem;
        }

        /* ── Result count ────────────────────────────────────────────── */
        .umm-result-count {
          font-size: 0.73rem;
          color: rgba(255, 255, 255, 0.25);
          margin-bottom: 0.6rem;
          padding-left: 0.1rem;
        }
      `}</style>

            <div
                class="umm-backdrop"
                onClick={(e) => { if (e.target === e.currentTarget) props.onClose(); }}
            >
                <div class="umm-panel">

                    {/* ── Header ───────────────────────────────────────────────── */}
                    <div class="umm-header">
                        <Show when={view() === 'detail'}>
                            <button class="umm-back-btn" onClick={backToList}>
                                <IconChevronLeft />
                                Users
                            </button>
                            <span style="color: rgba(255,255,255,0.2); font-size:0.8rem;">›</span>
                        </Show>
                        <span class="umm-header-title">
                            {view() === 'list'
                                ? 'User Management'
                                : `${selectedUser()?.firstName ?? ''} ${selectedUser()?.lastName ?? ''}`}
                        </span>
                        <button class="umm-close-btn" onClick={props.onClose} aria-label="Close">
                            <IconX />
                        </button>
                    </div>

                    {/* ── Body ─────────────────────────────────────────────────── */}
                    <div class="umm-body">

                        {/* ══════════════════ LIST VIEW ══════════════════════════ */}
                        <Show when={view() === 'list'}>
                            <Show
                                when={!users.loading}
                                fallback={
                                    <div class="umm-full-loading">
                                        <div class="umm-spinner" />
                                        Loading users…
                                    </div>
                                }
                            >
                                <Show
                                    when={!users.error}
                                    fallback={
                                        <div class="umm-banner umm-banner-error">
                                            Failed to load users. {String(users.error)}
                                        </div>
                                    }
                                >
                                    {/* Search */}
                                    <div class="umm-search-wrap">
                                        <span class="umm-search-icon"><IconSearch /></span>
                                        <input
                                            class="umm-search-input"
                                            type="text"
                                            placeholder="Search by name, email, or phone…"
                                            value={search()}
                                            onInput={(e) => setSearch(e.currentTarget.value)}
                                        />
                                    </div>

                                    <Show when={search().trim()}>
                                        <div class="umm-result-count">
                                            {filteredUsers().length} result{filteredUsers().length !== 1 ? 's' : ''}
                                        </div>
                                    </Show>

                                    <div class="umm-user-list">
                                        <Show
                                            when={filteredUsers().length > 0}
                                            fallback={<div class="umm-empty">No users match your search.</div>}
                                        >
                                            <For each={filteredUsers()}>
                                                {(user) => (
                                                    <div class="umm-user-row" onClick={() => openDetail(user)}>
                                                        <div class="umm-user-avatar">{userInitials(user)}</div>
                                                        <div style="flex:1; min-width:0;">
                                                            <div class="umm-user-name">{user.firstName} {user.lastName}</div>
                                                            <div class="umm-user-meta">{user.email}</div>
                                                        </div>
                                                        <span class={`umm-role-badge ${user.role === 'admin' ? 'umm-role-admin' : 'umm-role-player'}`}>
                                                            {user.role}
                                                        </span>
                                                        <div class="umm-row-chevron"><IconChevronRight /></div>
                                                    </div>
                                                )}
                                            </For>
                                        </Show>
                                    </div>
                                </Show>
                            </Show>
                        </Show>

                        {/* ══════════════════ DETAIL VIEW ════════════════════════ */}
                        <Show when={view() === 'detail' && selectedUser() !== null}>
                            {(_) => {
                                const user = selectedUser()!;
                                return (
                                    <>
                                        {/* ── User profile ─────────────────────────────── */}
                                        <div class="umm-detail-section">
                                            <div class="umm-section-heading">
                                                <IconUser />
                                                Account
                                            </div>
                                            <div class="umm-profile-card">
                                                <div class="umm-profile-top">
                                                    <div class="umm-profile-avatar">{userInitials(user)}</div>
                                                    <div>
                                                        <div class="umm-profile-fullname">{user.firstName} {user.lastName}</div>
                                                        <div class="umm-profile-id">ID #{user.id}</div>
                                                    </div>
                                                    <span
                                                        class={`umm-role-badge ${user.role === 'admin' ? 'umm-role-admin' : 'umm-role-player'}`}
                                                        style="margin-left: auto; align-self: flex-start;"
                                                    >
                                                        {user.role}
                                                    </span>
                                                </div>
                                                <div class="umm-field-grid">
                                                    <div class="umm-field">
                                                        <div class="umm-field-label"><IconMail />Email</div>
                                                        <div class="umm-field-value">{user.email}</div>
                                                    </div>
                                                    <div class="umm-field">
                                                        <div class="umm-field-label"><IconPhone />Phone</div>
                                                        <div class={user.phoneNumber ? 'umm-field-value' : 'umm-field-value umm-field-value-muted'}>
                                                            {user.phoneNumber ?? 'Not provided'}
                                                        </div>
                                                    </div>
                                                    <div class="umm-field">
                                                        <div class="umm-field-label"><IconCalendar />Joined</div>
                                                        <div class={user.createdAt ? 'umm-field-value' : 'umm-field-value umm-field-value-muted'}>
                                                            {user.createdAt ? formatDate(user.createdAt) : '—'}
                                                        </div>
                                                    </div>
                                                    <div class="umm-field">
                                                        <div class="umm-field-label"><IconCalendar />Last updated</div>
                                                        <div class={user.updatedAt ? 'umm-field-value' : 'umm-field-value umm-field-value-muted'}>
                                                            {user.updatedAt ? formatDate(user.updatedAt) : '—'}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* ── Player profile ───────────────────────────── */}
                                        <div class="umm-detail-section">
                                            <div class="umm-section-heading">
                                                <IconTrophy />
                                                Player profile
                                            </div>
                                            <Show
                                                when={!playerId.loading && !playerProfile.loading}
                                                fallback={
                                                    <div class="umm-full-loading" style="min-height:80px;">
                                                        <div class="umm-spinner" />
                                                        Loading player profile…
                                                    </div>
                                                }
                                            >
                                                <Show
                                                    when={playerProfile() != null}
                                                    fallback={<div class="umm-no-player">No player profile registered.</div>}
                                                >
                                                    {(_) => {
                                                        const p = playerProfile()!;
                                                        return (
                                                            <div class="umm-player-card">
                                                                <div class="umm-player-row-grid">
                                                                    <div class="umm-field">
                                                                        <div class="umm-field-label"><IconTrophy />Team</div>
                                                                        <div class={p.teamId ? 'umm-field-value' : 'umm-field-value umm-field-value-muted'}>
                                                                            {p.teamId ? (teamMap().get(p.teamId)?.name ?? `Team #${p.teamId}`) : 'Unassigned'}
                                                                        </div>
                                                                    </div>
                                                                    <div class="umm-field">
                                                                        <div class="umm-field-label">Jersey #</div>
                                                                        <div class={p.jerseyNumber != null ? 'umm-field-value' : 'umm-field-value umm-field-value-muted'}>
                                                                            {p.jerseyNumber != null ? `#${p.jerseyNumber}` : '—'}
                                                                        </div>
                                                                    </div>
                                                                    <div class="umm-field">
                                                                        <div class="umm-field-label"><IconDollar />Fee remainder</div>
                                                                        <div class="umm-field-value">
                                                                            <Show
                                                                                when={(p.feeRemainder ?? 0) > 0}
                                                                                fallback={<span class="umm-fee-paid">Paid in full</span>}
                                                                            >
                                                                                <span class="umm-fee-owed">{formatCents(p.feeRemainder ?? 0)} owed</span>
                                                                            </Show>
                                                                        </div>
                                                                    </div>
                                                                    <div class="umm-field">
                                                                        <div class="umm-field-label">Player ID</div>
                                                                        <div class="umm-field-value" style="color: rgba(255,255,255,0.35); font-size:0.82rem;">#{p.id}</div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    }}
                                                </Show>
                                            </Show>
                                        </div>

                                        {/* ── Payments ─────────────────────────────────── */}
                                        <Show when={playerProfile() != null}>
                                            <div class="umm-detail-section">
                                                <div class="umm-section-heading">
                                                    <IconCreditCard />
                                                    Payment history
                                                </div>
                                                <Show
                                                    when={!payments.loading}
                                                    fallback={
                                                        <div class="umm-full-loading" style="min-height:80px;">
                                                            <div class="umm-spinner" />
                                                            Loading payments…
                                                        </div>
                                                    }
                                                >
                                                    <Show
                                                        when={(payments() ?? []).length > 0}
                                                        fallback={<div class="umm-no-payments">No payments on record.</div>}
                                                    >
                                                        <div class="umm-payments-list">
                                                            <For each={payments()}>
                                                                {(pmt) => (
                                                                    <div class="umm-payment-row">
                                                                        <div class="umm-payment-amount">{formatCents(pmt.amount)}</div>
                                                                        <div class="umm-payment-info">
                                                                            <div class="umm-payment-date">{formatDate(pmt.paymentDate)}</div>
                                                                            <div class="umm-payment-txn">{pmt.transactionId}</div>
                                                                        </div>
                                                                        <span class={`umm-status-pill umm-status-${pmt.status}`}>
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
                                    </>
                                );
                            }}
                        </Show>

                    </div>
                </div>
            </div>
        </>
    );
}
