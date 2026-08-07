import {
  createSignal,
  createMemo,
  onMount,
  Index,
  Show,
  type JSX,
} from "solid-js";
import { Portal } from "solid-js/web";
import { ApiError } from "@/api/client";
import {
  fetchGameById,
  updateGame,
  deleteGame,
  createGameDetail,
  updateGameDetail,
  deleteGameDetail,
  fetchTeamRoster,
} from "@/api/gameAdmin";
import { enqueueToast } from "@/store/toast";
import type { AdminGame, GameDetail, GameStatus } from "@/types";
import {
  IconX,
  IconTrash,
  IconAlertTriangle,
  IconCalendar,
  IconArrowLeft,
} from "@/icons";

const toLocalDateTimeInput = (iso: string): string => {
  const d = new Date(iso);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

interface PlayerMeta {
  userId: number;
  firstName: string;
  lastName: string;
  jerseyNumber?: number;
  detailId?: number;
}

interface Props {
  gameId: number;
  onClose: () => void;
  onDeleted: () => void;
}

export default function EditGameModal(props: Props): JSX.Element {
  const [step, setStep] = createSignal<1 | 2>(1);
  const [game, setGame] = createSignal<AdminGame | null>(null);
  const [loading, setLoading] = createSignal(true);
  const [savingGame, setSavingGame] = createSignal(false);
  const [savingDetails, setSavingDetails] = createSignal(false);
  const [deleting, setDeleting] = createSignal(false);
  const [saveError, setSaveError] = createSignal("");
  const [deleteConfirm, setDeleteConfirm] = createSignal(false);

  const [homeScore, setHomeScore] = createSignal(0);
  const [awayScore, setAwayScore] = createSignal(0);
  const [status, setStatus] = createSignal<GameStatus>("scheduled");
  const [gameTime, setGameTime] = createSignal("");

  const [homePlayers, setHomePlayers] = createSignal<PlayerMeta[]>([]);
  const [awayPlayers, setAwayPlayers] = createSignal<PlayerMeta[]>([]);
  const [homeScores, setHomeScores] = createSignal<number[]>([]);
  const [awayScores, setAwayScores] = createSignal<number[]>([]);
  const [homeDirty, setHomeDirty] = createSignal<Set<number>>(new Set());
  const [awayDirty, setAwayDirty] = createSignal<Set<number>>(new Set());

  const homeSum = createMemo(() => homeScores().reduce((s, v) => s + v, 0));
  const awaySum = createMemo(() => awayScores().reduce((s, v) => s + v, 0));
  const homeValid = createMemo(() => homeSum() === homeScore());
  const awayValid = createMemo(() => awaySum() === awayScore());
  const canSaveDetails = createMemo(() => homeValid() && awayValid() && !savingDetails());

  onMount(async () => {
    try {
      const g = await fetchGameById(props.gameId);
      setGame(g);
      setHomeScore(g.homeScore);
      setAwayScore(g.awayScore);
      setStatus(g.status);
      setGameTime(toLocalDateTimeInput(g.gameTime));

      const [homeRoster, awayRoster] = await Promise.all([
        fetchTeamRoster(g.homeTeamId),
        fetchTeamRoster(g.awayTeamId),
      ]);

      const existingHome = new Map((g.homeStats ?? []).map((s) => [s.userId, s]));
      const existingAway = new Map((g.awayStats ?? []).map((s) => [s.userId, s]));

      const sortByJersey = <T extends { jerseyNumber?: number; lastName?: string; firstName?: string }>(a: T, b: T) => {
        if (a.jerseyNumber != null && b.jerseyNumber != null) return a.jerseyNumber - b.jerseyNumber;
        if (a.jerseyNumber != null) return -1;
        if (b.jerseyNumber != null) return 1;
        return `${a.lastName ?? ""}${a.firstName ?? ""}`.localeCompare(`${b.lastName ?? ""}${b.firstName ?? ""}`);
      };

      const buildRoster = (roster: { id: number; firstName: string; lastName: string; jerseyNumber?: number }[], stats: Map<number, { id: number; score: number }>) => {
        const sorted = roster.map((p) => ({
          userId: p.id,
          firstName: p.firstName,
          lastName: p.lastName,
          jerseyNumber: p.jerseyNumber,
          detailId: stats.get(p.id)?.id,
        })).sort(sortByJersey);
        return {
          players: sorted,
          scores: sorted.map((p) => stats.get(p.id)?.score ?? 0),
        };
      };

      const homeResult = buildRoster(homeRoster, existingHome);
      const awayResult = buildRoster(awayRoster, existingAway);

      setHomePlayers(homeResult.players);
      setHomeScores(homeResult.scores);
      setAwayPlayers(awayResult.players);
      setAwayScores(awayResult.scores);
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : "Failed to load game");
    } finally {
      setLoading(false);
    }
  });

  const updateHomeScore = (idx: number, val: number) => {
    const clamped = Math.max(0, val);
    setHomeScores((prev) => prev.map((s, i) => (i === idx ? clamped : s)));
    setHomeDirty((prev) => new Set(prev).add(idx));
  };

  const updateAwayScore = (idx: number, val: number) => {
    const clamped = Math.max(0, val);
    setAwayScores((prev) => prev.map((s, i) => (i === idx ? clamped : s)));
    setAwayDirty((prev) => new Set(prev).add(idx));
  };

  const handleNext = async () => {
    const g = game();
    if (!g) return;
    setSavingGame(true);
    setSaveError("");
    try {
      const scoreChanged = homeScore() !== g.homeScore || awayScore() !== g.awayScore;
      const effectiveStatus: GameStatus = scoreChanged ? "completed" : status();
      await updateGame(g.id, {
        homeTeamId: g.homeTeamId,
        awayTeamId: g.awayTeamId,
        homeScore: homeScore(),
        awayScore: awayScore(),
        status: effectiveStatus,
        gameTime: new Date(gameTime()).toISOString(),
      });
      setStatus(effectiveStatus);
      setStep(2);
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : "Failed to save game");
    } finally {
      setSavingGame(false);
    }
  };

  const handleBack = async () => {
    setSaveError("");
    try {
      const fresh = await fetchGameById(props.gameId);
      setGame(fresh);
      setHomeScore(fresh.homeScore);
      setAwayScore(fresh.awayScore);
      setStatus(fresh.status);
      setGameTime(toLocalDateTimeInput(fresh.gameTime));
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : "Failed to reload game");
    }
    setStep(1);
  };

  const handleSaveDetails = async () => {
    const g = game();
    if (!g || !canSaveDetails()) return;
    setSavingDetails(true);
    setSaveError("");
    try {
      const gameId = g.id;
      const promises: Promise<unknown>[] = [];
      const hCreates: [number, Promise<GameDetail>][] = [];
      const hClearDetail: number[] = [];
      const aCreates: [number, Promise<GameDetail>][] = [];
      const aClearDetail: number[] = [];

      const hPlayers = homePlayers();
      const hScores = homeScores();
      for (const idx of homeDirty()) {
        const p = hPlayers[idx];
        const score = hScores[idx];
        if (score > 0) {
          if (p.detailId) {
            promises.push(updateGameDetail(p.detailId, { gameId, userId: p.userId, score }));
          } else {
            const p$ = createGameDetail({ gameId, userId: p.userId, score });
            hCreates.push([idx, p$]);
            promises.push(p$);
          }
        } else if (p.detailId) {
          promises.push(deleteGameDetail(p.detailId));
          hClearDetail.push(idx);
        }
      }

      const aPlayers = awayPlayers();
      const aScores = awayScores();
      for (const idx of awayDirty()) {
        const p = aPlayers[idx];
        const score = aScores[idx];
        if (score > 0) {
          if (p.detailId) {
            promises.push(updateGameDetail(p.detailId, { gameId, userId: p.userId, score }));
          } else {
            const p$ = createGameDetail({ gameId, userId: p.userId, score });
            aCreates.push([idx, p$]);
            promises.push(p$);
          }
        } else if (p.detailId) {
          promises.push(deleteGameDetail(p.detailId));
          aClearDetail.push(idx);
        }
      }

      await Promise.all(promises);

      for (const [idx, p$] of hCreates) {
        const created = await p$;
        setHomePlayers((prev) => prev.map((pl, i) => i === idx ? { ...pl, detailId: created.id } : pl));
      }
      for (const idx of hClearDetail) {
        setHomePlayers((prev) => prev.map((pl, i) => i === idx ? { ...pl, detailId: undefined } : pl));
      }
      for (const [idx, p$] of aCreates) {
        const created = await p$;
        setAwayPlayers((prev) => prev.map((pl, i) => i === idx ? { ...pl, detailId: created.id } : pl));
      }
      for (const idx of aClearDetail) {
        setAwayPlayers((prev) => prev.map((pl, i) => i === idx ? { ...pl, detailId: undefined } : pl));
      }

      setHomeDirty(new Set());
      setAwayDirty(new Set());
      props.onClose();
      enqueueToast({
        message: "Game updated successfully!",
        durationMs: 3000,
        onDismiss: () => props.onDeleted(),
      });
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : "Failed to save player scores");
    } finally {
      setSavingDetails(false);
    }
  };

  const handleDelete = async () => {
    const g = game();
    if (!g) return;
    setDeleting(true);
    setSaveError("");
    try {
      await deleteGame(g.id);
      props.onDeleted();
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : "Failed to delete");
    } finally {
      setDeleting(false);
      setDeleteConfirm(false);
    }
  };

  return (
    <Portal>
      <style>{`
        .egm-overlay {
          position: fixed; inset: 0;
          background: rgba(0,0,0,0.8);
          backdrop-filter: blur(6px);
          z-index: 1000;
          display: flex; align-items: center; justify-content: center;
          padding: 1rem;
          animation: egmFadeIn 0.15s ease-out;
        }
        @keyframes egmFadeIn { from { opacity: 0; } to { opacity: 1; } }

        .egm-modal {
          background: linear-gradient(180deg, #0d1f30 0%, #091622 100%);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 24px;
          width: 100%; max-width: 780px; max-height: 90vh;
          overflow: hidden; display: flex; flex-direction: column;
          box-shadow: 0 30px 60px -15px rgba(0,0,0,0.6);
          animation: egmSlideUp 0.25s cubic-bezier(0.16,1,0.3,1);
        }
        @keyframes egmSlideUp {
          from { opacity: 0; transform: translateY(16px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }

        .egm-header {
          display: flex; align-items: flex-start; justify-content: space-between;
          padding: 1.25rem 1.75rem; border-bottom: 1px solid rgba(255,255,255,0.06);
          flex-shrink: 0;
        }
        .egm-header-left { display: flex; flex-direction: column; gap: 0.75rem; }
        .egm-title-wrap { display: flex; flex-direction: column; }
        .egm-title {
          font-family: 'Barlow Condensed', sans-serif; font-size: 1.4rem;
          font-weight: 800; color: #fff; letter-spacing: 0.04em;
          text-transform: uppercase; line-height: 1.2;
        }
        .egm-subtitle {
          font-size: 0.82rem; color: rgba(255,255,255,0.4);
          display: flex; align-items: center; gap: 0.5rem;
        }
        .egm-close-btn {
          display: flex; align-items: center; justify-content: center;
          width: 38px; height: 38px; border-radius: 12px;
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);
          color: rgba(255,255,255,0.4); cursor: pointer; flex-shrink: 0;
          transition: all 0.15s ease;
        }
        .egm-close-btn:hover { background: rgba(255,255,255,0.1); color: rgba(255,255,255,0.9); }

        .egm-steps {
          display: flex; align-items: center; gap: 0.5rem;
        }
        .egm-step-pill {
          font-size: 0.7rem; font-weight: 700; text-transform: uppercase;
          letter-spacing: 0.06em; padding: 0.3rem 0.75rem; border-radius: 6px;
          transition: all 0.2s ease;
        }
        .egm-step-pill.active {
          background: rgba(212,185,63,0.12); border: 1px solid rgba(212,185,63,0.3);
          color: #d4b93f;
        }
        .egm-step-pill.inactive {
          background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06);
          color: rgba(255,255,255,0.2);
        }
        .egm-step-pill.done {
          background: rgba(111,207,151,0.08); border: 1px solid rgba(111,207,151,0.2);
          color: #6fcf97;
        }
        .egm-step-line {
          width: 20px; height: 1px; background: rgba(255,255,255,0.1);
          flex-shrink: 0;
        }

        .egm-body {
          flex: 1; overflow-y: auto; padding: 1.75rem;
        }
        .egm-body::-webkit-scrollbar { width: 4px; }
        .egm-body::-webkit-scrollbar-track { background: transparent; }
        .egm-body::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 2px; }

        .egm-loading {
          display: flex; align-items: center; justify-content: center;
          padding: 3rem; color: rgba(255,255,255,0.4); gap: 0.75rem;
        }
        .egm-spinner {
          width: 22px; height: 22px; border: 2px solid rgba(212,185,63,0.2);
          border-top-color: #d4b93f; border-radius: 50%;
          animation: egmSpin 0.7s linear infinite;
        }
        @keyframes egmSpin { to { transform: rotate(360deg); } }

        .egm-error {
          display: flex; align-items: center; gap: 0.4rem;
          padding: 0.45rem 0.75rem; margin-bottom: 1rem;
          background: rgba(235,87,87,0.06); border: 1px solid rgba(235,87,87,0.1);
          border-radius: 8px; color: #eb5757; font-size: 0.78rem;
        }

        .egm-meta {
          display: flex; align-items: center; justify-content: space-between;
          gap: 1rem; padding-bottom: 1.25rem; margin-bottom: 1.5rem;
          border-bottom: 1px solid rgba(255,255,255,0.06);
          flex-wrap: wrap;
        }
        .egm-date-wrap {
          display: flex; align-items: center; gap: 0.6rem;
          color: rgba(255,255,255,0.5); font-size: 0.85rem;
        }
        .egm-date-input {
          background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1);
          border-radius: 8px; padding: 0.45rem 0.65rem; font-size: 0.84rem;
          color: #fff; outline: none;
          font-family: 'DM Sans', system-ui, sans-serif;
        }
        .egm-date-input:focus { border-color: rgba(212,185,63,0.5); }
        .egm-status-toggle {
          display: flex; background: rgba(255,255,255,0.03);
          border-radius: 8px; border: 1px solid rgba(255,255,255,0.08);
          overflow: hidden;
        }
        .egm-status-opt {
          font-size: 0.72rem; font-weight: 700; text-transform: uppercase;
          letter-spacing: 0.06em; padding: 0.4rem 0.9rem;
          background: transparent; border: none; color: rgba(255,255,255,0.35);
          cursor: pointer; transition: all 0.15s ease;
        }
        .egm-status-opt.active { background: rgba(255,255,255,0.06); }
        .egm-status-opt.scheduled.active { color: #5b9bd5; }
        .egm-status-opt.completed.active { color: #6fcf97; }

        .egm-cards { display: flex; flex-direction: column; gap: 1.5rem; }

        .egm-card {
          border: 1px solid rgba(255,255,255,0.06);
          border-radius: 16px; overflow: hidden;
          background: rgba(255,255,255,0.015);
        }
        .egm-card-top {
          display: flex; align-items: center; justify-content: space-between;
          padding: 1.25rem 1.5rem; background: rgba(0,0,0,0.2);
          border-bottom: 1px solid rgba(255,255,255,0.05);
          flex-wrap: wrap; gap: 1rem;
        }
        .egm-card-team {
          font-family: 'Barlow Condensed', sans-serif; font-size: 1.15rem;
          font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em;
          color: rgba(255,255,255,0.85);
        }
        .egm-card-score {
          display: flex; align-items: center; gap: 0.5rem;
        }
        .egm-score-num {
          width: 72px; text-align: center;
          font-family: 'Barlow Condensed', sans-serif; font-size: 2.5rem; font-weight: 700;
          color: #fff; background: transparent; border: none;
          border-bottom: 2px solid rgba(255,255,255,0.12);
          outline: none; border-radius: 0;
        }
        .egm-score-num:focus { border-color: #d4b93f; }
        .egm-score-num::-webkit-inner-spin-button,
        .egm-score-num::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }

        .egm-score-readonly {
          font-family: 'Barlow Condensed', sans-serif; font-size: 2.5rem; font-weight: 700;
          color: #fff; min-width: 72px; text-align: center;
        }

        .egm-step {
          width: 34px; height: 34px; border-radius: 10px;
          background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1);
          color: rgba(255,255,255,0.55); font-size: 1.15rem; font-weight: 600;
          cursor: pointer; display: flex; align-items: center; justify-content: center;
          transition: all 0.12s ease; line-height: 1; user-select: none;
        }
        .egm-step:hover { background: rgba(255,255,255,0.12); color: #fff; }

        .egm-card-body { padding: 0.5rem 0; }
        .egm-card-summary {
          display: flex; align-items: center; gap: 0.75rem;
          padding: 0.7rem 1.5rem; font-size: 0.8rem; font-weight: 600;
          border-bottom: 1px solid rgba(255,255,255,0.04);
        }
        .egm-card-summary label {
          text-transform: uppercase; letter-spacing: 0.06em;
          color: rgba(255,255,255,0.35);
        }
        .egm-card-summary .val { margin-left: auto; font-variant-numeric: tabular-nums; }
        .egm-card-summary.ok { background: rgba(111,207,151,0.04); color: #6fcf97; }
        .egm-card-summary.ok label { color: inherit; }
        .egm-card-summary.bad { background: rgba(235,87,87,0.04); color: #eb5757; }
        .egm-card-summary.bad label { color: inherit; }
        .egm-card-summary .hint { font-size: 0.7rem; opacity: 0.6; margin-left: 0.3rem; }

        .egm-players {
          max-height: 240px; overflow-y: auto;
        }
        .egm-player {
          display: flex; align-items: center; gap: 0.75rem;
          padding: 0.5rem 1.5rem; border-bottom: 1px solid rgba(255,255,255,0.03);
        }
        .egm-player:last-child { border-bottom: none; }
        .egm-jersey {
          width: 30px; height: 30px; border-radius: 8px;
          background: rgba(212,185,63,0.08); border: 1px solid rgba(212,185,63,0.15);
          display: flex; align-items: center; justify-content: center;
          font-size: 0.72rem; font-weight: 700; color: #d4b93f; flex-shrink: 0;
        }
        .egm-jersey.no-num {
          background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.06);
          color: rgba(255,255,255,0.2);
        }
        .egm-player-name {
          flex: 1; font-size: 0.87rem; color: rgba(255,255,255,0.75);
          overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        }
        .egm-player-score-wrap {
          display: flex; align-items: center; gap: 0.3rem; flex-shrink: 0;
        }
        .egm-player-input {
          width: 46px; text-align: center; font-size: 0.9rem; font-weight: 600;
          color: #fff; background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.08); border-radius: 6px;
          padding: 0.3rem; outline: none;
        }
        .egm-player-input:focus { border-color: rgba(212,185,63,0.5); background: rgba(255,255,255,0.07); }
        .egm-player-input::-webkit-inner-spin-button,
        .egm-player-input::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
        .egm-no-players {
          text-align: center; padding: 2rem 1rem; color: rgba(255,255,255,0.3);
          font-size: 0.85rem;
        }

        .egm-footer {
          display: flex; align-items: center; justify-content: space-between;
          padding: 1rem 1.75rem; border-top: 1px solid rgba(255,255,255,0.06);
          background: rgba(0,0,0,0.1); flex-shrink: 0;
          flex-wrap: wrap; gap: 0.75rem;
        }
        .egm-footer-left, .egm-footer-right {
          display: flex; align-items: center; gap: 0.75rem;
        }
        .egm-validation {
          display: flex; align-items: center; gap: 0.4rem;
          font-size: 0.78rem; color: #eb5757;
        }
        .egm-del-btn {
          display: flex; align-items: center; gap: 0.4rem;
          padding: 0.45rem 0.85rem; border-radius: 8px;
          background: rgba(235,87,87,0.08); border: 1px solid rgba(235,87,87,0.15);
          color: #eb5757; font-size: 0.8rem; font-weight: 600;
          cursor: pointer; transition: all 0.12s ease;
        }
        .egm-del-btn:hover { background: rgba(235,87,87,0.18); }
        .egm-del-confirm { display: flex; align-items: center; gap: 0.5rem; }
        .egm-del-text { font-size: 0.8rem; color: #eb5757; }
        .egm-del-yes, .egm-del-no {
          padding: 0.4rem 0.75rem; border-radius: 6px;
          font-size: 0.75rem; font-weight: 600; cursor: pointer;
        }
        .egm-del-yes {
          background: #eb5757; border: none; color: #fff;
        }
        .egm-del-yes:hover { background: #f06868; }
        .egm-del-no {
          background: transparent; border: 1px solid rgba(255,255,255,0.15);
          color: rgba(255,255,255,0.5);
        }
        .egm-del-no:hover { color: #fff; }

        .egm-back-btn {
          display: flex; align-items: center; gap: 0.4rem;
          padding: 0.45rem 0.85rem; border-radius: 8px;
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
          color: rgba(255,255,255,0.5); font-size: 0.8rem; font-weight: 600;
          cursor: pointer; transition: all 0.12s ease;
        }
        .egm-back-btn:hover { background: rgba(255,255,255,0.1); color: rgba(255,255,255,0.85); }

        .egm-save {
          display: flex; align-items: center; gap: 0.4rem;
          padding: 0.55rem 1.3rem; border-radius: 10px;
          background: #d4b93f; border: none; color: #000;
          font-size: 0.85rem; font-weight: 700; cursor: pointer;
          transition: all 0.12s ease;
        }
        .egm-save:hover:not(:disabled) { background: #e5ca50; transform: translateY(-1px); }
        .egm-save:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }
        .egm-save.ok { background: #6fcf97; }
      `}</style>

      <div class="egm-overlay" onClick={(e) => e.target === e.currentTarget && props.onClose()}>
        <div class="egm-modal">
          <div class="egm-header">
            <div class="egm-header-left">
              <div class="egm-title-wrap">
                <span class="egm-title">Edit Game</span>
                <Show when={game()}>
                  {(g) => (
                    <span class="egm-subtitle">
                      {g().homeTeamName ?? `Team ${g().homeTeamId}`}
                      <span style="color:rgba(255,255,255,0.15);font-weight:700;">vs</span>
                      {g().awayTeamName ?? `Team ${g().awayTeamId}`}
                    </span>
                  )}
                </Show>
              </div>
              <div class="egm-steps">
                <div class={`egm-step-pill ${step() === 1 ? "active" : "done"}`}>
                  1 · Game Info
                </div>
                <div class="egm-step-line" />
                <div class={`egm-step-pill ${step() === 1 ? "inactive" : "active"}`}>
                  2 · Player Scores
                </div>
              </div>
            </div>
            <button class="egm-close-btn" onClick={props.onClose}>
              <IconX />
            </button>
          </div>

          <div class="egm-body">
            <Show
              when={!loading()}
              fallback={
                <div class="egm-loading">
                  <div class="egm-spinner" />
                  Loading game details…
                </div>
              }
            >
              <Show when={saveError()}>
                <div class="egm-error">
                  <IconAlertTriangle />
                  {saveError()}
                </div>
              </Show>

              <Show when={game()}>
                <Show when={step() === 1}>
                  <div class="egm-meta">
                    <div class="egm-date-wrap">
                      <IconCalendar />
                      <input
                        type="datetime-local"
                        class="egm-date-input"
                        value={gameTime()}
                        onInput={(e) => setGameTime(e.currentTarget.value)}
                      />
                    </div>
                    <div class="egm-status-toggle">
                      <button
                        class={`egm-status-opt scheduled ${status() === "scheduled" ? "active" : ""}`}
                        onClick={() => setStatus("scheduled")}
                      >
                        Scheduled
                      </button>
                      <button
                        class={`egm-status-opt completed ${status() === "completed" ? "active" : ""}`}
                        onClick={() => setStatus("completed")}
                      >
                        Completed
                      </button>
                    </div>
                  </div>

                  <div class="egm-cards">
                    <div class="egm-card">
                      <div class="egm-card-top">
                        <span class="egm-card-team">{game()!.homeTeamName ?? "Home"}</span>
                        <div class="egm-card-score">
                          <button class="egm-step" onClick={() => setHomeScore(Math.max(0, homeScore() - 1))}>−</button>
                          <input
                            type="number"
                            class="egm-score-num"
                            min="0"
                            value={homeScore()}
                            onInput={(e) => setHomeScore(Math.max(0, parseInt(e.currentTarget.value) || 0))}
                          />
                          <button class="egm-step" onClick={() => setHomeScore(homeScore() + 1)}>+</button>
                        </div>
                      </div>
                    </div>

                    <div class="egm-card">
                      <div class="egm-card-top">
                        <span class="egm-card-team">{game()!.awayTeamName ?? "Away"}</span>
                        <div class="egm-card-score">
                          <button class="egm-step" onClick={() => setAwayScore(Math.max(0, awayScore() - 1))}>−</button>
                          <input
                            type="number"
                            class="egm-score-num"
                            min="0"
                            value={awayScore()}
                            onInput={(e) => setAwayScore(Math.max(0, parseInt(e.currentTarget.value) || 0))}
                          />
                          <button class="egm-step" onClick={() => setAwayScore(awayScore() + 1)}>+</button>
                        </div>
                      </div>
                    </div>
                  </div>
                </Show>

                <Show when={step() === 2}>
                  <div class="egm-cards">
                    <div class="egm-card">
                      <div class="egm-card-top">
                        <span class="egm-card-team">{game()!.homeTeamName ?? "Home"}</span>
                        <span class="egm-score-readonly">{homeScore()}</span>
                      </div>
                      <div class="egm-card-body">
                        <div class={`egm-card-summary ${homeValid() ? "ok" : "bad"}`}>
                          <label>{homeValid() ? "Totals match" : "Mismatch"}</label>
                          <span class="val">{homeSum()} / {homeScore()}</span>
                          <Show when={!homeValid()}>
                            <span class="hint">{homeSum() > homeScore() ? "over" : "under"}</span>
                          </Show>
                        </div>
                        <div class="egm-players">
                          <Show
                            when={homePlayers().length > 0}
                            fallback={<div class="egm-no-players">No players on roster</div>}
                          >
                            <Index each={homePlayers()}>
                              {(player, idx) => {
                                const score = () => homeScores()[idx];
                                return (
                                  <div class="egm-player">
                                    <div class={`egm-jersey ${player().jerseyNumber == null ? "no-num" : ""}`}>
                                      {player().jerseyNumber ?? "—"}
                                    </div>
                                    <span class="egm-player-name">{player().firstName} {player().lastName}</span>
                                    <div class="egm-player-score-wrap">
                                      <button
                                        class="egm-step"
                                        style="width:28px;height:28px;font-size:1rem;"
                                        onClick={() => updateHomeScore(idx, score() - 1)}
                                      >−</button>
                                      <input
                                        type="number"
                                        class="egm-player-input"
                                        min="0"
                                        value={score()}
                                        onInput={(e) => updateHomeScore(idx, Math.max(0, parseInt(e.currentTarget.value) || 0))}
                                      />
                                      <button
                                        class="egm-step"
                                        style="width:28px;height:28px;font-size:1rem;"
                                        onClick={() => updateHomeScore(idx, score() + 1)}
                                      >+</button>
                                    </div>
                                  </div>
                                );
                              }}
                            </Index>
                          </Show>
                        </div>
                      </div>
                    </div>

                    <div class="egm-card">
                      <div class="egm-card-top">
                        <span class="egm-card-team">{game()!.awayTeamName ?? "Away"}</span>
                        <span class="egm-score-readonly">{awayScore()}</span>
                      </div>
                      <div class="egm-card-body">
                        <div class={`egm-card-summary ${awayValid() ? "ok" : "bad"}`}>
                          <label>{awayValid() ? "Totals match" : "Mismatch"}</label>
                          <span class="val">{awaySum()} / {awayScore()}</span>
                          <Show when={!awayValid()}>
                            <span class="hint">{awaySum() > awayScore() ? "over" : "under"}</span>
                          </Show>
                        </div>
                        <div class="egm-players">
                          <Show
                            when={awayPlayers().length > 0}
                            fallback={<div class="egm-no-players">No players on roster</div>}
                          >
                            <Index each={awayPlayers()}>
                              {(player, idx) => {
                                const score = () => awayScores()[idx];
                                return (
                                  <div class="egm-player">
                                    <div class={`egm-jersey ${player().jerseyNumber == null ? "no-num" : ""}`}>
                                      {player().jerseyNumber ?? "—"}
                                    </div>
                                    <span class="egm-player-name">{player().firstName} {player().lastName}</span>
                                    <div class="egm-player-score-wrap">
                                      <button
                                        class="egm-step"
                                        style="width:28px;height:28px;font-size:1rem;"
                                        onClick={() => updateAwayScore(idx, score() - 1)}
                                      >−</button>
                                      <input
                                        type="number"
                                        class="egm-player-input"
                                        min="0"
                                        value={score()}
                                        onInput={(e) => updateAwayScore(idx, Math.max(0, parseInt(e.currentTarget.value) || 0))}
                                      />
                                      <button
                                        class="egm-step"
                                        style="width:28px;height:28px;font-size:1rem;"
                                        onClick={() => updateAwayScore(idx, score() + 1)}
                                      >+</button>
                                    </div>
                                  </div>
                                );
                              }}
                            </Index>
                          </Show>
                        </div>
                      </div>
                    </div>
                  </div>
                </Show>
              </Show>
            </Show>
          </div>

          <Show when={!loading() && game()}>
            <Show when={step() === 1}>
              <div class="egm-footer">
                <div class="egm-footer-left">
                  <Show
                    when={!deleteConfirm()}
                    fallback={
                      <div class="egm-del-confirm">
                        <span class="egm-del-text">Delete this game?</span>
                        <button class="egm-del-yes" onClick={handleDelete} disabled={deleting()}>
                          {deleting() ? "Deleting…" : "Yes, Delete"}
                        </button>
                        <button class="egm-del-no" onClick={() => setDeleteConfirm(false)}>
                          Cancel
                        </button>
                      </div>
                    }
                  >
                    <button class="egm-del-btn" onClick={() => setDeleteConfirm(true)}>
                      <IconTrash />
                      Delete Game
                    </button>
                  </Show>
                </div>
                <div class="egm-footer-right">
                  <button
                    class="egm-save"
                    onClick={handleNext}
                    disabled={savingGame()}
                  >
                    <Show when={savingGame()} fallback="Next">
                      <div class="egm-spinner" style="width:14px;height:14px;border-width:1.5px;" />
                      Saving…
                    </Show>
                  </button>
                </div>
              </div>
            </Show>

            <Show when={step() === 2}>
              <div class="egm-footer">
                <div class="egm-footer-left">
                  <button class="egm-back-btn" onClick={handleBack}>
                    <IconArrowLeft />
                    Back
                  </button>
                </div>
                <div class="egm-footer-right">
                  <Show when={!canSaveDetails() && !savingDetails()}>
                    <div class="egm-validation">
                      <IconAlertTriangle />
                      Player scores must match team totals
                    </div>
                  </Show>
                  <button
                    class="egm-save"
                    onClick={handleSaveDetails}
                    disabled={!canSaveDetails()}
                  >
                    <Show when={savingDetails()} fallback="Save Details">
                      <div class="egm-spinner" style="width:14px;height:14px;border-width:1.5px;" />
                      Saving…
                    </Show>
                  </button>
                </div>
              </div>
            </Show>
          </Show>
        </div>
      </div>
    </Portal>
  );
}
