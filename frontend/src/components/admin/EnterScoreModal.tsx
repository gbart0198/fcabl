import {
  createMemo,
  createSignal,
  For,
  Index,
  onMount,
  Show,
  type JSX,
} from "solid-js";
import { Portal } from "solid-js/web";
import { ApiError } from "@/api/client";
import {
  createGameDetail,
  deleteGameDetail,
  fetchTeamRoster,
  updateGame,
  updateGameDetail,
} from "@/api/gameAdmin";
import { fetchGameById } from "@/api/games";
import { fetchAllUsers } from "@/api/admin";
import { enqueueToast } from "@/store/toast";
import type { Game, AdminUser, GameStatus, Player } from "@/types";
import { IconPlus, IconX } from "@/icons";

interface Props {
  gameId: number;
  onClose: () => void;
  onSaved: () => void;
}

interface ScoreEntry {
  key: string;
  userId: number;
  displayName: string;
  jerseyNumber?: number;
  detailId?: number;
  score: number;
  isFillIn: boolean;
  originalScore: number;
}

const toScoreFromInput = (raw: string): number => {
  const digitsOnly = raw.replace(/[^0-9]/g, "");
  if (digitsOnly === "") return 0;
  return parseInt(digitsOnly, 10);
};

const formatName = (firstName?: string, lastName?: string): string => {
  const full = `${firstName ?? ""} ${lastName ?? ""}`.trim();
  return full || "Unknown Player";
};

const sortByJerseyAndName = (a: ScoreEntry, b: ScoreEntry): number => {
  if (a.jerseyNumber != null && b.jerseyNumber != null) return a.jerseyNumber - b.jerseyNumber;
  if (a.jerseyNumber != null) return -1;
  if (b.jerseyNumber != null) return 1;
  return a.displayName.localeCompare(b.displayName);
};

