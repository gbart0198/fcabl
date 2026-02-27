import { Component, createEffect, createMemo, createResource, createSignal, For, Show } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { useAuth } from '@/store/auth';
import TeamManagementModal from '@/components/admin/TeamManagementModal';
import UserManagementModal from '@/components/admin/UserManagementModal';
import GameManagementModal from '@/components/admin/GameManagementModal';
import { fetchAllUsers, fetchTeamsWithPlayers, fetchAllPlayersWithFees } from '@/api/admin';

// ─── Icons ────────────────────────────────────────────────────────────────────

const IconUsers = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
);

const IconCalendar = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
);

const IconShield = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
);

const IconActivity = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
);

const IconDollar = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
        <line x1="12" y1="1" x2="12" y2="23" />
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
);

const IconTrophy = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
        <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
        <path d="M4 22h16" />
        <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
        <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
        <path d="M18 2H6v7a6 6 0 0 0 12 0V2z" />
    </svg>
);

const IconSettings = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
);

const IconChevronRight = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
        <polyline points="9 18 15 12 9 6" />
    </svg>
);

// ─── Data ─────────────────────────────────────────────────────────────────────

interface StatCard {
    label: string;
    value: string;
    sub: string;
    icon: () => JSX.Element;
    accent: string;
}

interface Section {
    label: string;
    description: string;
    icon: () => JSX.Element;
}

const sections: Section[] = [
    { label: 'User Management', description: 'View, edit, and manage user accounts and roles', icon: IconUsers },
    { label: 'Team Management', description: 'Create and edit teams, assign rosters', icon: IconTrophy },
    { label: 'League Settings', description: 'Configure season parameters and league-wide rules', icon: IconSettings },
];

// ─── Component ────────────────────────────────────────────────────────────────

import type { JSX } from 'solid-js';

