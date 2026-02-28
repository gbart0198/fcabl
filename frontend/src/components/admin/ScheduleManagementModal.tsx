import {
  createSignal,
  createResource,
  createMemo,
  Show,
  For,
  type JSX,
} from 'solid-js';
import { fetchTeamsWithPlayers } from '@/api/admin';
import { generateSchedule } from '@/utils/round-robin';

// ─── Icons ────────────────────────────────────────────────────────────────────

const IconX = (): JSX.Element => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const IconCalendar = (): JSX.Element => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);

const IconAlertTriangle = (): JSX.Element => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const IconCheck = (): JSX.Element => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const IconChevronDown = (): JSX.Element => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4">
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
  status: 'scheduled';
  homeScore: number;
  awayScore: number;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function ScheduleManagementModal(props: Props): JSX.Element {
  // ── Remote data ──────────────────────────────────────────────────────────
  const [teams] = createResource(fetchTeamsWithPlayers);

  // ── Form state ───────────────────────────────────────────────────────────
  const [gamesPerTeam, setGamesPerTeam] = createSignal('');
  const [maxPerDay, setMaxPerDay] = createSignal('');
  const [startDate, setStartDate] = createSignal('');
  const [startTime, setStartTime] = createSignal('18:00');

  // ── UI state ─────────────────────────────────────────────────────────────
  const [showConfirm, setShowConfirm] = createSignal(false);
  const [formError, setFormError] = createSignal('');
  const [success, setSuccess] = createSignal(false);
  const [preview, setPreview] = createSignal<ScheduledGame[]>([]);

  // ── Derived ──────────────────────────────────────────────────────────────
  const teamCount = createMemo(() => teams()?.length ?? 0);
  const minGamesPerTeam = createMemo(() => Math.max(1, teamCount() - 1));
  const maxGamesPerDay = createMemo(() => Math.max(1, Math.floor(teamCount() / 2)));

  // ── Validation ───────────────────────────────────────────────────────────
  const validate = (): string | null => {
    const tc = teamCount();
    if (tc < 2) return 'At least 2 teams are required to generate a schedule.';

    const gpv = parseInt(gamesPerTeam(), 10);
    if (isNaN(gpv) || gpv < minGamesPerTeam()) {
      return `Games per team must be at least ${minGamesPerTeam()} (so every team plays every other team at least once).`;
    }

    const mpd = parseInt(maxPerDay(), 10);
    if (isNaN(mpd) || mpd < 1) return 'Max games per day must be at least 1.';
    if (mpd > maxGamesPerDay()) {
      return `Max games per day cannot exceed ${maxGamesPerDay()} with ${tc} teams (floor of teams / 2).`;
    }

    if (!startDate()) return 'Please select a start date for the season.';
    if (!startTime()) return 'Please select a start time for games.';

    return null;
  };

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleGenerateClick = () => {
    setFormError('');
    const err = validate();
    if (err) {
      setFormError(err);
      return;
    }
    setShowConfirm(true);
  };

  const handleConfirm = () => {
    setShowConfirm(false);
    setFormError('');

    const currentTeams = teams();
    if (!currentTeams || currentTeams.length < 2) {
      setFormError('Teams could not be loaded.');
      return;
    }

    const teamNames = currentTeams.map((t) => t.name);
    const gpv = parseInt(gamesPerTeam(), 10);
    const mpd = parseInt(maxPerDay(), 10);

    let scheduleMap: Map<string, string[]>;
    try {
      scheduleMap = generateSchedule(currentTeams.length, gpv, teamNames, mpd);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Failed to generate schedule.');
      return;
    }

    // Build a name→id lookup
    const nameToId = new Map<string, number>(currentTeams.map((t) => [t.name, t.id]));

    // Parse base date & time
    const [year, month, day] = startDate().split('-').map(Number) as [number, number, number];
    const [hours, minutes] = startTime().split(':').map(Number) as [number, number];

    const games: ScheduledGame[] = [];

    // scheduleMap keys are "Day 1", "Day 2", ... sorted insertion-order
    let dayIndex = 0;
    for (const [, matchups] of scheduleMap) {
      // Each "day" is startDate + dayIndex * 7 calendar days
      const gameDate = new Date(year, month - 1, day + dayIndex * 7);

      matchups.forEach((matchup, gameIndexOnDay) => {
        const parts = matchup.split(' vs ');
        if (parts.length !== 2) return;
        const [homeName, awayName] = parts as [string, string];

        const homeTeamId = nameToId.get(homeName);
        const awayTeamId = nameToId.get(awayName);
        if (homeTeamId == null || awayTeamId == null) return;

        // Stagger game times: first game at startTime, subsequent games +1 hour each
        const gameTime = new Date(gameDate);
        gameTime.setHours(hours + gameIndexOnDay, minutes, 0, 0);

        games.push({
          homeTeamId,
          awayTeamId,
          gameTime: gameTime.toISOString(),
          status: 'scheduled',
          homeScore: 0,
          awayScore: 0,
        });
      });

      dayIndex++;
    }

    console.log('Generated schedule:', games);
    setPreview(games);
    setSuccess(true);
  };

  const handleCancel = () => {
    setShowConfirm(false);
  };

  const handleReset = () => {
    setSuccess(false);
    setPreview([]);
    setGamesPerTeam('');
    setMaxPerDay('');
    setStartDate('');
    setStartTime('18:00');
    setFormError('');
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <>
      <style>{`
        /* ── Backdrop ── */
        .smm-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(5, 12, 25, 0.85);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          z-index: 50;
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding: 2rem 1rem;
          overflow-y: auto;
          animation: smmBackdropIn 0.2s ease both;
        }

        @keyframes smmBackdropIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }

        /* ── Panel ── */
        .smm-panel {
          width: 100%;
          max-width: 620px;
          background: linear-gradient(160deg, #0e1e35 0%, #0a1628 100%);
          border: 1px solid rgba(255, 255, 255, 0.10);
          border-radius: 20px;
          box-shadow:
            0 0 0 1px rgba(212, 185, 63, 0.07),
            0 32px 80px rgba(0, 0, 0, 0.65),
            0 12px 32px rgba(0, 0, 0, 0.4);
          overflow: hidden;
          animation: smmPanelIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) both;
          font-family: 'DM Sans', system-ui, sans-serif;
        }

        @keyframes smmPanelIn {
          from { opacity: 0; transform: translateY(24px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0)    scale(1); }
        }

        /* ── Header ── */
        .smm-header {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 1.25rem 1.5rem;
          border-bottom: 1px solid rgba(255, 255, 255, 0.07);
        }

        .smm-header-icon {
          width: 34px;
          height: 34px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(212, 185, 63, 0.12);
          border: 1px solid rgba(212, 185, 63, 0.22);
          border-radius: 9px;
          color: #d4b93f;
          flex-shrink: 0;
        }

        .smm-header-title {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.25rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #ffffff;
          flex: 1;
        }

        .smm-close-btn {
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: rgba(255, 255, 255, 0.4);
          border-radius: 8px;
          border: 1px solid transparent;
          background: transparent;
          cursor: pointer;
          transition: color 0.15s, background 0.15s, border-color 0.15s;
          flex-shrink: 0;
        }

        .smm-close-btn:hover {
          color: rgba(255, 255, 255, 0.85);
          background: rgba(255, 255, 255, 0.07);
          border-color: rgba(255, 255, 255, 0.12);
        }

        /* ── Body ── */
        .smm-body {
          padding: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        /* ── Section label ── */
        .smm-section-label {
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.3);
          margin-bottom: 0.5rem;
        }

        /* ── Teams info bar ── */
        .smm-teams-bar {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.875rem 1rem;
          background: rgba(91, 155, 213, 0.08);
          border: 1px solid rgba(91, 155, 213, 0.18);
          border-radius: 12px;
        }

        .smm-teams-bar-icon {
          color: #5b9bd5;
          flex-shrink: 0;
        }

        .smm-teams-bar-text {
          font-size: 0.875rem;
          color: rgba(255, 255, 255, 0.75);
        }

        .smm-teams-bar-count {
          font-weight: 700;
          color: #5b9bd5;
        }

        /* ── Field grid ── */
        .smm-field-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
        }

        .smm-field-group {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }

        .smm-field-group.smm-full {
          grid-column: 1 / -1;
        }

        .smm-label {
          font-size: 0.75rem;
          font-weight: 600;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          color: rgba(255, 255, 255, 0.45);
        }

        .smm-hint {
          font-size: 0.7rem;
          color: rgba(255, 255, 255, 0.22);
          margin-top: 0.2rem;
        }

        .smm-input {
          width: 100%;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.10);
          border-radius: 9px;
          color: #ffffff;
          font-size: 0.9rem;
          font-family: 'DM Sans', system-ui, sans-serif;
          padding: 0.6rem 0.875rem;
          outline: none;
          transition: border-color 0.15s, background 0.15s, box-shadow 0.15s;
          box-sizing: border-box;
        }

        .smm-input::placeholder {
          color: rgba(255, 255, 255, 0.2);
        }

        .smm-input:focus {
          background: rgba(255, 255, 255, 0.09);
          border-color: rgba(212, 185, 63, 0.45);
          box-shadow: 0 0 0 3px rgba(212, 185, 63, 0.08);
        }

        /* ── Date/time inputs ── */
        .smm-input[type="date"],
        .smm-input[type="time"] {
          color-scheme: dark;
        }

        /* ── Error banner ── */
        .smm-banner-error {
          display: flex;
          align-items: flex-start;
          gap: 0.6rem;
          padding: 0.75rem 1rem;
          background: rgba(239, 68, 68, 0.08);
          border: 1px solid rgba(239, 68, 68, 0.22);
          border-radius: 10px;
          font-size: 0.82rem;
          color: #fca5a5;
          line-height: 1.4;
        }

        .smm-banner-error svg {
          flex-shrink: 0;
          margin-top: 1px;
          color: #f87171;
        }

        /* ── Success banner ── */
        .smm-banner-success {
          display: flex;
          align-items: flex-start;
          gap: 0.6rem;
          padding: 0.75rem 1rem;
          background: rgba(111, 207, 151, 0.08);
          border: 1px solid rgba(111, 207, 151, 0.22);
          border-radius: 10px;
          font-size: 0.875rem;
          color: #6fcf97;
          line-height: 1.4;
        }

        .smm-banner-success svg {
          flex-shrink: 0;
          margin-top: 1px;
        }

        /* ── Generate button ── */
        .smm-generate-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          width: 100%;
          padding: 0.8rem 1.5rem;
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #0a1628;
          background: linear-gradient(135deg, #d4b93f 0%, #c4a82e 100%);
          border: none;
          border-radius: 10px;
          cursor: pointer;
          transition: opacity 0.15s, transform 0.1s, box-shadow 0.15s;
          box-shadow: 0 4px 16px rgba(212, 185, 63, 0.25);
        }

        .smm-generate-btn:hover:not(:disabled) {
          opacity: 0.92;
          transform: translateY(-1px);
          box-shadow: 0 6px 20px rgba(212, 185, 63, 0.35);
        }

        .smm-generate-btn:active:not(:disabled) {
          transform: translateY(0);
        }

        .smm-generate-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
          transform: none;
          box-shadow: none;
        }

        /* ── Reset link ── */
        .smm-reset-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          padding: 0.6rem;
          font-size: 0.8rem;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.4);
          background: transparent;
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 8px;
          cursor: pointer;
          transition: color 0.15s, border-color 0.15s, background 0.15s;
        }

        .smm-reset-btn:hover {
          color: rgba(255, 255, 255, 0.75);
          border-color: rgba(255, 255, 255, 0.18);
          background: rgba(255, 255, 255, 0.04);
        }

        /* ── Divider ── */
        .smm-divider {
          border: none;
          border-top: 1px solid rgba(255, 255, 255, 0.06);
          margin: 0;
        }

        /* ── Preview table ── */
        .smm-preview-wrap {
          max-height: 260px;
          overflow-y: auto;
          scrollbar-width: thin;
          scrollbar-color: rgba(255,255,255,0.1) transparent;
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 10px;
        }

        .smm-preview-wrap::-webkit-scrollbar { width: 4px; }
        .smm-preview-wrap::-webkit-scrollbar-track { background: transparent; }
        .smm-preview-wrap::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }

        .smm-preview-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.8rem;
        }

        .smm-preview-table th {
          padding: 0.5rem 0.75rem;
          text-align: left;
          font-size: 0.65rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: rgba(255,255,255,0.3);
          background: rgba(255,255,255,0.03);
          border-bottom: 1px solid rgba(255,255,255,0.07);
          position: sticky;
          top: 0;
        }

        .smm-preview-table td {
          padding: 0.45rem 0.75rem;
          color: rgba(255,255,255,0.65);
          border-bottom: 1px solid rgba(255,255,255,0.04);
        }

        .smm-preview-table tr:last-child td {
          border-bottom: none;
        }

        .smm-preview-table tr:hover td {
          background: rgba(255,255,255,0.025);
          color: rgba(255,255,255,0.85);
        }

        .smm-team-pill {
          display: inline-block;
          padding: 0.15rem 0.5rem;
          border-radius: 5px;
          font-weight: 600;
          font-size: 0.78rem;
        }

        .smm-team-pill.home {
          background: rgba(91, 155, 213, 0.12);
          color: #7bb8e8;
        }

        .smm-team-pill.away {
          background: rgba(212, 185, 63, 0.10);
          color: #d4b93f;
        }

        .smm-vs {
          color: rgba(255,255,255,0.2);
          font-size: 0.7rem;
          margin: 0 0.3rem;
        }

        /* ── Confirm overlay ── */
        .smm-confirm-overlay {
          position: absolute;
          inset: 0;
          background: rgba(5, 12, 25, 0.7);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          z-index: 10;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1.5rem;
          border-radius: 20px;
          animation: smmBackdropIn 0.15s ease both;
        }

        .smm-confirm-card {
          width: 100%;
          max-width: 420px;
          background: linear-gradient(160deg, #12243d 0%, #0d1e34 100%);
          border: 1px solid rgba(239, 68, 68, 0.22);
          border-radius: 16px;
          padding: 1.75rem;
          box-shadow:
            0 0 0 1px rgba(239, 68, 68, 0.06),
            0 24px 64px rgba(0, 0, 0, 0.6);
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
          animation: smmPanelIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        .smm-confirm-icon {
          width: 44px;
          height: 44px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(239, 68, 68, 0.12);
          border: 1px solid rgba(239, 68, 68, 0.24);
          border-radius: 12px;
          color: #f87171;
        }

        .smm-confirm-title {
          font-family: 'Barlow Condensed', sans-serif;
          font-size: 1.15rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: #ffffff;
          margin-top: 0.25rem;
        }

        .smm-confirm-body {
          font-size: 0.875rem;
          color: rgba(255, 255, 255, 0.6);
          line-height: 1.55;
        }

        .smm-confirm-body strong {
          color: #fca5a5;
        }

        .smm-confirm-actions {
          display: flex;
          gap: 0.75rem;
          margin-top: 0.25rem;
        }

        .smm-confirm-cancel {
          flex: 1;
          padding: 0.65rem 1rem;
          font-size: 0.875rem;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.6);
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 9px;
          cursor: pointer;
          transition: background 0.15s, color 0.15s;
          font-family: 'DM Sans', system-ui, sans-serif;
        }

        .smm-confirm-cancel:hover {
          background: rgba(255, 255, 255, 0.09);
          color: rgba(255, 255, 255, 0.9);
        }

        .smm-confirm-proceed {
          flex: 1;
          padding: 0.65rem 1rem;
          font-size: 0.875rem;
          font-weight: 700;
          color: #ffffff;
          background: rgba(239, 68, 68, 0.18);
          border: 1px solid rgba(239, 68, 68, 0.35);
          border-radius: 9px;
          cursor: pointer;
          transition: background 0.15s, box-shadow 0.15s;
          font-family: 'DM Sans', system-ui, sans-serif;
        }

        .smm-confirm-proceed:hover {
          background: rgba(239, 68, 68, 0.28);
          box-shadow: 0 0 16px rgba(239, 68, 68, 0.2);
        }

        /* ── Loading ── */
        .smm-full-loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0.75rem;
          padding: 3rem;
          color: rgba(255, 255, 255, 0.3);
          font-size: 0.82rem;
        }

        .smm-spinner {
          width: 18px;
          height: 18px;
          border: 2px solid rgba(255,255,255,0.12);
          border-top-color: #d4b93f;
          border-radius: 50%;
          animation: smm-spin 0.6s linear infinite;
          display: inline-block;
        }

        @keyframes smm-spin {
          to { transform: rotate(360deg); }
        }
      `}</style>

      <div
        class="smm-backdrop"
        onClick={(e) => { if (e.target === e.currentTarget) props.onClose(); }}
      >
        <div class="smm-panel" style="position: relative;">

          {/* ── Confirmation overlay ─────────────────────────────────────────── */}
          <Show when={showConfirm()}>
            <div class="smm-confirm-overlay">
              <div class="smm-confirm-card">
                <div class="smm-confirm-icon">
                  <IconAlertTriangle />
                </div>
                <div>
                  <div class="smm-confirm-title">Confirm Schedule Generation</div>
                </div>
                <div class="smm-confirm-body">
                  This will generate a new round-robin schedule for <strong>{teamCount()} teams</strong> with{' '}
                  <strong>{gamesPerTeam()} games per team</strong>.
                  <br /><br />
                  <strong>All existing future scheduled games will be wiped</strong> and replaced with the newly generated schedule. This action cannot be undone.
                </div>
                <div class="smm-confirm-actions">
                  <button class="smm-confirm-cancel" onClick={handleCancel}>
                    Cancel
                  </button>
                  <button class="smm-confirm-proceed" onClick={handleConfirm}>
                    Generate Schedule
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
            <button class="smm-close-btn" onClick={props.onClose} aria-label="Close">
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
                  <span class="smm-teams-bar-count">{teamCount()} teams</span> currently registered
                  <Show when={teamCount() > 0}>
                    {' '}— {teams()!.map((t) => t.name).join(', ')}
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
                          setFormError('');
                        }}
                      />
                      <div class="smm-hint">Min {minGamesPerTeam()} (teams − 1)</div>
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
                          setFormError('');
                        }}
                      />
                      <div class="smm-hint">Max {maxGamesPerDay()} (floor of teams / 2)</div>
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
                          setFormError('');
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
                          setFormError('');
                        }}
                      />
                      <div class="smm-hint">Applied per game-slot (+1 hr each)</div>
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
                    {preview().length} games have been logged to the console. Ready for API integration.
                  </div>
                </div>

                {/* Preview table */}
                <div>
                  <div class="smm-section-label">Generated Games ({preview().length} total)</div>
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
                            const homeName = currentTeams?.find((t) => t.id === game.homeTeamId)?.name ?? `#${game.homeTeamId}`;
                            const awayName = currentTeams?.find((t) => t.id === game.awayTeamId)?.name ?? `#${game.awayTeamId}`;
                            return (
                              <tr>
                                <td style="color: rgba(255,255,255,0.25); font-size: 0.72rem;">{i() + 1}</td>
                                <td>{dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                                <td>{dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</td>
                                <td><span class="smm-team-pill home">{homeName}</span></td>
                                <td><span class="smm-vs">vs</span></td>
                                <td><span class="smm-team-pill away">{awayName}</span></td>
                              </tr>
                            );
                          }}
                        </For>
                      </tbody>
                    </table>
                  </div>
                </div>

                <hr class="smm-divider" />

                <button class="smm-reset-btn" onClick={handleReset}>
                  Generate Another Schedule
                </button>
              </Show>

            </Show>
          </div>
        </div>
      </div>
    </>
  );
}
