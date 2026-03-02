import {
    createSignal,
    createResource,
    createMemo,
    Show,
    For,
    type JSX,
} from "solid-js";
import { fetchTeamsWithPlayers } from "@/api/admin";
import { backupAndDeleteSchedule, bulkCreateGames } from "@/api/gameAdmin";
import { generateSchedule } from "@/utils/round-robin";
import { CreateGamePayload } from "@/types";

// ─── Icons ────────────────────────────────────────────────────────────────────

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

const IconCalendar = (): JSX.Element => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="w-5 h-5"
    >
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
);

const IconAlertTriangle = (): JSX.Element => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="w-5 h-5"
    >
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
);

const IconCheck = (): JSX.Element => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="w-5 h-5"
    >
        <polyline points="20 6 9 17 4 12" />
    </svg>
);

const IconChevronDown = (): JSX.Element => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="w-4 h-4"
    >
        <polyline points="6 9 12 15 18 9" />
    </svg>
);

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
    onClose: () => void;
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface ScheduledGame {
    homeTeamId: number;
    awayTeamId: number;
    gameTime: string;
    status: "scheduled";
    homeScore: number;
    awayScore: number;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function ScheduleManagementModal(props: Props): JSX.Element {
    // ── Remote data ──────────────────────────────────────────────────────────
    const [teams] = createResource(fetchTeamsWithPlayers);

    // ── Form state ───────────────────────────────────────────────────────────
    const [gamesPerTeam, setGamesPerTeam] = createSignal("");
    const [maxPerDay, setMaxPerDay] = createSignal("");
    const [startDate, setStartDate] = createSignal("");
    const [startTime, setStartTime] = createSignal("18:00");

    // ── UI state ─────────────────────────────────────────────────────────────
    const [showConfirm, setShowConfirm] = createSignal(false);
    const [showComplete, setShowComplete] = createSignal(false);
    const [formError, setFormError] = createSignal("");
    const [success, setSuccess] = createSignal(false);
    const [preview, setPreview] = createSignal<CreateGamePayload[]>([]);

    // ── Derived ──────────────────────────────────────────────────────────────
    const teamCount = createMemo(() => teams()?.length ?? 0);
    const minGamesPerTeam = createMemo(() => Math.max(1, teamCount() - 1));
    const maxGamesPerDay = createMemo(() =>
        Math.max(1, Math.floor(teamCount() / 2)),
    );

    var games: CreateGamePayload[] = [];

    // ── Validation ───────────────────────────────────────────────────────────
    const validate = (): string | null => {
        const tc = teamCount();
        if (tc < 2) return "At least 2 teams are required to generate a schedule.";

        const gpv = parseInt(gamesPerTeam(), 10);
        if (isNaN(gpv) || gpv < minGamesPerTeam()) {
            return `Games per team must be at least ${minGamesPerTeam()} (so every team plays every other team at least once).`;
        }

        const mpd = parseInt(maxPerDay(), 10);
        if (isNaN(mpd) || mpd < 1) return "Max games per day must be at least 1.";
        if (mpd > maxGamesPerDay()) {
            return `Max games per day cannot exceed ${maxGamesPerDay()} with ${tc} teams (floor of teams / 2).`;
        }

        if (!startDate()) return "Please select a start date for the season.";
        if (!startTime()) return "Please select a start time for games.";

        return null;
    };

    // ── Handlers ─────────────────────────────────────────────────────────────
    const handleGenerateClick = () => {
        setFormError("");
        const err = validate();
        if (err) {
            setFormError(err);
            return;
        }

        const currentTeams = teams();
        if (!currentTeams || currentTeams.length < 2) {
            setFormError("Teams could not be loaded.");
            return;
        }

        const teamNames = currentTeams.map((t) => t.name);
        const gpv = parseInt(gamesPerTeam(), 10);
        const mpd = parseInt(maxPerDay(), 10);

        let scheduleMap: Map<string, string[]>;
        try {
            scheduleMap = generateSchedule(currentTeams.length, gpv, teamNames, mpd);
        } catch (e) {
            setFormError(
                e instanceof Error ? e.message : "Failed to generate schedule.",
            );
            return;
        }

        // Build a name→id lookup
        const nameToId = new Map<string, number>(
            currentTeams.map((t) => [t.name, t.id]),
        );

        // Parse base date & time
        const [year, month, day] = startDate().split("-").map(Number) as [
            number,
            number,
            number,
        ];
        const [hours, minutes] = startTime().split(":").map(Number) as [
            number,
            number,
        ];

        const gamesPreview: CreateGamePayload[] = [];

        // scheduleMap keys are "Day 1", "Day 2", ... sorted insertion-order
        let dayIndex = 0;
        for (const [, matchups] of scheduleMap) {
            // Each "day" is startDate + dayIndex * 7 calendar days
            const gameDate = new Date(year, month - 1, day + dayIndex * 7);

            matchups.forEach((matchup, gameIndexOnDay) => {
                const parts = matchup.split(" vs ");
                if (parts.length !== 2) return;
                const [homeName, awayName] = parts as [string, string];

                const homeTeamId = nameToId.get(homeName);
                const awayTeamId = nameToId.get(awayName);
                if (homeTeamId == null || awayTeamId == null) return;

                // Stagger game times: first game at startTime, subsequent games +1 hour each
                const gameTime = new Date(gameDate);
                gameTime.setHours(hours + gameIndexOnDay, minutes, 0, 0);

                gamesPreview.push({
                    homeTeamId,
                    awayTeamId,
                    gameTime: gameTime.toISOString(),
                });
            });

            dayIndex++;
        }

        setPreview(gamesPreview);
        games = gamesPreview;
        setSuccess(true);
    };

    const handleSaveSchedule = () => {
        setShowConfirm(true);
    };

    const handleConfirmSave = () => {
        setShowConfirm(false);
        backupAndDeleteSchedule()
            .then((_) => {
                bulkCreateGames(games)
                    .then((_) => {
                        setShowComplete(true);
                    })
                    .catch((error) => {
                        setFormError(error);
                    });
            })
            .catch((error) => {
                setFormError(error);
            });
    };

    const handleCancel = () => {
        setShowConfirm(false);
    };

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <div
            class="smm-backdrop"
            onClick={(e) => {
                if (e.target === e.currentTarget) props.onClose();
            }}
        >
            <div class="smm-panel" style="position: relative;">
                {/* ── Confirmation overlay ─────────────────────────────────────────── */}
                <Show when={showConfirm()}>
                    <div class="smm-dialog-overlay">
                        <div class="smm-card smm-danger-card">
                            <div class="smm-dialog-icon smm-danger-icon">
                                <IconAlertTriangle />
                            </div>
                            <div>
                                <div class="smm-dialog-title">Confirm Save Schedule</div>
                            </div>
                            <div class="smm-dialog-body smm-danger-body">
                                This will save{" "}
                                <strong>{preview().length} games</strong> across{" "}
                                <strong>{teamCount()} teams</strong> and permanently
                                replace all future scheduled games.
                                <br />
                                <br />
                                <strong>This action cannot be undone.</strong>
                            </div>
                            <div class="smm-dialog-actions">
                                <button class="smm-dialog-cancel" onClick={handleCancel}>
                                    Cancel
                                </button>
                                <button class="smm-dialog-proceed smm-danger-proceed" onClick={handleConfirmSave}>
                                    Save Schedule
                                </button>
                            </div>
                        </div>
                    </div>
                </Show>
                <Show when={showComplete()}>
                    <div class="smm-dialog-overlay">
                        <div class="smm-card smm-success-card">
                            <div class="smm-dialog-icon smm-success-icon">
                                <IconCheck />
                            </div>
                            <div>
                                <div class="smm-dialog-title">Schedule Saved</div>
                            </div>
                            <div class="smm-dialog-body">
                                The new schedule has been saved successfully.
                            </div>
                            <div class="smm-dialog-actions">
                                <button
                                    class="smm-dialog-proceed smm-success-proceed"
                                    onClick={() => {
                                        setShowComplete(false);
                                        props.onClose();
                                    }}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </Show>


                {/* ── Header ──────────────────────────────────────────────────────── */}
                <div class="smm-header">
                    <div class="smm-header-icon">
                        <IconCalendar />
                    </div>
                    <span class="smm-header-title">Schedule Management</span>
                    <button
                        class="smm-close-btn"
                        onClick={props.onClose}
                        aria-label="Close"
                    >
                        <IconX />
                    </button>
                </div>

                {/* ── Body ────────────────────────────────────────────────────────── */}
                <div class="smm-body">
                    {/* Loading teams */}
                    <Show when={teams.loading}>
                        <div class="smm-full-loading">
                            <div class="smm-spinner" />
                            Loading teams…
                        </div>
                    </Show>

                    <Show when={!teams.loading && teams.error}>
                        <div class="smm-banner-error">
                            <IconAlertTriangle />
                            Failed to load teams. Please close and try again.
                        </div>
                    </Show>

                    <Show when={!teams.loading && !teams.error}>
                        {/* ── Teams info bar ────────────────────────────────────────── */}
                        <div class="smm-teams-bar">
                            <div class="smm-teams-bar-icon">
                                <IconChevronDown />
                            </div>
                            <div class="smm-teams-bar-text">
                                <span class="smm-teams-bar-count">{teamCount()} teams</span>{" "}
                                currently registered
                                <Show when={teamCount() > 0}>
                                    {" "}
                                    —{" "}
                                    {teams()!
                                        .map((t) => t.name)
                                        .join(", ")}
                                </Show>
                            </div>
                        </div>

                        <Show when={!success()}>
                            {/* ── Form ─────────────────────────────────────────────── */}
                            <div>
                                <div class="smm-section-label">Schedule Parameters</div>
                                <div class="smm-field-grid">
                                    {/* Games per team */}
                                    <div class="smm-field-group">
                                        <label class="smm-label" for="smm-games-per-team">
                                            Games Per Team
                                        </label>
                                        <input
                                            id="smm-games-per-team"
                                            class="smm-input"
                                            type="number"
                                            min={minGamesPerTeam()}
                                            value={gamesPerTeam()}
                                            placeholder={String(minGamesPerTeam())}
                                            onInput={(e) => {
                                                setGamesPerTeam(e.currentTarget.value);
                                                setFormError("");
                                            }}
                                        />
                                        <div class="smm-hint">
                                            Min {minGamesPerTeam()} (teams − 1)
                                        </div>
                                    </div>

                                    {/* Max games per day */}
                                    <div class="smm-field-group">
                                        <label class="smm-label" for="smm-max-per-day">
                                            Max Games Per Day
                                        </label>
                                        <input
                                            id="smm-max-per-day"
                                            class="smm-input"
                                            type="number"
                                            min={1}
                                            max={maxGamesPerDay()}
                                            value={maxPerDay()}
                                            placeholder={String(maxGamesPerDay())}
                                            onInput={(e) => {
                                                setMaxPerDay(e.currentTarget.value);
                                                setFormError("");
                                            }}
                                        />
                                        <div class="smm-hint">
                                            Max {maxGamesPerDay()} (floor of teams / 2)
                                        </div>
                                    </div>

                                    {/* Start date */}
                                    <div class="smm-field-group">
                                        <label class="smm-label" for="smm-start-date">
                                            First Day of Season
                                        </label>
                                        <input
                                            id="smm-start-date"
                                            class="smm-input"
                                            type="date"
                                            value={startDate()}
                                            onInput={(e) => {
                                                setStartDate(e.currentTarget.value);
                                                setFormError("");
                                            }}
                                        />
                                    </div>

                                    {/* Start time */}
                                    <div class="smm-field-group">
                                        <label class="smm-label" for="smm-start-time">
                                            Game Start Time
                                        </label>
                                        <input
                                            id="smm-start-time"
                                            class="smm-input"
                                            type="time"
                                            value={startTime()}
                                            onInput={(e) => {
                                                setStartTime(e.currentTarget.value);
                                                setFormError("");
                                            }}
                                        />
                                        <div class="smm-hint">
                                            Applied per game-slot (+1 hr each)
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Error */}
                            <Show when={formError()}>
                                <div class="smm-banner-error">
                                    <IconAlertTriangle />
                                    <span>{formError()}</span>
                                </div>
                            </Show>

                            {/* Action */}
                            <button
                                class="smm-generate-btn"
                                onClick={handleGenerateClick}
                                disabled={teamCount() < 2}
                            >
                                <IconCalendar />
                                Generate Schedule
                            </button>
                        </Show>

                        {/* ── Success state ─────────────────────────────────────────── */}
                        <Show when={success()}>
                            <div class="smm-banner-success">
                                <IconCheck />
                                <div>
                                    <strong>Schedule generated successfully.</strong>
                                    <br />
                                    {preview().length} games have been created. Ready to save
                                    after review.
                                </div>
                            </div>

                            {/* Preview table */}
                            <div>
                                <div class="smm-section-label">
                                    Generated Games ({preview().length} total)
                                </div>
                                <div class="smm-preview-wrap">
                                    <table class="smm-preview-table">
                                        <thead>
                                            <tr>
                                                <th>#</th>
                                                <th>Date</th>
                                                <th>Time</th>
                                                <th>Home</th>
                                                <th></th>
                                                <th>Away</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <For each={preview()}>
                                                {(game, i) => {
                                                    const dt = new Date(game.gameTime);
                                                    const currentTeams = teams();
                                                    const homeName =
                                                        currentTeams?.find((t) => t.id === game.homeTeamId)
                                                            ?.name ?? `#${game.homeTeamId}`;
                                                    const awayName =
                                                        currentTeams?.find((t) => t.id === game.awayTeamId)
                                                            ?.name ?? `#${game.awayTeamId}`;
                                                    return (
                                                        <tr>
                                                            <td style="color: rgba(255,255,255,0.25); font-size: 0.72rem;">
                                                                {i() + 1}
                                                            </td>
                                                            <td>
                                                                {dt.toLocaleDateString("en-US", {
                                                                    month: "short",
                                                                    day: "numeric",
                                                                    year: "numeric",
                                                                })}
                                                            </td>
                                                            <td>
                                                                {dt.toLocaleTimeString("en-US", {
                                                                    hour: "numeric",
                                                                    minute: "2-digit",
                                                                })}
                                                            </td>
                                                            <td>
                                                                <span class="smm-team-pill home">
                                                                    {homeName}
                                                                </span>
                                                            </td>
                                                            <td>
                                                                <span class="smm-vs">vs</span>
                                                            </td>
                                                            <td>
                                                                <span class="smm-team-pill away">
                                                                    {awayName}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    );
                                                }}
                                            </For>
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <hr class="smm-divider" />

                            <button class="smm-generate-btn" onClick={handleSaveSchedule}>
                                Save New Schedule
                            </button>
                        </Show>
                    </Show>
                </div>
            </div>
        </div>
    );
}
