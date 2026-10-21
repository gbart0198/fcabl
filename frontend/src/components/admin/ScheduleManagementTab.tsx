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
import { ApiError } from "@/api/client";
import { useAuth } from "@/store/auth";

// ─── Icons ────────────────────────────────────────────────────────────────────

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

const IconX = (): JSX.Element => (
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
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
);

// ─── Component ────────────────────────────────────────────────────────────────

export default function ScheduleManagementTab(): JSX.Element {
    const auth = useAuth();
    const canAccessAdmin = createMemo(
        () => !auth.isAuthLoading() && auth.isAuthenticated() && auth.isAdmin(),
    );
    const [teams] = createResource(
        () => (canAccessAdmin() ? true : undefined),
        fetchTeamsWithPlayers,
    );

    const [gamesPerTeam, setGamesPerTeam] = createSignal("");
    const [maxPerDay, setMaxPerDay] = createSignal("");
    const [startDate, setStartDate] = createSignal("");
    const [startTime, setStartTime] = createSignal("18:00");

    const [showConfirm, setShowConfirm] = createSignal(false);
    const [showComplete, setShowComplete] = createSignal(false);
    const [formError, setFormError] = createSignal("");
    const [success, setSuccess] = createSignal(false);
    const [preview, setPreview] = createSignal<CreateGamePayload[]>([]);

    const teamCount = createMemo(() => teams()?.length ?? 0);
    const minGamesPerTeam = createMemo(() => Math.max(1, teamCount() - 1));
    const maxGamesPerDay = createMemo(() =>
        Math.max(1, Math.floor(teamCount() / 2)),
    );

    var games: CreateGamePayload[] = [];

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

        const nameToId = new Map<string, number>(
            currentTeams.map((t) => [t.name, t.id]),
        );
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

        let dayIndex = 0;
        for (const [, matchups] of scheduleMap) {
            const gameDate = new Date(year, month - 1, day + dayIndex * 7);

            matchups.forEach((matchup, gameIndexOnDay) => {
                const parts = matchup.split(" vs ");
                if (parts.length !== 2) return;
                const [homeName, awayName] = parts as [string, string];

                const homeTeamId = nameToId.get(homeName);
                const awayTeamId = nameToId.get(awayName);
                if (homeTeamId == null || awayTeamId == null) return;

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

    const handleConfirmSave = () => {
        setShowConfirm(false);
        backupAndDeleteSchedule()
            .then((res) => {
                bulkCreateGames(games)
                    .then((_) => {
                        setShowComplete(true);
                    })
                    .catch((error: ApiError) => {
                        setSuccess(false);
                        setFormError(error.message);
                    });
            })
            .catch((error: ApiError) => {
                setSuccess(false);
                setFormError(error.message);
            });
    };

    const handleReset = () => {
        setSuccess(false);
        setShowComplete(false);
        setPreview([]);
        setFormError("");
    };

    return (
        <>
            {/* Confirmation inline banner */}
            <Show when={showConfirm()}>
                <div class="smt-confirm-overlay">
                    <div class="smt-confirm-box smt-danger-box">
                        <div class="smt-confirm-icon smt-danger-icon">
                            <IconAlertTriangle />
                        </div>
                        <div class="smt-confirm-content">
                            <div class="smt-confirm-title">Confirm Save Schedule</div>
                            <div class="smt-confirm-body">
                                This will save <strong>{preview().length} games</strong> across{" "}
                                <strong>{teamCount()} teams</strong> and permanently replace all
                                future scheduled games.
                                <br />
                                <br />
                                <strong>This action cannot be undone.</strong>
                            </div>
                            <div class="smt-confirm-actions">
                                <button
                                    class="smt-confirm-cancel"
                                    onClick={() => setShowConfirm(false)}
                                >
                                    Cancel
                                </button>
                                <button
                                    class="smt-confirm-proceed smt-danger-proceed"
                                    onClick={handleConfirmSave}
                                >
                                    Save Schedule
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </Show>

            {/* Completion inline banner */}
            <Show when={showComplete()}>
                <div class="smt-confirm-overlay">
                    <div class="smt-confirm-box smt-success-box">
                        <div class="smt-confirm-icon smt-success-icon">
                            <IconCheck />
                        </div>
                        <div class="smt-confirm-content">
                            <div class="smt-confirm-title">Schedule Saved</div>
                            <div class="smt-confirm-body">
                                The new schedule has been saved successfully.
                            </div>
                            <div class="smt-confirm-actions"></div>
                        </div>
                    </div>
                </div>
            </Show>

            {/* Loading */}
            <Show when={teams.loading}>
                <div class="smm-full-loading">
                    <div class="smm-spinner" />
                    Loading teams…
                </div>
            </Show>

            <Show when={!teams.loading && teams.error}>
                <div class="smm-banner-error">
                    <IconAlertTriangle />
                    Failed to load teams. Please try again.
                </div>
            </Show>

            <Show when={!teams.loading && !teams.error}>
                <Show when={!success()}>
                    {/* Form */}
                    <div>
                        <div class="smm-field-grid">
                            <div class="smm-field-group">
                                <label class="smm-label" for="smt-games-per-team">
                                    Games Per Team
                                </label>
                                <input
                                    id="smt-games-per-team"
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
                                <div class="smm-hint">Min {minGamesPerTeam()} (teams − 1)</div>
                            </div>

                            <div class="smm-field-group">
                                <label class="smm-label" for="smt-max-per-day">
                                    Max Games Per Day
                                </label>
                                <input
                                    id="smt-max-per-day"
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

                            <div class="smm-field-group">
                                <label class="smm-label" for="smt-start-date">
                                    First Day of Season
                                </label>
                                <input
                                    id="smt-start-date"
                                    class="smm-input"
                                    type="date"
                                    value={startDate()}
                                    onInput={(e) => {
                                        setStartDate(e.currentTarget.value);
                                        setFormError("");
                                    }}
                                />
                            </div>

                            <div class="smm-field-group">
                                <label class="smm-label" for="smt-start-time">
                                    Game Start Time
                                </label>
                                <input
                                    id="smt-start-time"
                                    class="smm-input"
                                    type="time"
                                    value={startTime()}
                                    onInput={(e) => {
                                        setStartTime(e.currentTarget.value);
                                        setFormError("");
                                    }}
                                />
                                <div class="smm-hint">Applied per game-slot (+1 hr each)</div>
                            </div>
                        </div>
                    </div>

                    <Show when={formError()}>
                        <div class="smm-banner-error">
                            <IconAlertTriangle />
                            <span>{formError()}</span>
                        </div>
                    </Show>

                    <button
                        class="smm-generate-btn"
                        onClick={handleGenerateClick}
                        disabled={teamCount() < 2}
                    >
                        <IconCalendar />
                        Generate Schedule
                    </button>
                </Show>

                {/* Success / Preview */}
                <Show when={success()}>
                    <div class="smm-banner-success">
                        <IconCheck />
                        <div>
                            <strong>Schedule generated successfully.</strong>
                            <br />
                            {preview().length} games are ready. Review below, then save.
                        </div>
                    </div>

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
                                                    <td style="color: var(--ink-4); font-size: 0.72rem;">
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
                                                        <span class="smm-team-pill home">{homeName}</span>
                                                    </td>
                                                    <td>
                                                        <span class="smm-vs">vs</span>
                                                    </td>
                                                    <td>
                                                        <span class="smm-team-pill away">{awayName}</span>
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

                    <div style="display:flex; gap:0.75rem; align-items:center; flex-wrap:wrap;">
                        <button
                            class="smm-generate-btn"
                            onClick={() => setShowConfirm(true)}
                        >
                            Save New Schedule
                        </button>
                        <button class="smt-reset-btn" onClick={handleReset}>
                            <IconX />
                            Start Over
                        </button>
                    </div>
                </Show>
            </Show>

            <style>{`
        /* ── Generator form ─────────────────────────────────────────────── */
        .smm-field-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 1.15rem 1.25rem;
          max-width: 660px;
          margin-bottom: 1.5rem;
        }

        .smm-field-group {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
          min-width: 0;
        }

        .smm-label {
          font-size: 0.76rem;
          font-weight: 600;
          color: var(--ink-2);
          letter-spacing: 0.01em;
        }

        .smm-input {
          width: 100%;
          height: 42px;
          padding: 0 0.75rem;
          border-radius: 9px;
          border: 1px solid var(--line-strong);
          background: var(--surface);
          color: var(--ink);
          font-family: inherit;
          font-size: 0.9rem;
        }

        .smm-input:focus {
          outline: none;
          border-color: var(--brand);
          box-shadow: 0 0 0 3px rgba(22, 87, 214, 0.12);
        }

        .smm-hint {
          font-size: 0.72rem;
          color: var(--ink-3);
          line-height: 1.4;
        }

        .smm-generate-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          padding: 0.65rem 1rem;
          border-radius: 9px;
          border: 1px solid var(--brand);
          background: var(--brand);
          color: #fff;
          font-family: inherit;
          font-size: 0.82rem;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
        }

        .smm-generate-btn:hover:not(:disabled) { background: var(--brand-dark); }

        .smm-generate-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .smm-generate-btn svg { width: 16px; height: 16px; }

        .smm-banner-error,
        .smm-banner-success {
          display: flex;
          align-items: flex-start;
          gap: 0.6rem;
          padding: 0.85rem 1rem;
          border-radius: 10px;
          font-size: 0.84rem;
          line-height: 1.45;
          margin-bottom: 1rem;
        }

        .smm-banner-error svg,
        .smm-banner-success svg {
          width: 18px;
          height: 18px;
          flex-shrink: 0;
          margin-top: 1px;
        }

        .smm-banner-error {
          background: var(--danger-soft);
          border: 1px solid #fecdca;
          color: var(--danger);
        }

        .smm-banner-success {
          background: var(--success-soft);
          border: 1px solid #abefc6;
          color: var(--success);
        }

        .smm-full-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.75rem;
          min-height: 180px;
          color: var(--ink-3);
          font-size: 0.88rem;
        }

        .smm-spinner {
          width: 20px;
          height: 20px;
          border: 2px solid var(--brand-soft);
          border-top-color: var(--brand);
          border-radius: 50%;
          animation: smmSpin 0.7s linear infinite;
        }

        @keyframes smmSpin { to { transform: rotate(360deg); } }

        .smm-section-label {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--ink-2);
          margin-bottom: 0.65rem;
        }

        .smm-preview-wrap {
          overflow-x: auto;
          border: 1px solid var(--line);
          border-radius: 12px;
          background: var(--surface);
        }

        .smm-preview-table {
          width: 100%;
          min-width: 560px;
          border-collapse: collapse;
          font-size: 0.82rem;
        }

        .smm-preview-table th {
          text-align: left;
          padding: 0.6rem 0.8rem;
          font-size: 10.5px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--ink-3);
          background: var(--surface-2);
          border-bottom: 1px solid var(--line);
        }

        .smm-preview-table td {
          padding: 0.6rem 0.8rem;
          color: var(--ink-2);
          border-bottom: 1px solid var(--line);
          white-space: nowrap;
        }

        .smm-preview-table tr:last-child td { border-bottom: 0; }

        .smm-team-pill { font-weight: 600; color: var(--ink); }

        .smm-vs {
          font-size: 0.72rem;
          color: var(--ink-4);
          text-transform: none;
          letter-spacing: 0;
        }

        .smm-divider {
          border: 0;
          border-top: 1px solid var(--line);
          margin: 1.5rem 0;
        }

        @media (max-width: 640px) {
          .smm-field-grid { grid-template-columns: 1fr; }

          .smm-preview-table {
            min-width: 0;
            font-size: 0.72rem;
          }

          .smm-preview-table th,
          .smm-preview-table td {
            padding: 0.5rem 0.4rem;
            white-space: normal;
          }

          .smm-preview-table th:nth-child(1),
          .smm-preview-table td:nth-child(1),
          .smm-preview-table th:nth-child(5),
          .smm-preview-table td:nth-child(5) {
            display: none;
          }

          .smm-preview-table th:nth-child(4),
          .smm-preview-table td:nth-child(4) {
            color: var(--ink);
            font-weight: 600;
          }
        }

        /* ── Inline confirmations ───────────────────────────────────────── */
        .smt-confirm-overlay {
          margin-bottom: 1.25rem;
          animation: smt-overlay-in 0.2s ease both;
        }

        @keyframes smt-overlay-in {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        .smt-confirm-box {
          display: flex;
          align-items: flex-start;
          gap: 1rem;
          padding: 1.25rem 1.5rem;
          border-radius: 14px;
          border: 1px solid;
        }

        .smt-danger-box {
          background: rgba(239, 68, 68, 0.07);
          border-color: rgba(239, 68, 68, 0.3);
        }

        .smt-success-box {
          background: rgba(34, 197, 94, 0.07);
          border-color: rgba(34, 197, 94, 0.3);
        }

        .smt-confirm-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          border-radius: 10px;
          flex-shrink: 0;
        }

        .smt-danger-icon {
          background: rgba(239, 68, 68, 0.15);
          color: #fca5a5;
        }

        .smt-success-icon {
          background: rgba(34, 197, 94, 0.15);
          color: #86efac;
        }

        .smt-confirm-content { flex: 1; }

        .smt-confirm-title {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.05rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: #ffffff;
          margin-bottom: 0.5rem;
        }

        .smt-confirm-body {
          font-size: 0.85rem;
          color: rgba(255, 255, 255, 0.65);
          line-height: 1.5;
          margin-bottom: 1rem;
        }

        .smt-confirm-actions {
          display: flex;
          gap: 0.75rem;
          align-items: center;
          flex-wrap: wrap;
        }

        .smt-confirm-cancel {
          padding: 0.5rem 1.1rem;
          font-size: 0.8rem;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.55);
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 8px;
          cursor: pointer;
          font-family: 'DM Sans', system-ui, sans-serif;
          transition: background 0.15s, color 0.15s;
        }

        .smt-confirm-cancel:hover {
          background: rgba(255, 255, 255, 0.10);
          color: rgba(255, 255, 255, 0.85);
        }

        .smt-confirm-proceed {
          padding: 0.5rem 1.25rem;
          font-size: 0.8rem;
          font-weight: 700;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-family: 'DM Sans', system-ui, sans-serif;
          transition: opacity 0.15s, box-shadow 0.15s;
        }

        .smt-danger-proceed {
          background: linear-gradient(135deg, #ef4444 0%, #b91c1c 100%);
          color: #ffffff;
        }

        .smt-danger-proceed:hover {
          box-shadow: 0 4px 14px rgba(239, 68, 68, 0.35);
        }

        .smt-success-proceed {
          background: linear-gradient(135deg, #22c55e 0%, #15803d 100%);
          color: #ffffff;
        }

        .smt-success-proceed:hover {
          box-shadow: 0 4px 14px rgba(34, 197, 94, 0.35);
        }

        .smt-reset-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.6rem 1.1rem;
          font-size: 0.78rem;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.45);
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.10);
          border-radius: 9px;
          cursor: pointer;
          font-family: 'DM Sans', system-ui, sans-serif;
          transition: background 0.15s, color 0.15s;
        }

        .smt-reset-btn:hover {
          background: rgba(255, 255, 255, 0.09);
          color: rgba(255, 255, 255, 0.70);
        }
      `}</style>
        </>
    );
}
