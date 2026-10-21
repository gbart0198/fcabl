import { Component, Show, createSignal } from "solid-js";
import type { Game } from "../../types";
import { formatGameTime, getTeamGameResult, getWinner } from "../../utils/schedule";
import { IconTrophy } from "../../icons";
import GameStatsModal from "./GameStatsModal";

interface GameCardProps {
    game: Game;
    /**
     * When set, the winning row is highlighted by how this team fared in
     * the game: light green when it won, light red when it lost. Other
     * usages leave it undefined and keep the light green winner row.
     */
    highlightTeamId?: number;
}

type TeamResult = "win" | "loss" | "tie" | null;

const WIN_COLORS = { bg: "rgba(16,185,129,0.12)", text: "#6ee7b7" };
const LOSS_COLORS = { bg: "rgba(239,68,68,0.12)", text: "#fca5a5" };

interface TeamRowProps {
    teamId: number;
    teamName: string;
    score: number;
    isWinner: boolean;
    isCompleted: boolean;
    side: "home" | "away";
    /** Result of the highlighted team, used to pick the winner-row color. */
    highlightResult: TeamResult;
}

const TeamRow: Component<TeamRowProps> = (props) => {
    const colors = () =>
        props.highlightResult === "loss" ? LOSS_COLORS : WIN_COLORS;

    const bgStyle = () => {
        if (!props.isCompleted || !props.isWinner) return "";
        return `background: ${colors().bg}; border-radius: 6px;`;
    };

    const nameStyle = () => {
        if (!props.isCompleted) return "color: rgba(255,255,255,0.8);";
        if (props.isWinner) return `color: ${colors().text}; font-weight: 700;`;
        return "color: rgba(255,255,255,0.35);";
    };

    const scoreStyle = () => {
        if (props.isWinner) return `color: ${colors().text}; font-weight: 700;`;
        return "color: rgba(255,255,255,0.35);";
    };

    return (
        <div
            style={`display: flex; align-items: center; justify-content: space-between; padding: 0.4rem 0.5rem; ${bgStyle()}`}
        >
            <div style="display: flex; align-items: center; gap: 0.5rem; min-width: 0; flex: 1;">
                <span style="font-size: 0.65rem; color: rgba(255,255,255,0.3); text-transform: uppercase; letter-spacing: 0.06em; width: 2.25rem; flex-shrink: 0;">
                    {props.side === "home" ? "HOME" : "AWAY"}
                </span>
                <span
                    style={`${nameStyle()} font-size: 0.9rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; transition: color 0.15s;`}
                >
                    {props.teamName}
                </span>
            </div>
            <Show when={props.isCompleted}>
                <span
                    style={`${scoreStyle()} font-size: 1.1rem; font-variant-numeric: tabular-nums; font-family: monospace;`}
                >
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

    const highlightResult = (): TeamResult => {
        const teamId = props.highlightTeamId;
        if (teamId === undefined) return null;
        return getTeamGameResult(props.game, teamId);
    };

    const homeTeamName = () =>
        props.game.homeTeamName ?? `Team ${props.game.homeTeamId}`;
    const awayTeamName = () =>
        props.game.awayTeamName ?? `Team ${props.game.awayTeamId}`;

    const handleClick = () => setStatsOpen(true);

    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setStatsOpen(true);
        }
    };

    return (
        <div
            style="border-top: 1px solid rgba(255,255,255,0.07); transition: background 0.15s ease;"
            onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(255,255,255,0.025)";
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
            }}
        >
            {/* Game row — clickable, opens the stats modal */}
            <div
                style="padding: 0.85rem 1.25rem; cursor: pointer;"
                role="button"
                tabindex={0}
                aria-label={`View details for ${homeTeamName()} vs ${awayTeamName()}`}
                onClick={handleClick}
                onKeyDown={handleKeyDown}
            >
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem;">
                    <span style="font-size: 0.72rem; color: rgba(255,255,255,0.3); letter-spacing: 0.04em;">
                        {formatGameTime(props.game.gameTime)}
                    </span>
                    <div style="display: flex; align-items: center; gap: 0.4rem;">
                        <Show when={props.game.isPlayoff}>
                            <span
                                title="Playoff game"
                                style="display: inline-flex; align-items: center; gap: 0.25rem; font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; padding: 0.15rem 0.55rem; border-radius: 20px; background: rgba(212,185,63,0.15); border: 1px solid rgba(212,185,63,0.35); color: #d4b93f;"
                            >
                                <IconTrophy />
                                Playoff
                            </span>
                        </Show>
                        <Show when={!isCompleted()}>
                            <span style="font-size: 0.68rem; font-weight: 600; padding: 0.15rem 0.55rem; border-radius: 20px; background: rgba(59,130,246,0.15); border: 1px solid rgba(59,130,246,0.3); color: #93c5fd; letter-spacing: 0.04em;">
                                Scheduled
                            </span>
                        </Show>
                        <Show when={isCompleted() && winner() === "tie"}>
                            <span style="font-size: 0.68rem; font-weight: 600; padding: 0.15rem 0.55rem; border-radius: 20px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.14); color: rgba(255,255,255,0.5); letter-spacing: 0.04em;">
                                Tie
                            </span>
                        </Show>
                    </div>
                </div>

                {/* Teams */}
                <div style="display: flex; flex-direction: column; gap: 0.2rem;">
                    <TeamRow
                        teamId={props.game.homeTeamId}
                        teamName={homeTeamName()}
                        score={props.game.homeScore}
                        isWinner={winner() === "home"}
                        isCompleted={isCompleted()}
                        side="home"
                        highlightResult={highlightResult()}
                    />
                    <TeamRow
                        teamId={props.game.awayTeamId}
                        teamName={awayTeamName()}
                        score={props.game.awayScore}
                        isWinner={winner() === "away"}
                        isCompleted={isCompleted()}
                        side="away"
                        highlightResult={highlightResult()}
                    />
                </div>

                <div style="display: flex; justify-content: center; padding-top: 0.35rem;">
                    <span style="font-size: 0.62rem; color: rgba(255,255,255,0.28); text-transform: uppercase; letter-spacing: 0.08em;">
                        {isCompleted() ? "View Stats" : "Details"}
                    </span>
                </div>
            </div>

            {/* Stats modal — lazily fetches stats when opened */}
            <Show when={statsOpen()}>
                <GameStatsModal
                    game={props.game}
                    onClose={() => setStatsOpen(false)}
                />
            </Show>
        </div>
    );
};

export default GameCard;
