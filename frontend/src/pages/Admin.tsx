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
    { id: 'schedule', label: 'Schedule', icon: IconCalendar },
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
                accent: '#1657D6',
            },
            {
                label: 'Active Teams',
                value: teamCount != null ? String(teamCount) : '—',
                sub: 'this season',
                icon: IconTrophy,
                accent: '#E8962E',
            },
            {
                label: 'Paid in Full',
                value: paidCount != null ? String(paidCount) : '—',
                sub: 'registered players',
                icon: IconDollar,
                accent: '#039855',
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
                        <div class="admin-title">League admin</div>
                        <div class="admin-subtitle">Manage games, players, teams, and the season schedule.</div>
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

                <style>{`
                    .admin-page {
                        width: min(100%, 1180px);
                        margin: 0 auto;
                        padding: 22px 16px 48px;
                    }

                    @media (min-width: 768px) {
                        .admin-page { padding: 32px 24px 64px; }
                    }

                    .admin-header {
                        display: flex;
                        flex-direction: column;
                        gap: 18px;
                        padding-bottom: 18px;
                        border-bottom: 1px solid var(--line);
                    }

                    @media (min-width: 900px) {
                        .admin-header {
                            flex-direction: row;
                            align-items: flex-end;
                            justify-content: space-between;
                            gap: 32px;
                        }
                    }

                    .admin-badge {
                        display: inline-flex;
                        align-items: center;
                        gap: 5px;
                        margin-bottom: 8px;
                        color: var(--brand);
                        font-size: 11px;
                        font-weight: 600;
                        letter-spacing: 0.06em;
                        text-transform: uppercase;
                    }

                    .admin-badge svg { width: 13px; height: 13px; }

                    .admin-title {
                        font-family: 'Inter Tight', sans-serif;
                        font-size: 30px;
                        font-weight: 600;
                        letter-spacing: -0.035em;
                        color: var(--ink);
                    }

                    @media (min-width: 768px) {
                        .admin-title { font-size: 36px; }
                    }

                    .admin-subtitle {
                        margin-top: 4px;
                        color: var(--ink-3);
                        font-size: 14px;
                    }

                    .admin-header-stats {
                        display: grid;
                        grid-template-columns: repeat(3, minmax(0, 1fr));
                        gap: 8px;
                    }

                    @media (min-width: 900px) {
                        .admin-header-stats { min-width: 420px; }
                    }

                    .admin-header-stat-badge {
                        display: flex;
                        flex-direction: column;
                        gap: 1px;
                        padding: 9px 10px;
                        border: 1px solid var(--line);
                        border-radius: 10px;
                        min-width: 0;
                    }

                    .admin-header-stat-badge-icon { display: none; }

                    .admin-header-stat-badge-value {
                        font-family: 'Inter Tight', sans-serif;
                        font-size: 20px;
                        font-weight: 600;
                        letter-spacing: -0.02em;
                        color: var(--ink);
                        font-variant-numeric: tabular-nums;
                    }

                    .admin-header-stat-badge-label {
                        overflow: hidden;
                        text-overflow: ellipsis;
                        white-space: nowrap;
                        color: var(--ink-3);
                        font-size: 10.5px;
                        font-weight: 500;
                    }

                    .admin-tabs {
                        display: flex;
                        gap: 4px;
                        margin: 18px 0 16px;
                        padding-bottom: 1px;
                        border-bottom: 1px solid var(--line);
                        overflow-x: auto;
                        scrollbar-width: none;
                    }

                    .admin-tabs::-webkit-scrollbar { display: none; }

                    .admin-tab-btn {
                        position: relative;
                        display: inline-flex;
                        align-items: center;
                        gap: 6px;
                        padding: 9px 11px 11px;
                        border: 0;
                        background: transparent;
                        color: var(--ink-3);
                        font-size: 13px;
                        font-weight: 500;
                        white-space: nowrap;
                        transition: color 150ms ease;
                    }

                    .admin-tab-btn:hover { color: var(--ink); }

                    .admin-tab-btn.active {
                        color: var(--ink);
                        font-weight: 600;
                    }

                    .admin-tab-btn.active::after {
                        content: '';
                        position: absolute;
                        left: 8px;
                        right: 8px;
                        bottom: -1px;
                        height: 2px;
                        border-radius: 2px;
                        background: var(--ink);
                    }

                    .admin-tab-btn-icon { display: inline-flex; }
                    .admin-tab-btn-icon svg { width: 15px; height: 15px; }

                    .admin-tab-content { min-width: 0; }

                    .admin-page .gmt-mobile-filter-toggle {
                        background: var(--surface) !important;
                        border: 1px solid var(--line-strong) !important;
                        color: var(--ink-2) !important;
                        border-radius: 9px !important;
                        text-transform: none !important;
                        letter-spacing: 0 !important;
                        font-size: 12.5px !important;
                        font-weight: 500 !important;
                    }

                    .admin-page .gmt-game-playoff {
                        background: var(--accent-soft) !important;
                        border-color: #fedf89 !important;
                        color: #8a4b0f !important;
                        text-transform: none !important;
                        letter-spacing: 0 !important;
                    }

                    .admin-page .gmt-team-score,
                    .admin-page .gmt-game-date-num {
                        font-family: 'Inter Tight', sans-serif !important;
                    }

                    /* Shared surfaces */
                    .admin-page .gmt-filters,
                    .admin-page .umt-filters-row,
                    .admin-page .gmt-game-card,
                    .admin-page .umt-user-row,
                    .admin-page .tmt-team-row,
                    .admin-page .tem-roster,
                    .admin-page .udm-profile-card,
                    .admin-page .udm-player-card,
                    .admin-page .egm-card,
                    .admin-page .esm-team-card,
                    .admin-page .smm-preview-wrap {
                        background: var(--surface) !important;
                        border-color: var(--line) !important;
                        color: var(--ink) !important;
                    }

                    .admin-page .gmt-game-card:hover,
                    .admin-page .umt-user-row:hover,
                    .admin-page .tmt-team-row:hover,
                    .admin-page .tem-player-row:hover {
                        background: var(--surface-2) !important;
                    }

                    /* Panels and modals */
                    .admin-page .agm-modal,
                    .admin-page .egm-modal,
                    .admin-page .esm-modal,
                    .admin-page .udm-panel,
                    .admin-page .tem-panel,
                    .admin-page .smt-confirm-box {
                        background: var(--surface) !important;
                        border: 1px solid var(--line) !important;
                        color: var(--ink) !important;
                        box-shadow: var(--shadow-lg) !important;
                    }

                    .admin-page .agm-header,
                    .admin-page .egm-header,
                    .admin-page .esm-header,
                    .admin-page .udm-header,
                    .admin-page .tem-header,
                    .admin-page .agm-footer,
                    .admin-page .egm-footer,
                    .admin-page .esm-footer {
                        background: var(--surface) !important;
                        border-color: var(--line) !important;
                        color: var(--ink) !important;
                    }

                    .admin-page .agm-body,
                    .admin-page .egm-body,
                    .admin-page .esm-body,
                    .admin-page .udm-body,
                    .admin-page .tem-body {
                        background: var(--surface) !important;
                        color: var(--ink) !important;
                    }

                    .admin-page .agm-overlay,
                    .admin-page .egm-overlay,
                    .admin-page .esm-overlay,
                    .admin-page .udm-overlay,
                    .admin-page .tem-backdrop,
                    .admin-page .smt-confirm-overlay {
                        background: rgba(16, 24, 40, 0.48) !important;
                        backdrop-filter: blur(2px);
                    }

                    .admin-page .agm-title,
                    .admin-page .egm-title,
                    .admin-page .esm-title,
                    .admin-page .udm-header-title,
                    .admin-page .tem-header-title,
                    .admin-page .smt-confirm-title,
                    .admin-page .gmt-team-name,
                    .admin-page .umt-user-name,
                    .admin-page .tmt-team-name,
                    .admin-page .tem-player-name,
                    .admin-page .udm-profile-fullname {
                        color: var(--ink) !important;
                    }

                    .admin-page .agm-label,
                    .admin-page .egm-subtitle,
                    .admin-page .esm-subtitle,
                    .admin-page .gmt-filter-label,
                    .admin-page .gmt-game-date-month,
                    .admin-page .gmt-vs,
                    .admin-page .umt-user-meta,
                    .admin-page .umt-filter-label,
                    .admin-page .tmt-team-meta,
                    .admin-page .tem-section-label,
                    .admin-page .udm-field-label,
                    .admin-page .udm-profile-id,
                    .admin-page .udm-payment-date,
                    .admin-page .udm-payment-txn,
                    .admin-page .smm-label,
                    .admin-page .smm-hint {
                        color: var(--ink-3) !important;
                    }

                    /* Inputs */
                    .admin-page .gmt-select,
                    .admin-page .gmt-search,
                    .admin-page .umt-search-input,
                    .admin-page .umt-filter-select,
                    .admin-page .tem-input,
                    .admin-page .tem-jersey-input,
                    .admin-page .tem-search-input,
                    .admin-page .agm-select,
                    .admin-page .agm-input,
                    .admin-page .esm-input,
                    .admin-page .esm-select,
                    .admin-page .egm-date-input,
                    .admin-page .egm-team-select,
                    .admin-page .egm-score-num,
                    .admin-page .egm-score-readonly,
                    .admin-page .smm-input {
                        background: var(--surface) !important;
                        color: var(--ink) !important;
                        border: 1px solid var(--line-strong) !important;
                        border-radius: 9px !important;
                    }

                    .admin-page .gmt-select:focus,
                    .admin-page .gmt-search:focus,
                    .admin-page .umt-search-input:focus,
                    .admin-page .umt-filter-select:focus,
                    .admin-page .tem-input:focus,
                    .admin-page .tem-jersey-input:focus,
                    .admin-page .tem-search-input:focus,
                    .admin-page .agm-select:focus,
                    .admin-page .agm-input:focus,
                    .admin-page .esm-input:focus,
                    .admin-page .esm-select:focus,
                    .admin-page .egm-date-input:focus,
                    .admin-page .egm-team-select:focus,
                    .admin-page .egm-score-num:focus,
                    .admin-page .smm-input:focus {
                        outline: none !important;
                        border-color: var(--brand) !important;
                        box-shadow: 0 0 0 3px rgba(22, 87, 214, 0.12) !important;
                    }

                    .admin-page .gmt-select option,
                    .admin-page .agm-select option,
                    .admin-page .esm-select option,
                    .admin-page .egm-team-select option {
                        background: var(--surface) !important;
                        color: var(--ink) !important;
                    }

                    /* Primary buttons */
                    .admin-page .gmt-add-game-btn,
                    .admin-page .agm-save-btn,
                    .admin-page .egm-save,
                    .admin-page .esm-save,
                    .admin-page .tem-save-btn,
                    .admin-page .smm-generate-btn,
                    .admin-page .smt-confirm-proceed,
                    .admin-page .tem-add-btn,
                    .admin-page .tem-jersey-save-btn {
                        background: var(--brand) !important;
                        border: 1px solid var(--brand) !important;
                        color: #fff !important;
                        border-radius: 9px !important;
                    }

                    .admin-page .gmt-add-game-btn:hover,
                    .admin-page .agm-save-btn:hover:not(:disabled),
                    .admin-page .egm-save:hover:not(:disabled),
                    .admin-page .esm-save:hover:not(:disabled),
                    .admin-page .tem-save-btn:hover:not(:disabled),
                    .admin-page .smm-generate-btn:hover:not(:disabled),
                    .admin-page .smt-confirm-proceed:hover,
                    .admin-page .tem-add-btn:hover:not(:disabled) {
                        background: var(--brand-dark) !important;
                        border-color: var(--brand-dark) !important;
                    }

                    .admin-page .gmt-action-btn,
                    .admin-page .gmt-page-btn,
                    .admin-page .umt-page-btn,
                    .admin-page .tem-remove-btn,
                    .admin-page .egm-del-btn,
                    .admin-page .agm-cancel-btn,
                    .admin-page .smt-confirm-cancel,
                    .admin-page .smt-reset-btn {
                        background: var(--surface) !important;
                        border: 1px solid var(--line-strong) !important;
                        color: var(--ink-2) !important;
                        border-radius: 8px !important;
                    }

                    .admin-page .gmt-action-btn:hover,
                    .admin-page .gmt-page-btn:hover:not(:disabled),
                    .admin-page .umt-page-btn:hover:not(:disabled),
                    .admin-page .agm-cancel-btn:hover,
                    .admin-page .smt-confirm-cancel:hover,
                    .admin-page .smt-reset-btn:hover {
                        background: var(--surface-2) !important;
                        color: var(--ink) !important;
                    }

                    .admin-page .tem-remove-btn,
                    .admin-page .egm-del-btn {
                        color: var(--danger) !important;
                        border-color: #fecdca !important;
                        background: var(--danger-soft) !important;
                    }

                    .admin-page .smt-danger-proceed {
                        background: var(--danger) !important;
                        border-color: var(--danger) !important;
                    }

                    /* Badges */
                    .admin-page .umt-role-admin,
                    .admin-page .udm-role-admin {
                        background: var(--brand-soft) !important;
                        color: var(--brand) !important;
                        border-color: #c7d7fe !important;
                    }

                    .admin-page .umt-role-player,
                    .admin-page .udm-role-player {
                        background: var(--surface-2) !important;
                        color: var(--ink-2) !important;
                        border-color: var(--line) !important;
                    }

                    .admin-page .umt-paid-badge,
                    .admin-page .umt-role-verified,
                    .admin-page .udm-fee-paid {
                        background: var(--success-soft) !important;
                        color: var(--success) !important;
                        border-color: #abefc6 !important;
                    }

                    .admin-page .udm-fee-owed { color: var(--danger) !important; }

                    .admin-page .udm-status-completed { background: var(--success-soft) !important; color: var(--success) !important; }
                    .admin-page .udm-status-pending { background: var(--accent-soft) !important; color: #8a4b0f !important; }
                    .admin-page .udm-status-failed { background: var(--danger-soft) !important; color: var(--danger) !important; }

                    /* Schedule generation tab */
                    .admin-page .smt-confirm-box,
                    .admin-page .smt-danger-box,
                    .admin-page .smt-success-box {
                        background: var(--surface) !important;
                        border: 1px solid var(--line) !important;
                        box-shadow: var(--shadow-sm) !important;
                    }

                    .admin-page .smt-confirm-title {
                        font-family: 'Inter Tight', sans-serif !important;
                        color: var(--ink) !important;
                        text-transform: none !important;
                        letter-spacing: -0.01em !important;
                        font-size: 16px !important;
                    }

                    .admin-page .smt-confirm-body {
                        color: var(--ink-2) !important;
                    }

                    .admin-page .smt-danger-icon {
                        background: var(--danger-soft) !important;
                        color: var(--danger) !important;
                    }

                    .admin-page .smt-success-icon {
                        background: var(--success-soft) !important;
                        color: var(--success) !important;
                    }

                    .admin-page .smt-confirm-cancel,
                    .admin-page .smt-reset-btn {
                        background: var(--surface) !important;
                        border: 1px solid var(--line-strong) !important;
                        color: var(--ink-2) !important;
                        text-transform: none !important;
                        letter-spacing: 0 !important;
                        font-family: inherit !important;
                    }

                    .admin-page .smt-confirm-cancel:hover,
                    .admin-page .smt-reset-btn:hover {
                        background: var(--surface-2) !important;
                        color: var(--ink) !important;
                    }

                    .admin-page .smt-danger-proceed {
                        background: var(--danger) !important;
                        color: #fff !important;
                        text-transform: none !important;
                        letter-spacing: 0 !important;
                        font-family: inherit !important;
                    }

                    .admin-page .smt-success-proceed {
                        background: var(--success) !important;
                        color: #fff !important;
                    }

                    .admin-page .smm-section-label {
                        color: var(--ink-3) !important;
                        text-transform: uppercase !important;
                        letter-spacing: 0.06em !important;
                        font-size: 10.5px !important;
                        font-weight: 600 !important;
                    }

                    .admin-page .smm-divider {
                        border-color: var(--line) !important;
                    }

                    .admin-page .smm-full-loading {
                        color: var(--ink-3) !important;
                    }

                    .admin-page .smm-vs {
                        color: var(--ink-4) !important;
                        text-transform: none !important;
                        letter-spacing: 0 !important;
                    }

                    /* Table */
                    .admin-page .smm-preview-table th {
                        background: var(--surface-2) !important;
                        color: var(--ink-3) !important;
                        border-color: var(--line) !important;
                    }

                    .admin-page .smm-preview-table td {
                        color: var(--ink-2) !important;
                        border-color: var(--line) !important;
                    }

                    .admin-page .smm-team-pill {
                        display: inline-block;
                        padding: 2px 6px;
                        border-radius: 5px;
                    }

                    .admin-page .smm-team-pill.home { background: var(--brand-soft) !important; color: var(--brand) !important; }
                    .admin-page .smm-team-pill.away { background: var(--surface-2) !important; color: var(--ink-2) !important; }

                    /* Misc surfaces */
                    .admin-page .tem-roster,
                    .admin-page .tem-available-list,
                    .admin-page .udm-detail-section {
                        border-color: var(--line) !important;
                    }

                    .admin-page .tem-banner-success,
                    .admin-page .smm-banner-success,
                    .admin-page .agm-success-banner {
                        background: var(--success-soft) !important;
                        color: var(--success) !important;
                        border-color: #abefc6 !important;
                    }

                    .admin-page .tem-banner-error,
                    .admin-page .smm-banner-error,
                    .admin-page .umt-banner-error,
                    .admin-page .tmt-error-banner,
                    .admin-page .egm-validation,
                    .admin-page .egm-inline-error,
                    .admin-page .agm-inline-error,
                    .admin-page .tem-player-error {
                        background: var(--danger-soft) !important;
                        color: var(--danger) !important;
                        border-color: #fecdca !important;
                    }

                    .admin-page .gmt-empty,
                    .admin-page .umt-empty,
                    .admin-page .tmt-empty-state,
                    .admin-page .tem-roster-empty,
                    .admin-page .tem-available-none,
                    .admin-page .udm-no-payments,
                    .admin-page .udm-no-player {
                        color: var(--ink-3) !important;
                    }

                    .admin-page .gmt-spinner,
                    .admin-page .umt-spinner,
                    .admin-page .tmt-spinner,
                    .admin-page .tem-spinner,
                    .admin-page .tem-op-spinner,
                    .admin-page .egm-spinner {
                        border-color: var(--line) !important;
                        border-top-color: var(--brand) !important;
                    }
                `}</style>
            </div>
        </Show>
    );
};

export default Admin;
