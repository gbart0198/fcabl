import { Component, Show, createSignal } from "solid-js";
import { A } from "@solidjs/router";
import type { Game, TeamMap } from "../../types";
import { formatGameTime, getWinner, getTeamName } from "../../utils/schedule";
import GameStats from "./GameStats";
import { ChevronDown } from "@/icons";

interface GameCardProps {
    game: Game;
    teamMap: TeamMap;
}

interface TeamRowProps {
    teamId: number;
    teamName: string;
    score: number;
    isWinner: boolean;
    isCompleted: boolean;
    side: "home" | "away";
}

const TeamRow: Component<TeamRowProps> = (props) => {
    const bgStyle = () => {
        if (!props.isCompleted) return "";
        if (props.isWinner)
            return "background: rgba(16,185,129,0.12); border-radius: 6px;";
        return "";
    };

    const nameStyle = () => {
        if (!props.isCompleted) return "color: rgba(255,255,255,0.8);";
        if (props.isWinner) return "color: #6ee7b7; font-weight: 700;";
        return "color: rgba(255,255,255,0.35);";
    };

    const scoreStyle = () => {
        if (props.isWinner) return "color: #6ee7b7; font-weight: 700;";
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
    const [expanded, setExpanded] = createSignal(false);

    const winner = () => getWinner(props.game);
    const isCompleted = () => props.game.status === "completed";
    const homeTeamName = () => getTeamName(props.teamMap, props.game.homeTeamId);
    const awayTeamName = () => getTeamName(props.teamMap, props.game.awayTeamId);

    const hasStats = () =>
        (props.game.homeStats?.length ?? 0) > 0 ||
        (props.game.awayStats?.length ?? 0) > 0;

    const canExpand = () => isCompleted() && hasStats();

    const handleToggle = () => {
        if (canExpand()) {
            setExpanded(!expanded());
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
            {/* Game row */}
            <div
                style={`padding: 0.85rem 1.25rem; ${canExpand() ? "cursor: pointer;" : ""}`}
                onClick={handleToggle}
            >
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem;">
                    <span style="font-size: 0.72rem; color: rgba(255,255,255,0.3); letter-spacing: 0.04em;">
                        {formatGameTime(props.game.gameTime)}
                    </span>
                    <div style="display: flex; align-items: center; gap: 0.4rem;">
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
                    />
                    <TeamRow
                        teamId={props.game.awayTeamId}
                        teamName={awayTeamName()}
                        score={props.game.awayScore}
                        isWinner={winner() === "away"}
                        isCompleted={isCompleted()}
                        side="away"
                    />
                </div>

                <Show when={canExpand()}>
                    <div style="display: flex; justify-content: center; padding-top: 0.5rem;">
                        <ChevronDown
                            expanded={expanded()}
                            style={{
                                width: "1rem",
                                height: "1rem",
                                color: "rgba(255,255,255,0.3)",
                            }}
                        />
                    </div>
                </Show>
            </div>

            {/* Expandable Stats */}
            <Show when={expanded()}>
                <div style="border-top: 1px solid rgba(255,255,255,0.07); background: rgba(0,0,0,0.15); padding: 1rem 1.25rem;">
                    <GameStats
                        homeStats={props.game.homeStats ?? []}
                        awayStats={props.game.awayStats ?? []}
                        homeTeamName={homeTeamName()}
                        awayTeamName={awayTeamName()}
                    />
                </div>
            </Show>
        </div>
    );
};

export default GameCard;
