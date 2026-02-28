import { Component, createEffect, createMemo, createResource, createSignal, For, Show } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { useAuth } from '@/store/auth';
import TeamManagementModal from '@/components/admin/TeamManagementModal';
import UserManagementModal from '@/components/admin/UserManagementModal';
import GameManagementModal from '@/components/admin/GameManagementModal';
import ScheduleManagementModal from '@/components/admin/ScheduleManagementModal';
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
    { label: 'Schedule Management', description: 'Generate round-robin season schedules from current teams', icon: IconCalendar },
];

// ─── Component ────────────────────────────────────────────────────────────────

import type { JSX } from 'solid-js';

const Admin: Component = () => {
    const auth = useAuth();
    const navigate = useNavigate();
    const [showTeamModal, setShowTeamModal] = createSignal(false);
    const [showUserModal, setShowUserModal] = createSignal(false);
    const [showGameModal, setShowGameModal] = createSignal(false);
    const [showScheduleModal, setShowScheduleModal] = createSignal(false);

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
                <div class="admin-featured-card" >
                    <div class="admin-featured-header">
                        <div class="admin-featured-icon">
                            <IconCalendar />
                        </div>
                    </div>
                    <div class="admin-featured-title">Game Management</div>
                    <div class="admin-featured-desc">
                        Enter game scores, update player statistics, reschedule games, and manage all league game results from one central location.
                    </div>
                    <div class="admin-featured-cta" onClick={() => setShowGameModal(true)}>
                        Manage Games
                        <IconChevronRight />
                    </div>
                </div>

                {/* ── Management Sections ──────────────────────────────────────── */}
                <div class="admin-section-label">Management</div>
                <div class="admin-sections-list">
                    <For each={sections}>
                        {(section) => {
                            const isActive = section.label === 'Team Management' || section.label === 'User Management' || section.label === 'Schedule Management';
                            return (
                                <div
                                    class="admin-section-row"
                                    style={isActive ? 'cursor: pointer;' : ''}
                                    onClick={() => {
                                        if (section.label === 'Team Management') setShowTeamModal(true);
                                        if (section.label === 'User Management') setShowUserModal(true);
                                        if (section.label === 'Schedule Management') setShowScheduleModal(true);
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

                <Show when={showScheduleModal()}>
                    <ScheduleManagementModal onClose={() => setShowScheduleModal(false)} />
                </Show>

            </div >
        </>
    );
};

export default Admin;
