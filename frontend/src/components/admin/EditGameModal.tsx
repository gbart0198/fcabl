import { createMemo, createSignal, onMount, Show, For, type JSX } from "solid-js";
import { Portal } from "solid-js/web";
import { ApiError } from "@/api/client";
import { updateGame, deleteGame } from "@/api/gameAdmin";
import { fetchGameById } from "@/api/games";
import { fetchTeamsWithPlayers } from "@/api/admin";
import { enqueueToast } from "@/store/toast";
import type { Game, GameStatus, TeamWithPlayers } from "@/types";
import {
  IconX,
  IconTrash,
  IconCalendar,
} from "@/icons";

const toLocalDateTimeInput = (iso: string): string => {
  const d = new Date(iso);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

interface Props {
  gameId: number;
  onClose: () => void;
  onSaved: () => void;
  onDeleted: () => void;
}

export default function EditGameModal(props: Props): JSX.Element {
  const [game, setGame] = createSignal<Game | null>(null);
  const [teams, setTeams] = createSignal<TeamWithPlayers[]>([]);
  const [loading, setLoading] = createSignal(true);
  const [saving, setSaving] = createSignal(false);
  const [deleting, setDeleting] = createSignal(false);
  const [deleteConfirm, setDeleteConfirm] = createSignal(false);

  const [homeScore, setHomeScore] = createSignal(0);
  const [awayScore, setAwayScore] = createSignal(0);
  const [status, setStatus] = createSignal<GameStatus>("scheduled");
  const [isPlayoff, setIsPlayoff] = createSignal(false);
  const [gameTime, setGameTime] = createSignal("");
  const [homeTeamId, setHomeTeamId] = createSignal<number | "">("");
  const [awayTeamId, setAwayTeamId] = createSignal<number | "">("");

  const editableScore = createMemo(() => game()?.status === "completed");
  const invalidTeams = createMemo(() =>
    homeTeamId() === "" || awayTeamId() === "" || homeTeamId() === awayTeamId(),
  );
  const canSave = createMemo(
    () => !saving() && gameTime().trim() !== "" && !invalidTeams(),
  );

  onMount(async () => {
    try {
      const [g, allTeams] = await Promise.all([
        fetchGameById(props.gameId),
        fetchTeamsWithPlayers(),
      ]);
      setGame(g);
      setTeams(allTeams);
      setHomeScore(g.homeScore);
      setAwayScore(g.awayScore);
      setStatus(g.status);
      setIsPlayoff(g.isPlayoff ?? false);
      setGameTime(toLocalDateTimeInput(g.gameTime));
      setHomeTeamId(g.homeTeamId);
      setAwayTeamId(g.awayTeamId);
    } catch (err) {
      enqueueToast({
        message: err instanceof ApiError ? err.message : "Failed to load game",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  });

  const handleSave = async () => {
    const g = game();
    if (!g || !canSave()) return;
    setSaving(true);
    try {
      await updateGame(g.id, {
        homeTeamId: homeTeamId() as number,
        awayTeamId: awayTeamId() as number,
        homeScore: editableScore() ? homeScore() : g.homeScore,
        awayScore: editableScore() ? awayScore() : g.awayScore,
        status: status(),
        gameTime: new Date(gameTime()).toISOString(),
        isPlayoff: isPlayoff(),
      });
      props.onSaved();
      enqueueToast({ message: "Game updated successfully!", durationMs: 2500 });
    } catch (err) {
      enqueueToast({
        message: err instanceof ApiError ? err.message : "Failed to save game",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const g = game();
    if (!g) return;
    setDeleting(true);
    try {
      await deleteGame(g.id);
      props.onDeleted();
    } catch (err) {
      enqueueToast({
        message: err instanceof ApiError ? err.message : "Failed to delete",
        variant: "error",
      });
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
        .egm-header-left { display: flex; flex-direction: column; gap: 0.35rem; }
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
        .egm-status-toggle, .egm-team-select {
          min-width: 140px;
        }
        .egm-status-toggle {
          display: flex; background: rgba(255,255,255,0.03);
          border-radius: 8px; border: 1px solid rgba(255,255,255,0.08);
          overflow: hidden;
        }
        .egm-team-select {
          background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1);
          border-radius: 8px; padding: 0.45rem 0.65rem; font-size: 0.84rem;
          color: #fff; outline: none; font-family: 'DM Sans', system-ui, sans-serif;
        }
        .egm-team-select option { background: #0f2133; }
        .egm-status-opt {
          font-size: 0.72rem; font-weight: 700; text-transform: uppercase;
          letter-spacing: 0.06em; padding: 0.4rem 0.9rem;
          background: transparent; border: none; color: rgba(255,255,255,0.35);
          cursor: pointer; transition: all 0.15s ease;
        }
        .egm-status-opt.active { background: rgba(255,255,255,0.06); }
        .egm-status-opt.scheduled.active { color: #5b9bd5; }
        .egm-status-opt.completed.active { color: #6fcf97; }

        .egm-playoff-row {
          display: flex; align-items: center; gap: 0.55rem;
          font-size: 0.85rem; color: rgba(255,255,255,0.7);
          cursor: pointer; user-select: none;
        }
        .egm-playoff-row input[type="checkbox"] {
          width: 16px; height: 16px; accent-color: #d4b93f; cursor: pointer;
        }

        .egm-cards { display: flex; flex-direction: column; gap: 1rem; }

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
        .egm-vs {
          font-size: 0.75rem; letter-spacing: 0.08em; text-transform: uppercase;
          color: rgba(255,255,255,0.35); font-weight: 700;
        }

        .egm-step {
          width: 34px; height: 34px; border-radius: 10px;
          background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1);
          color: rgba(255,255,255,0.55); font-size: 1.15rem; font-weight: 600;
          cursor: pointer; display: flex; align-items: center; justify-content: center;
          transition: all 0.12s ease; line-height: 1; user-select: none;
        }
        .egm-step:hover { background: rgba(255,255,255,0.12); color: #fff; }

        .egm-note {
          font-size: 0.82rem; color: rgba(255,255,255,0.55);
          padding: 0.8rem 1rem; border-radius: 10px;
          border: 1px solid rgba(255,255,255,0.08); background: rgba(255,255,255,0.02);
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

        .egm-save {
          display: flex; align-items: center; gap: 0.4rem;
          padding: 0.55rem 1.3rem; border-radius: 10px;
          background: #d4b93f; border: none; color: #000;
          font-size: 0.85rem; font-weight: 700; cursor: pointer;
          transition: all 0.12s ease;
        }
        .egm-save:hover:not(:disabled) { background: #e5ca50; transform: translateY(-1px); }
        .egm-save:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }
        .egm-inline-error { color: #eb5757; font-size: 0.78rem; }

        @media (max-width: 640px) {
          .egm-header, .egm-body, .egm-footer { padding-left: 1rem; padding-right: 1rem; }
          .egm-card-top { padding: 0.9rem 1rem; }
          .egm-score-num, .egm-score-readonly { font-size: 2rem; min-width: 56px; width: 56px; }
        }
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
              <Show when={game()}>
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
                  <label class="egm-playoff-row">
                    <input
                      type="checkbox"
                      checked={isPlayoff()}
                      onChange={(e) => setIsPlayoff(e.currentTarget.checked)}
                    />
                    Playoff game
                  </label>

                  <div class="egm-card">
                    <div class="egm-card-top">
                      <span class="egm-card-team">Home Team</span>
                      <select
                        class="egm-team-select"
                        value={homeTeamId()}
                        onChange={(e) => {
                          const val = e.currentTarget.value;
                          setHomeTeamId(val === "" ? "" : parseInt(val, 10));
                        }}
                      >
                        <option value="">Select team…</option>
                        <For each={teams()}>
                          {(team) => <option value={team.id}>{team.name}</option>}
                        </For>
                      </select>
                    </div>
                  </div>

                  <div class="egm-card">
                    <div class="egm-card-top">
                      <span class="egm-card-team">Away Team</span>
                      <select
                        class="egm-team-select"
                        value={awayTeamId()}
                        onChange={(e) => {
                          const val = e.currentTarget.value;
                          setAwayTeamId(val === "" ? "" : parseInt(val, 10));
                        }}
                      >
                        <option value="">Select team…</option>
                        <For each={teams()}>
                          {(team) => <option value={team.id}>{team.name}</option>}
                        </For>
                      </select>
                    </div>
                  </div>

                  <Show when={invalidTeams()}>
                    <div class="egm-inline-error">Home and away teams must be different.</div>
                  </Show>

                  <Show
                    when={editableScore()}
                    fallback={
                      <div class="egm-note">
                        Final score editing is only available for games that were already completed.
                      </div>
                    }
                  >
                    <div class="egm-card">
                      <div class="egm-card-top">
                        <span class="egm-card-team">Final Score</span>
                        <div class="egm-card-score">
                          <button class="egm-step" onClick={() => setHomeScore(Math.max(0, homeScore() - 1))}>−</button>
                          <input
                            type="number"
                            class="egm-score-num"
                            min="0"
                            value={homeScore()}
                            onInput={(e) => setHomeScore(Math.max(0, parseInt(e.currentTarget.value, 10) || 0))}
                          />
                          <span class="egm-vs">vs</span>
                          <input
                            type="number"
                            class="egm-score-num"
                            min="0"
                            value={awayScore()}
                            onInput={(e) => setAwayScore(Math.max(0, parseInt(e.currentTarget.value, 10) || 0))}
                          />
                          <button class="egm-step" onClick={() => setAwayScore(Math.max(0, awayScore() + 1))}>+</button>
                        </div>
                      </div>
                    </div>
                  </Show>
                </div>
              </Show>
            </Show>
          </div>

          <Show when={!loading() && game()}>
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
                <button class="egm-save" onClick={handleSave} disabled={!canSave()}>
                  <Show when={saving()} fallback="Save">
                    <div class="egm-spinner" style="width:14px;height:14px;border-width:1.5px;" />
                    Saving…
                  </Show>
                </button>
              </div>
            </div>
          </Show>
        </div>
      </div>
    </Portal>
  );
}