export default function EnterScoreModal(props: Props): JSX.Element {
  const [game, setGame] = createSignal<Game | null>(null);
  const [allUsers, setAllUsers] = createSignal<AdminUser[]>([]);
  const [homeEntries, setHomeEntries] = createSignal<ScoreEntry[]>([]);
  const [awayEntries, setAwayEntries] = createSignal<ScoreEntry[]>([]);
  const [homeAddUserId, setHomeAddUserId] = createSignal<number | "">("");
  const [awayAddUserId, setAwayAddUserId] = createSignal<number | "">("");
  const [loading, setLoading] = createSignal(true);
  const [saving, setSaving] = createSignal(false);

  const homeTotal = createMemo(() =>
    homeEntries().reduce((sum, entry) => sum + entry.score, 0),
  );
  const awayTotal = createMemo(() =>
    awayEntries().reduce((sum, entry) => sum + entry.score, 0),
  );

  const homeUsersInGame = createMemo(() =>
    new Set(homeEntries().map((entry) => entry.userId)),
  );
  const awayUsersInGame = createMemo(() =>
    new Set(awayEntries().map((entry) => entry.userId)),
  );

  const homeAddOptions = createMemo(() =>
    allUsers()
      .filter((user) => !homeUsersInGame().has(user.id))
      .sort((a, b) => formatName(a.firstName, a.lastName).localeCompare(formatName(b.firstName, b.lastName))),
  );
  const awayAddOptions = createMemo(() =>
    allUsers()
      .filter((user) => !awayUsersInGame().has(user.id))
      .sort((a, b) => formatName(a.firstName, a.lastName).localeCompare(formatName(b.firstName, b.lastName))),
  );

  const applyRosterAndStats = (
    roster: Player[],
    stats: NonNullable<Game["homeStats"]>,
  ): ScoreEntry[] => {
    const byUserId = new Map<number, ScoreEntry>();
    const statMap = new Map(stats.map((s) => [s.userId, s]));

    for (const player of roster) {
      const userId = player.userId ?? player.id;
      const stat = statMap.get(userId);
      byUserId.set(userId, {
        key: `u-${userId}`,
        userId,
        displayName: formatName(player.firstName, player.lastName),
        jerseyNumber: player.jerseyNumber,
        detailId: stat?.id,
        score: stat?.score ?? 0,
        isFillIn: false,
        originalScore: stat?.score ?? 0,
      });
    }

    for (const stat of stats) {
      if (byUserId.has(stat.userId)) continue;
      const matchedUser = allUsers().find((user) => user.id === stat.userId);
      byUserId.set(stat.userId, {
        key: `u-${stat.userId}`,
        userId: stat.userId,
        displayName: formatName(stat.firstName ?? matchedUser?.firstName, stat.lastName ?? matchedUser?.lastName),
        jerseyNumber: stat.jerseyNumber,
        detailId: stat.id,
        score: stat.score,
        isFillIn: true,
        originalScore: stat.score,
      });
    }

    return [...byUserId.values()].sort(sortByJerseyAndName);
  };

  onMount(async () => {
    try {
      const [g, users] = await Promise.all([
        fetchGameById(props.gameId),
        fetchAllUsers(),
      ]);
      const [homeRoster, awayRoster] = await Promise.all([
        fetchTeamRoster(g.homeTeamId),
        fetchTeamRoster(g.awayTeamId),
      ]);

      setGame(g);
      setAllUsers(users);
      const homeStats = g.homeStats ?? [];
      const awayStats = g.awayStats ?? [];
      setHomeEntries(applyRosterAndStats(homeRoster, homeStats));
      setAwayEntries(applyRosterAndStats(awayRoster, awayStats));
    } catch (err) {
      enqueueToast({
        message: err instanceof ApiError ? err.message : "Failed to load score entry data",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  });

  const updateScore = (
    side: "home" | "away",
    key: string,
    nextScore: number,
  ) => {
    const clampedScore = Math.max(0, nextScore);
    if (side === "home") {
      setHomeEntries((prev) => prev.map((entry) =>
        entry.key === key ? { ...entry, score: clampedScore } : entry,
      ));
      return;
    }
    setAwayEntries((prev) => prev.map((entry) =>
      entry.key === key ? { ...entry, score: clampedScore } : entry,
    ));
  };

  const addFillIn = (side: "home" | "away") => {
    const chosen = side === "home" ? homeAddUserId() : awayAddUserId();
    if (chosen === "") return;

    const user = allUsers().find((u) => u.id === chosen);
    if (!user) return;

    const newEntry: ScoreEntry = {
      key: `u-${user.id}`,
      userId: user.id,
      displayName: formatName(user.firstName, user.lastName),
      jerseyNumber: user.jerseyNumber ?? undefined,
      score: 0,
      isFillIn: true,
      originalScore: 0,
    };

    if (side === "home") {
      setHomeEntries((prev) => [...prev, newEntry].sort(sortByJerseyAndName));
      setHomeAddUserId("");
      return;
    }

    setAwayEntries((prev) => [...prev, newEntry].sort(sortByJerseyAndName));
    setAwayAddUserId("");
  };

  const saveScores = async () => {
    const g = game();
    if (!g || saving()) return;
    setSaving(true);

    try {
      const detailPromises: Promise<unknown>[] = [];
      const registerDetailOps = (
        entries: ScoreEntry[],
        teamId: number,
      ) => {
        for (const entry of entries) {
          if (entry.detailId && entry.score <= 0) {
            detailPromises.push(deleteGameDetail(entry.detailId));
            continue;
          }

          const changed = entry.score !== entry.originalScore;
          if (!changed && entry.detailId) continue;

          if (entry.detailId) {
            detailPromises.push(
              updateGameDetail(entry.detailId, {
                gameId: g.id,
                userId: entry.userId,
                score: entry.score,
                teamId,
              }),
            );
            continue;
          }

          if (entry.score > 0) {
            detailPromises.push(
              createGameDetail({
                gameId: g.id,
                userId: entry.userId,
                score: entry.score,
                teamId,
              }),
            );
          }
        }
      };

      registerDetailOps(homeEntries(), g.homeTeamId);
      registerDetailOps(awayEntries(), g.awayTeamId);

      const status: GameStatus = "completed";
      const gamePromise = updateGame(g.id, {
        homeTeamId: g.homeTeamId,
        awayTeamId: g.awayTeamId,
        homeScore: homeTotal(),
        awayScore: awayTotal(),
        status,
        gameTime: g.gameTime,
        isPlayoff: g.isPlayoff,
      });

      await Promise.all([gamePromise, Promise.all(detailPromises)]);

      props.onSaved();
      enqueueToast({
        message: "Game scores saved.",
        durationMs: 2500,
      });
    } catch (err) {
      enqueueToast({
        message: err instanceof ApiError ? err.message : "Failed to save scores",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Portal>
      <style>{`
        .esm-overlay {
          position: fixed; inset: 0; z-index: 1100;
          background: rgba(16, 24, 40, 0.48);
          backdrop-filter: blur(2px);
          display: flex; align-items: center; justify-content: center;
          padding: 0.75rem;
        }
        .esm-modal {
          width: 100%; max-width: 960px; max-height: 92vh;
          display: flex; flex-direction: column;
          border-radius: 20px; overflow: hidden;
          background: var(--surface);
          border: 1px solid var(--line);
          box-shadow: var(--shadow-lg);
        }
        .esm-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 1rem 1.25rem; border-bottom: 1px solid var(--line);
          background: var(--surface);
        }
        .esm-title {
          font-family: 'Inter Tight', 'Inter', sans-serif; font-size: 1.35rem;
          font-weight: 600; color: var(--ink); letter-spacing: -0.02em; text-transform: none;
        }
        .esm-subtitle { font-size: 0.78rem; color: var(--ink-3); }
        .esm-close {
          display: flex; align-items: center; justify-content: center;
          width: 36px; height: 36px; border: 1px solid var(--line); border-radius: 10px;
          background: var(--surface-2); color: var(--ink-3); cursor: pointer;
          transition: background 0.15s ease, color 0.15s ease;
        }
        .esm-close:hover { background: var(--line); color: var(--ink); }
        .esm-close svg { width: 18px; height: 18px; }
        .esm-scroll {
          flex: 1; overflow-y: auto; padding: 1rem 1.25rem 1.25rem;
          display: flex; flex-direction: column; gap: 0.9rem;
        }
        .esm-sticky-score {
          position: sticky; top: -1rem; z-index: 5;
          display: flex; align-items: center; justify-content: center; gap: 0.7rem;
          padding: 0.8rem;
          background: var(--surface);
          border: 1px solid var(--line);
          border-radius: 12px;
          box-shadow: var(--shadow-sm);
          font-family: 'Inter Tight', 'Inter', sans-serif;
        }
        .esm-sticky-team { font-size: 0.9rem; font-weight: 600; color: var(--ink-2); }
        .esm-sticky-score-num { font-size: 2rem; line-height: 1; color: var(--ink); font-variant-numeric: tabular-nums; }
        .esm-columns { display: grid; grid-template-columns: 1fr 1fr; gap: 0.85rem; align-items: start; }
        .esm-team-card {
          border: 1px solid var(--line); border-radius: 14px;
          overflow: hidden; background: var(--surface);
        }
        .esm-team-head {
          padding: 0.9rem 1rem; display: flex; justify-content: space-between; align-items: center;
          border-bottom: 1px solid var(--line); background: var(--surface-2);
        }
        .esm-team-name { font-size: 0.95rem; font-weight: 600; color: var(--ink); }
        .esm-team-total {
          font-family: 'Inter Tight', 'Inter', sans-serif; font-size: 1.75rem;
          font-weight: 600; color: var(--ink); line-height: 1; font-variant-numeric: tabular-nums;
        }
        .esm-add-row {
          display: flex; gap: 0.5rem; padding: 0.75rem 1rem;
          border-bottom: 1px solid var(--line);
        }
        .esm-select {
          flex: 1; min-width: 0; border-radius: 9px;
          background: var(--surface); border: 1px solid var(--line-strong);
          color: var(--ink); font-size: 0.82rem; padding: 0.45rem 0.55rem;
          outline: none;
        }
        .esm-select:focus {
          border-color: var(--brand);
          box-shadow: 0 0 0 3px rgba(22, 87, 214, 0.12);
        }
        .esm-select option { background: var(--surface); color: var(--ink); }
        .esm-add-btn {
          border: 1px solid var(--brand); border-radius: 8px; padding: 0.45rem 0.7rem;
          background: var(--brand); color: #fff; font-weight: 600; font-size: 0.76rem;
          display: flex; gap: 0.25rem; align-items: center; cursor: pointer;
          transition: background 0.15s ease, border-color 0.15s ease;
        }
        .esm-add-btn:hover:not(:disabled) { background: var(--brand-dark); border-color: var(--brand-dark); }
        .esm-add-btn:disabled { opacity: 0.45; cursor: not-allowed; }
        .esm-add-btn svg { width: 12px; height: 12px; flex-shrink: 0; }
        .esm-player-list { max-height: 48vh; overflow-y: auto; }
        .esm-player {
          display: grid; grid-template-columns: 1fr auto; align-items: center;
          gap: 0.5rem; padding: 0.6rem 1rem; border-bottom: 1px solid var(--line);
        }
        .esm-player:last-child { border-bottom: none; }
        .esm-player-name { font-size: 0.85rem; color: var(--ink); }
        .esm-fill-in {
          color: #8a4b0f; background: var(--accent-soft);
          border-radius: 4px; padding: 0.05rem 0.35rem;
          font-size: 0.66rem; font-weight: 700; margin-left: 0.3rem;
          text-transform: uppercase; letter-spacing: 0.04em;
        }
        .esm-score-controls { display: flex; align-items: center; gap: 0.3rem; }
        .esm-step {
          width: 28px; height: 28px; border-radius: 8px; border: 1px solid var(--line-strong);
          background: var(--surface); color: var(--ink-2); font-size: 0.95rem;
          cursor: pointer; transition: background 0.15s ease, color 0.15s ease;
        }
        .esm-step:hover { background: var(--surface-2); color: var(--ink); }
        .esm-input {
          width: 48px; text-align: center; border-radius: 8px;
          border: 1px solid var(--line-strong); background: var(--surface);
          color: var(--ink); padding: 0.35rem; outline: none;
          font-family: 'DM Sans', system-ui, sans-serif;
        }
        .esm-input:focus {
          border-color: var(--brand);
          box-shadow: 0 0 0 3px rgba(22, 87, 214, 0.12);
        }
        .esm-footer {
          padding: 0.9rem 1.25rem; border-top: 1px solid var(--line);
          background: var(--surface);
          display: flex; justify-content: flex-end;
        }
        .esm-save {
          border: 1px solid var(--brand); border-radius: 9px; padding: 0.6rem 1.2rem;
          background: var(--brand); color: #fff; font-weight: 600; cursor: pointer;
          transition: background 0.15s ease, border-color 0.15s ease;
        }
        .esm-save:hover:not(:disabled) { background: var(--brand-dark); border-color: var(--brand-dark); }
        .esm-save:disabled { opacity: 0.5; cursor: not-allowed; }

        @media (max-width: 820px) {
          .esm-columns { grid-template-columns: 1fr; }
          .esm-player-list { max-height: 36vh; }
        }
      `}</style>

      <div class="esm-overlay" onClick={(e) => e.target === e.currentTarget && props.onClose()}>
        <div class="esm-modal">
          <div class="esm-header">
            <div>
              <div class="esm-title">Enter Score</div>
              <Show when={game()}>
                {(g) => (
                  <div class="esm-subtitle">
                    {g().homeTeamName ?? `Team ${g().homeTeamId}`} vs {g().awayTeamName ?? `Team ${g().awayTeamId}`}
                  </div>
                )}
              </Show>
            </div>
            <button class="esm-close" onClick={props.onClose}>
              <IconX />
            </button>
          </div>

          <div class="esm-scroll">
            <Show when={!loading()} fallback={<div class="esm-subtitle">Loading game details...</div>}>
              <div class="esm-sticky-score">
                <span class="esm-sticky-team">{game()?.homeTeamName ?? "Home"}</span>
                <span class="esm-sticky-score-num">{homeTotal()}</span>
                <span class="esm-subtitle">vs</span>
                <span class="esm-sticky-score-num">{awayTotal()}</span>
                <span class="esm-sticky-team">{game()?.awayTeamName ?? "Away"}</span>
              </div>

              <div class="esm-columns">
                <div class="esm-team-card">
                  <div class="esm-team-head">
                    <span class="esm-team-name">{game()?.homeTeamName ?? "Home"}</span>
                    <span class="esm-team-total">{homeTotal()}</span>
                  </div>
                  <div class="esm-add-row">
                    <select
                      class="esm-select"
                      value={homeAddUserId()}
                      onChange={(e) => {
                        const value = e.currentTarget.value;
                        setHomeAddUserId(value === "" ? "" : parseInt(value, 10));
                      }}
                    >
                      <option value="">Add player for this team...</option>
                      <For each={homeAddOptions()}>
                        {(user) => <option value={user.id}>{formatName(user.firstName, user.lastName)}</option>}
                      </For>
                    </select>
                    <button class="esm-add-btn" onClick={() => addFillIn("home")} disabled={homeAddUserId() === ""}>
                      <IconPlus />
                      Add
                    </button>
                  </div>
                  <div class="esm-player-list">
                    <Index each={homeEntries()}>
                      {(entry) => (
                        <div class="esm-player">
                          <div class="esm-player-name">
                            {entry().displayName}
                            <Show when={entry().isFillIn}>
                              <span class="esm-fill-in">fill-in</span>
                            </Show>
                          </div>
                          <div class="esm-score-controls">
                            <button class="esm-step" onClick={() => updateScore("home", entry().key, entry().score - 1)}>−</button>
                            <input
                              type="text"
                              inputmode="numeric"
                              pattern="[0-9]*"
                              class="esm-input"
                              value={String(entry().score)}
                              onInput={(e) =>
                                updateScore(
                                  "home",
                                  entry().key,
                                  toScoreFromInput(e.currentTarget.value),
                                )
                              }
                            />
                            <button class="esm-step" onClick={() => updateScore("home", entry().key, entry().score + 1)}>+</button>
                          </div>
                        </div>
                      )}
                    </Index>
                  </div>
                </div>

                <div class="esm-team-card">
                  <div class="esm-team-head">
                    <span class="esm-team-name">{game()?.awayTeamName ?? "Away"}</span>
                    <span class="esm-team-total">{awayTotal()}</span>
                  </div>
                  <div class="esm-add-row">
                    <select
                      class="esm-select"
                      value={awayAddUserId()}
                      onChange={(e) => {
                        const value = e.currentTarget.value;
                        setAwayAddUserId(value === "" ? "" : parseInt(value, 10));
                      }}
                    >
                      <option value="">Add player for this team...</option>
                      <For each={awayAddOptions()}>
                        {(user) => <option value={user.id}>{formatName(user.firstName, user.lastName)}</option>}
                      </For>
                    </select>
                    <button class="esm-add-btn" onClick={() => addFillIn("away")} disabled={awayAddUserId() === ""}>
                      <IconPlus />
                      Add
                    </button>
                  </div>
                  <div class="esm-player-list">
                    <Index each={awayEntries()}>
                      {(entry) => (
                        <div class="esm-player">
                          <div class="esm-player-name">
                            {entry().displayName}
                            <Show when={entry().isFillIn}>
                              <span class="esm-fill-in">fill-in</span>
                            </Show>
                          </div>
                          <div class="esm-score-controls">
                            <button class="esm-step" onClick={() => updateScore("away", entry().key, entry().score - 1)}>−</button>
                            <input
                              type="text"
                              inputmode="numeric"
                              pattern="[0-9]*"
                              class="esm-input"
                              value={String(entry().score)}
                              onInput={(e) =>
                                updateScore(
                                  "away",
                                  entry().key,
                                  toScoreFromInput(e.currentTarget.value),
                                )
                              }
                            />
                            <button class="esm-step" onClick={() => updateScore("away", entry().key, entry().score + 1)}>+</button>
                          </div>
                        </div>
                      )}
                    </Index>
                  </div>
                </div>
              </div>
            </Show>
          </div>

          <div class="esm-footer">
            <button class="esm-save" onClick={saveScores} disabled={loading() || saving()}>
              {saving() ? "Saving..." : "Save Scores"}
            </button>
          </div>
        </div>
      </div>
    </Portal>
  );
}
