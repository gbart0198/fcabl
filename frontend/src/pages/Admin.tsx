import { Component, createMemo, createResource, createSignal, For, Show, Switch, Match } from 'solid-js';
import { useAuth } from '@/store/auth';
import GameManagementTab from '@/components/admin/GameManagementTab';
import UserManagementTab from '@/components/admin/UserManagementTab';
import TeamManagementTab from '@/components/admin/TeamManagementTab';
import ScheduleManagementTab from '@/components/admin/ScheduleManagementTab';
import { fetchAllUsers, fetchTeamsWithPlayers } from '@/api/admin';
import type { JSX } from 'solid-js';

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

const IconGamepad = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
        <line x1="6" y1="12" x2="10" y2="12" />
        <line x1="8" y1="10" x2="8" y2="14" />
        <circle cx="15" cy="12" r="1" />
        <circle cx="17" cy="10" r="1" />
        <path d="M17 20H7a5 5 0 0 1-5-5V9a5 5 0 0 1 5-5h10a5 5 0 0 1 5 5v6a5 5 0 0 1-5 5z" />
    </svg>
);

// ─── Tab types ────────────────────────────────────────────────────────────────

type TabId = 'games' | 'users' | 'teams' | 'schedule';

interface Tab {
    id: TabId;
    label: string;
    icon: () => JSX.Element;
}

const TABS: Tab[] = [
    { id: 'games', label: 'Games', icon: IconGamepad },
    { id: 'users', label: 'Users', icon: IconUsers },
    { id: 'teams', label: 'Teams', icon: IconTrophy },
    { id: 'schedule', label: 'Schedule Generation', icon: IconCalendar },
];

// ─── Component ────────────────────────────────────────────────────────────────

interface StatCard {
    label: string;
    value: string;
    sub: string;
    icon: () => JSX.Element;
    accent: string;
}

const Admin: Component = () => {
    const auth = useAuth();
    const [activeTab, setActiveTab] = createSignal<TabId>('games');
    const canAccessAdmin = createMemo(
        () => !auth.isAuthLoading() && auth.isAuthenticated() && auth.isAdmin(),
    );

    const [users] = createResource(
        () => (canAccessAdmin() ? true : undefined),
        fetchAllUsers,
    );
    const [teams] = createResource(
        () => (canAccessAdmin() ? true : undefined),
        fetchTeamsWithPlayers,
    );

    const statCards = createMemo<StatCard[]>(() => {
        const userCount = users()?.length;
        const teamCount = teams()?.length;
        const paidCount = users()
            ? users()!.filter((user) => user.feeRemainder === 0).length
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

    return (
        <Show when={canAccessAdmin()}>
            <div class="admin-page">

                {/* ── Header ─────────────────────────────────────────────────── */}
                <div class="admin-header">
                    <div>
                        <div class="admin-badge">
                            <IconShield />
                            Admin
                        </div>
                        <div class="admin-title">Control Panel</div>
                        <div class="admin-subtitle">League administration and management</div>
                    </div>

                    <div class="admin-header-stats">
                        <For each={statCards()}>
                            {(card) => (
                                <div
                                    class="admin-header-stat-badge"
                                    style={`background: ${card.accent}12; border-color: ${card.accent}30; color: ${card.accent};`}
                                >
                                    <span class="admin-header-stat-badge-icon">{card.icon()}</span>
                                    <span class="admin-header-stat-badge-value">{card.value}</span>
                                    <span class="admin-header-stat-badge-label">{card.label}</span>
                                </div>
                            )}
                        </For>
                    </div>
                </div>

                {/* ── Tab Bar ────────────────────────────────────────────────── */}
                <div class="admin-tabs">
                    <For each={TABS}>
                        {(tab) => (
                            <button
                                class={`admin-tab-btn${activeTab() === tab.id ? ' active' : ''}`}
                                onClick={() => setActiveTab(tab.id)}
                            >
                                <span class="admin-tab-btn-icon">{tab.icon()}</span>
                                {tab.label}
                            </button>
                        )}
                    </For>
                </div>

                {/* ── Tab Content ────────────────────────────────────────────── */}
                <div class="admin-tab-content">
                    <Switch>
                        <Match when={activeTab() === 'games'}>
                            <GameManagementTab />
                        </Match>
                        <Match when={activeTab() === 'users'}>
                            <UserManagementTab />
                        </Match>
                        <Match when={activeTab() === 'teams'}>
                            <TeamManagementTab />
                        </Match>
                        <Match when={activeTab() === 'schedule'}>
                            <ScheduleManagementTab />
                        </Match>
                    </Switch>
                </div>
            </div>
        </Show>
    );
};

export default Admin;