const Admin: Component = () => {
    const auth = useAuth();
    const navigate = useNavigate();
    const [showTeamModal, setShowTeamModal] = createSignal(false);
    const [showUserModal, setShowUserModal] = createSignal(false);
    const [showGameModal, setShowGameModal] = createSignal(false);

    const [users] = createResource(fetchAllUsers);
    const [teams] = createResource(fetchTeamsWithPlayers);
    const [players] = createResource(fetchAllPlayersWithFees);

    const statCards = createMemo<StatCard[]>(() => {
        const userCount = users()?.length;
        const teamCount = teams()?.length;
        const paidCount = players()
            ? players()!.filter((p) => p.feeRemainder === 0).length
            : undefined;

        return [
            {
                label: 'Total Users',
                value: userCount != null ? String(userCount) : '—',
                sub: 'registered accounts',
                icon: IconUsers,
                accent: '#d4b93f',
            },
            {
                label: 'Active Teams',
                value: teamCount != null ? String(teamCount) : '—',
                sub: 'this season',
                icon: IconTrophy,
                accent: '#5b9bd5',
            },
            {
                label: 'Paid in Full',
                value: paidCount != null ? String(paidCount) : '—',
                sub: 'registered players',
                icon: IconDollar,
                accent: '#6fcf97',
            },
        ];
    });

    createEffect(() => {
        if (auth.isAuthLoading()) return;
        if (!auth.isAuthenticated() || !auth.isAdmin()) navigate('/');
    });

    return (
        <>
            <style>{`
        .admin-page {
          min-height: calc(100vh - 130px);
          padding: 3rem 1rem 5rem;
          font-family: 'DM Sans', system-ui, sans-serif;
          max-width: 1100px;
          margin: 0 auto;
          animation: adminFadeIn 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        @keyframes adminFadeIn {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        /* ── Header ── */
        .admin-header {
          display: flex;
          align-items: flex-end;
          gap: 1.25rem;
          margin-bottom: 2.75rem;
          padding-bottom: 2rem;
          border-bottom: 1px solid rgba(255, 255, 255, 0.07);
        }

        .admin-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          background: rgba(212, 185, 63, 0.12);
          border: 1px solid rgba(212, 185, 63, 0.3);
          color: #d4b93f;
          border-radius: 6px;
          padding: 0.25rem 0.6rem;
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          margin-bottom: 0.6rem;
        }

        .admin-title {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: clamp(2rem, 5vw, 3rem);
          font-weight: 800;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: #ffffff;
          line-height: 1;
        }

        .admin-subtitle {
          font-size: 0.88rem;
          color: rgba(255, 255, 255, 0.4);
          margin-top: 0.4rem;
          font-weight: 400;
        }

        /* ── Stat Cards ── */
        .admin-stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
          gap: 1rem;
          margin-bottom: 2.5rem;
        }

        .admin-stat-card {
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 16px;
          padding: 1.5rem 1.5rem 1.25rem;
          display: flex;
          flex-direction: column;
          gap: 0.9rem;
          position: relative;
          overflow: hidden;
          transition: border-color 0.2s ease, background 0.2s ease;
        }

        .admin-stat-card::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: 16px;
          background: linear-gradient(135deg, rgba(255,255,255,0.025) 0%, transparent 60%);
          pointer-events: none;
        }

        .admin-stat-card:hover {
          background: rgba(255, 255, 255, 0.06);
          border-color: rgba(255, 255, 255, 0.14);
        }

        .admin-stat-icon {
          width: 38px;
          height: 38px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .admin-stat-value {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 2.4rem;
          font-weight: 700;
          color: #ffffff;
          line-height: 1;
          letter-spacing: 0.02em;
        }

        .admin-stat-label {
          font-size: 0.78rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: rgba(255, 255, 255, 0.55);
        }

        .admin-stat-sub {
          font-size: 0.73rem;
          color: rgba(255, 255, 255, 0.28);
          margin-top: 0.1rem;
        }

        /* ── Section List ── */
        .admin-section-label {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 0.85rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          color: rgba(255, 255, 255, 0.3);
          margin-bottom: 0.85rem;
        }

        .admin-sections-list {
          display: flex;
          flex-direction: column;
          gap: 0.6rem;
        }

        .admin-section-row {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.07);
          border-radius: 12px;
          padding: 1.1rem 1.25rem;
          display: flex;
          align-items: center;
          gap: 1rem;
          cursor: default;
          transition: background 0.15s ease, border-color 0.15s ease;
          position: relative;
          overflow: hidden;
        }

        .admin-section-row:hover {
          background: rgba(255, 255, 255, 0.055);
          border-color: rgba(255, 255, 255, 0.13);
        }

        .admin-section-row-icon {
          width: 36px;
          height: 36px;
          min-width: 36px;
          background: rgba(212, 185, 63, 0.10);
          border: 1px solid rgba(212, 185, 63, 0.18);
          border-radius: 9px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #d4b93f;
        }

        .admin-section-row-label {
          font-size: 0.92rem;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.88);
          letter-spacing: 0.01em;
        }

        .admin-section-row-desc {
          font-size: 0.78rem;
          color: rgba(255, 255, 255, 0.33);
          margin-top: 0.15rem;
        }

        .admin-section-row-chevron {
          margin-left: auto;
          color: rgba(255, 255, 255, 0.2);
          flex-shrink: 0;
        }

        .admin-coming-soon {
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: rgba(212, 185, 63, 0.55);
          background: rgba(212, 185, 63, 0.08);
          border: 1px solid rgba(212, 185, 63, 0.15);
          border-radius: 4px;
          padding: 0.15rem 0.45rem;
          margin-left: auto;
          margin-right: 0.5rem;
          flex-shrink: 0;
        }

        /* ── Featured Action Card (Game Management) ── */
        .admin-featured-card {
          background: linear-gradient(135deg, rgba(212, 185, 63, 0.08) 0%, rgba(212, 185, 63, 0.02) 100%);
          border: 1px solid rgba(212, 185, 63, 0.2);
          border-radius: 20px;
          padding: 2rem 2.25rem;
          margin-bottom: 2.5rem;
          cursor: pointer;
          transition: all 0.2s ease;
          position: relative;
          overflow: hidden;
        }

        .admin-featured-card::before {
          content: '';
          position: absolute;
          top: 0;
          right: 0;
          width: 200px;
          height: 200px;
          background: radial-gradient(circle, rgba(212, 185, 63, 0.1) 0%, transparent 70%);
          pointer-events: none;
        }

        .admin-featured-card:hover {
          background: linear-gradient(135deg, rgba(212, 185, 63, 0.12) 0%, rgba(212, 185, 63, 0.04) 100%);
          border-color: rgba(212, 185, 63, 0.35);
          transform: translateY(-2px);
          box-shadow: 0 8px 32px rgba(212, 185, 63, 0.15);
        }

        .admin-featured-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          margin-bottom: 1rem;
        }

        .admin-featured-icon {
          width: 56px;
          height: 56px;
          border-radius: 14px;
          background: rgba(212, 185, 63, 0.15);
          border: 1px solid rgba(212, 185, 63, 0.25);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #d4b93f;
        }

        .admin-featured-icon svg {
          width: 28px;
          height: 28px;
        }

        .admin-featured-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          background: rgba(212, 185, 63, 0.15);
          border: 1px solid rgba(212, 185, 63, 0.3);
          color: #d4b93f;
          border-radius: 6px;
          padding: 0.3rem 0.65rem;
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .admin-featured-title {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.65rem;
          font-weight: 800;
          letter-spacing: 0.03em;
          text-transform: uppercase;
          color: #ffffff;
          margin-bottom: 0.4rem;
        }

        .admin-featured-desc {
          font-size: 0.95rem;
          color: rgba(255, 255, 255, 0.5);
          line-height: 1.5;
          max-width: 500px;
        }

        .admin-featured-cta {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          margin-top: 1.25rem;
          padding: 0.65rem 1.25rem;
          background: #d4b93f;
          border-radius: 10px;
          color: #000;
          font-size: 0.85rem;
          font-weight: 700;
          letter-spacing: 0.02em;
          transition: background 0.15s ease;
        }

        .admin-featured-card:hover .admin-featured-cta {
          background: #e5ca50;
        }
      `}</style>

            <div class="admin-page">

                {/* ── Header ───────────────────────────────────────────────────── */}
                <div class="admin-header">
                    <div>
                        <div class="admin-badge">
                            <IconShield />
                            Admin
                        </div>
                        <div class="admin-title">Control Panel</div>
                        <div class="admin-subtitle">League administration and management</div>
                    </div>
                </div>

                {/* ── Stat Cards ───────────────────────────────────────────────── */}
                <div class="admin-stats-grid">
                    <For each={statCards()}>
                        {(card) => (
                            <div class="admin-stat-card">
                                <div
                                    class="admin-stat-icon"
                                    style={`background: ${card.accent}18; border: 1px solid ${card.accent}30; color: ${card.accent};`}
                                >
                                    {card.icon()}
                                </div>
                                <div>
                                    <div class="admin-stat-value">{card.value}</div>
                                    <div class="admin-stat-label">{card.label}</div>
                                    <div class="admin-stat-sub">{card.sub}</div>
                                </div>
                            </div>
                        )}
                    </For>
                </div>

                {/* ── Featured: Game Management ─────────────────────────────────── */}
                <div class="admin-featured-card" onClick={() => setShowGameModal(true)}>
                    <div class="admin-featured-header">
                        <div class="admin-featured-icon">
                            <IconCalendar />
                        </div>
                    </div>
                    <div class="admin-featured-title">Game Management</div>
                    <div class="admin-featured-desc">
                        Enter game scores, update player statistics, reschedule games, and manage all league game results from one central location.
                    </div>
                    <div class="admin-featured-cta">
                        Manage Games
                        <IconChevronRight />
                    </div>
                </div>

                {/* ── Management Sections ──────────────────────────────────────── */}
                <div class="admin-section-label">Management</div>
                <div class="admin-sections-list">
                    <For each={sections}>
                        {(section) => {
                            const isActive = section.label === 'Team Management' || section.label === 'User Management';
                            return (
                                <div
                                    class="admin-section-row"
                                    style={isActive ? 'cursor: pointer;' : ''}
                                    onClick={() => {
                                        if (section.label === 'Team Management') setShowTeamModal(true);
                                        if (section.label === 'User Management') setShowUserModal(true);
                                    }}
                                >
                                    <div class="admin-section-row-icon">{section.icon()}</div>
                                    <div>
                                        <div class="admin-section-row-label">{section.label}</div>
                                        <div class="admin-section-row-desc">{section.description}</div>
                                    </div>
                                    <Show when={!isActive}>
                                        <span class="admin-coming-soon">Coming Soon</span>
                                    </Show>
                                    <div class="admin-section-row-chevron"><IconChevronRight /></div>
                                </div>
                            );
                        }}
                    </For>
                </div>

                <Show when={showTeamModal()}>
                    <TeamManagementModal onClose={() => setShowTeamModal(false)} />
                </Show>

                <Show when={showUserModal()}>
                    <UserManagementModal onClose={() => setShowUserModal(false)} />
                </Show>

                <Show when={showGameModal()}>
                    <GameManagementModal onClose={() => setShowGameModal(false)} />
                </Show>

            </div>
        </>
    );
};

export default Admin;
