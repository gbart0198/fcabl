import { Component, Show, createSignal } from "solid-js";
import type { Game } from "../../types";
import { formatGameTime, getTeamGameResult, getWinner } from "../../utils/schedule";
import { IconTrophy } from "../../icons";
import GameStatsModal from "./GameStatsModal";

interface GameCardProps {
    game: Game;
    highlightTeamId?: number;
}

type TeamResult = "win" | "loss" | "tie" | null;

interface TeamRowProps {
    teamId: number;
    teamName: string;
    score: number;
    isWinner: boolean;
    isCompleted: boolean;
    side: "home" | "away";
    highlightResult: TeamResult;
    showWinnerColor: boolean;
}

const TeamRow: Component<TeamRowProps> = (props) => {
    const resultClass = () => {
        if (props.highlightResult === "win") return " result-win";
        if (props.highlightResult === "loss") return " result-loss";
        return "";
    };

    return (
        <div class={`game-team-row${resultClass()}`}>
            <div class="game-team-left">
                <span class="game-team-side">{props.side === "home" ? "H" : "A"}</span>
                <Show when={props.highlightResult === "win" || props.highlightResult === "loss"}>
                    <span class={`game-result-dot ${props.highlightResult}`} aria-hidden="true" />
                </Show>
                <span class={`game-team-name${props.isCompleted && props.isWinner && props.showWinnerColor ? " winner" : ""}`}>
                    {props.teamName}
                </span>
            </div>
            <Show when={props.isCompleted}>
                <span class={`game-team-score${props.isWinner ? " winner" : ""}`}>
                    {props.score}
                </span>
            </Show>
        </div>
    );
};

const GameCard: Component<GameCardProps> = (props) => {
    const [statsOpen, setStatsOpen] = createSignal(false);

    const winner = () => getWinner(props.game);
    const isCompleted = () => props.game.status === "completed";

    const highlightResultFor = (teamId: number): TeamResult =>
        props.highlightTeamId === teamId
            ? getTeamGameResult(props.game, teamId)
            : null;

    const showWinnerColor = (teamId: number): boolean =>
        props.highlightTeamId == null || props.highlightTeamId === teamId;

    const homeTeamName = () =>
        props.game.homeTeamName ?? `Team ${props.game.homeTeamId}`;
    const awayTeamName = () =>
        props.game.awayTeamName ?? `Team ${props.game.awayTeamId}`;

    const openStats = () => setStatsOpen(true);

    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openStats();
        }
    };

    return (
        <div class="game-card">
            <div
                class="game-card-main"
                role="button"
                tabindex={0}
                aria-label={`View details for ${homeTeamName()} vs ${awayTeamName()}`}
                onClick={openStats}
                onKeyDown={handleKeyDown}
            >
                <div class="game-card-top">
                    <span class="game-time">{formatGameTime(props.game.gameTime)}</span>
                    <div class="game-tags">
                        <Show when={props.game.isPlayoff}>
                            <span class="chip chip-accent" title="Playoff game">
                                <IconTrophy />
                                Playoff
                            </span>
                        </Show>
                        <Show when={isCompleted() && winner() === "tie"}>
                            <span class="chip chip-neutral">Tie</span>
                        </Show>
                        <Show when={!isCompleted()}>
                            <span class="chip chip-brand">Scheduled</span>
                        </Show>
                    </div>
                </div>

                <div class="game-teams">
                    <TeamRow
                        teamId={props.game.homeTeamId}
                        teamName={homeTeamName()}
                        score={props.game.homeScore}
                        isWinner={winner() === "home"}
                        showWinnerColor={showWinnerColor(props.game.homeTeamId)}
                        isCompleted={isCompleted()}
                        side="home"
                        highlightResult={highlightResultFor(props.game.homeTeamId)}
                    />
                    <TeamRow
                        teamId={props.game.awayTeamId}
                        teamName={awayTeamName()}
                        score={props.game.awayScore}
                        isWinner={winner() === "away"}
                        showWinnerColor={showWinnerColor(props.game.awayTeamId)}
                        isCompleted={isCompleted()}
                        side="away"
                        highlightResult={highlightResultFor(props.game.awayTeamId)}
                    />
                </div>

                <div class="game-card-foot">
                    <span>{isCompleted() ? "View stats" : "Game details"}</span>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                </div>
            </div>

            <Show when={statsOpen()}>
                <GameStatsModal
                    game={props.game}
                    onClose={() => setStatsOpen(false)}
                />
            </Show>

            <style>{`
                .game-card {
                    border-top: 1px solid var(--line);
                }

                .game-card:first-of-type {
                    border-top: 0;
                }

                .game-card-main {
                    padding: 14px 16px 12px;
                    cursor: pointer;
                    transition: background 150ms ease;
                }

                @media (min-width: 768px) {
                    .game-card-main { padding: 16px 20px 14px; }
                }

                .game-card-main:hover {
                    background: var(--surface-2);
                }

                .game-card-top {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    margin-bottom: 6px;
                }

                .game-time {
                    font-size: 12px;
                    font-weight: 500;
                    color: var(--ink-3);
                    font-variant-numeric: tabular-nums;
                }

                .game-tags {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    flex-wrap: wrap;
                    justify-content: flex-end;
                }

                .game-tags .chip {
                    min-height: 24px;
                    padding: 3px 8px;
                    font-size: 10.5px;
                }

                .game-tags .chip svg {
                    width: 11px;
                    height: 11px;
                }

                .game-teams {
                    display: flex;
                    flex-direction: column;
                    gap: 2px;
                }

                .game-team-row {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    min-height: 34px;
                    padding: 2px 0;
                    border-radius: 6px;
                }

                .game-team-left {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    min-width: 0;
                }

                .game-team-side {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    width: 18px;
                    height: 18px;
                    flex-shrink: 0;
                    border-radius: 5px;
                    background: var(--surface-2);
                    color: var(--ink-4);
                    font-size: 9px;
                    font-weight: 700;
                }

                .game-team-name {
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                    color: var(--ink-2);
                    font-size: 14.5px;
                    font-weight: 500;
                }

                .game-team-name.winner {
                    color: var(--success);
                    font-weight: 600;
                }

                .game-team-score {
                    flex-shrink: 0;
                    color: var(--ink-4);
                    font-size: 18px;
                    font-weight: 500;
                    font-variant-numeric: tabular-nums;
                    letter-spacing: -0.02em;
                }

                .game-team-score.winner {
                    color: var(--ink);
                    font-weight: 700;
                }

                .game-result-dot {
                    width: 6px;
                    height: 6px;
                    flex-shrink: 0;
                    border-radius: 999px;
                }

                .game-result-dot.win { background: var(--success); }
                .game-result-dot.loss { background: var(--danger); }

                .game-team-row.result-win .game-team-name { color: var(--success); font-weight: 600; }
                .game-team-row.result-loss .game-team-name { color: var(--danger); }

                .game-card-foot {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    margin-top: 6px;
                    color: var(--ink-4);
                    font-size: 11px;
                    font-weight: 500;
                }

                .game-card-foot svg {
                    width: 12px;
                    height: 12px;
                    transition: transform 150ms ease;
                }

                .game-card-main:hover .game-card-foot {
                    color: var(--brand);
                }

                .game-card-main:hover .game-card-foot svg {
                    transform: translateX(2px);
                }
            `}</style>
        </div>
    );
};

export default GameCard;
