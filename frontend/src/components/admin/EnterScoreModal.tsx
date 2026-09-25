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
  fetchGameById,
  fetchTeamRoster,
  updateGame,
  updateGameDetail,
} from "@/api/gameAdmin";
import { fetchAllUsers } from "@/api/admin";
import { enqueueToast } from "@/store/toast";
import type { AdminGame, AdminUser, GameStatus, Player } from "@/types";
import { IconAlertTriangle, IconPlus, IconX } from "@/icons";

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
  const [game, setGame] = createSignal<AdminGame | null>(null);
  const [allUsers, setAllUsers] = createSignal<AdminUser[]>([]);
  const [homeEntries, setHomeEntries] = createSignal<ScoreEntry[]>([]);
  const [awayEntries, setAwayEntries] = createSignal<ScoreEntry[]>([]);
  const [homeAddUserId, setHomeAddUserId] = createSignal<number | "">("");
  const [awayAddUserId, setAwayAddUserId] = createSignal<number | "">("");
  const [loading, setLoading] = createSignal(true);
  const [saving, setSaving] = createSignal(false);
  const [error, setError] = createSignal("");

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
    stats: NonNullable<AdminGame["homeStats"]>,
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
      setError(err instanceof ApiError ? err.message : "Failed to load score entry data");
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
    setError("");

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
      });

      await Promise.all([gamePromise, Promise.all(detailPromises)]);

      props.onSaved();
      enqueueToast({
        message: "Game scores saved.",
        durationMs: 2500,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save scores");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Portal>
      <style>{`
        .esm-overlay {
          position: fixed; inset: 0; z-index: 1100;
          background: rgba(0,0,0,0.82);
          backdrop-filter: blur(6px);
          display: flex; align-items: center; justify-content: center;
          padding: 0.75rem;
        }
        .esm-modal {
          width: 100%; max-width: 960px; max-height: 92vh;
          display: flex; flex-direction: column;
          border-radius: 20px; overflow: hidden;
          background: linear-gradient(180deg, #0f2133 0%, #0a1627 100%);
          border: 1px solid rgba(255,255,255,0.1);
        }
        .esm-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 1rem 1.25rem; border-bottom: 1px solid rgba(255,255,255,0.08);
        }
        .esm-title { font-family: 'Barlow Condensed', sans-serif; font-size: 1.35rem; font-weight: 800; color: #fff; text-transform: uppercase; }
        .esm-subtitle { font-size: 0.78rem; color: rgba(255,255,255,0.5); }
        .esm-close {
          width: 36px; height: 36px; border: none; border-radius: 10px;
          background: rgba(255,255,255,0.06); color: rgba(255,255,255,0.7); cursor: pointer;
        }
        .esm-scroll {
          flex: 1; overflow-y: auto; padding: 1rem 1.25rem 1.25rem;
          display: flex; flex-direction: column; gap: 0.9rem;
        }
        .esm-error {
          display: flex; align-items: center; gap: 0.45rem;
          color: #eb5757; background: rgba(235,87,87,0.08); border: 1px solid rgba(235,87,87,0.2);
          border-radius: 8px; padding: 0.55rem 0.7rem; font-size: 0.82rem;
        }
        .esm-sticky-score {
          position: sticky; top: -1rem; z-index: 5;
          display: flex; align-items: center; justify-content: center; gap: 0.7rem;
          padding: 0.8rem;
          background: rgba(10,22,39,0.96);
          backdrop-filter: blur(3px);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 12px;
          font-family: 'Barlow Condensed', sans-serif;
        }
        .esm-sticky-team { font-size: 1rem; color: rgba(255,255,255,0.85); text-transform: uppercase; }
        .esm-sticky-score-num { font-size: 2rem; line-height: 1; color: #fff; }
        .esm-columns { display: grid; grid-template-columns: 1fr 1fr; gap: 0.85rem; align-items: start; }
        .esm-team-card {
          border: 1px solid rgba(255,255,255,0.08); border-radius: 14px;
          overflow: hidden; background: rgba(255,255,255,0.02);
        }
        .esm-team-head {
          padding: 0.9rem 1rem; display: flex; justify-content: space-between; align-items: center;
          border-bottom: 1px solid rgba(255,255,255,0.08); background: rgba(0,0,0,0.18);
        }
        .esm-team-name { font-size: 0.95rem; font-weight: 700; color: #fff; text-transform: uppercase; letter-spacing: 0.04em; }
        .esm-team-total { font-family: 'Barlow Condensed', sans-serif; font-size: 1.9rem; color: #fff; line-height: 1; }
        .esm-add-row {
          display: flex; gap: 0.5rem; padding: 0.75rem 1rem;
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        .esm-select {
          flex: 1; min-width: 0; border-radius: 8px;
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12);
          color: #fff; font-size: 0.82rem; padding: 0.45rem 0.55rem;
        }
        .esm-select option { background: #10223a; }
        .esm-add-btn {
          border: none; border-radius: 8px; padding: 0.45rem 0.7rem;
          background: #d4b93f; color: #000; font-weight: 700; font-size: 0.76rem;
          display: flex; gap: 0.25rem; align-items: center; cursor: pointer;
        }
        .esm-player-list { max-height: 48vh; overflow-y: auto; }
        .esm-player {
          display: grid; grid-template-columns: 1fr auto; align-items: center;
          gap: 0.5rem; padding: 0.6rem 1rem; border-bottom: 1px solid rgba(255,255,255,0.04);
        }
        .esm-player:last-child { border-bottom: none; }
        .esm-player-name { font-size: 0.85rem; color: rgba(255,255,255,0.9); }
        .esm-fill-in { color: #d4b93f; font-size: 0.7rem; margin-left: 0.3rem; text-transform: uppercase; }
        .esm-score-controls { display: flex; align-items: center; gap: 0.3rem; }
        .esm-step {
          width: 28px; height: 28px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.15);
          background: rgba(255,255,255,0.05); color: #fff; cursor: pointer;
        }
        .esm-input {
          width: 48px; text-align: center; border-radius: 8px;
          border: 1px solid rgba(255,255,255,0.15); background: rgba(255,255,255,0.06);
          color: #fff; padding: 0.35rem;
        }
        .esm-footer {
          padding: 0.9rem 1.25rem; border-top: 1px solid rgba(255,255,255,0.08);
          display: flex; justify-content: flex-end;
        }
        .esm-save {
          border: none; border-radius: 10px; padding: 0.6rem 1.2rem;
          background: #6fcf97; color: #072215; font-weight: 800; cursor: pointer;
        }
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
            <Show when={error()}>
              <div class="esm-error">
                <IconAlertTriangle />
                {error()}
              </div>
            </Show>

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
