import { Component, Show, createSignal } from "solid-js";
import { A } from "@solidjs/router";
import type { Game, TeamMap } from "../../types";
import { formatGameTime, getWinner, getTeamName } from "../../utils/schedule";
import GameStats from "./GameStats";

interface GameCardProps {
    game: Game;
    teamMap: TeamMap;
}

const ChevronIcon: Component<{ expanded: boolean }> = (props) => (
    <svg
        class={`w-5 h-5 transition-transform duration-200 ${props.expanded ? "rotate-180" : ""}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
    >
        <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M19 9l-7 7-7-7"
        />
    </svg>
);

interface TeamRowProps {
    teamId: number;
    teamName: string;
    score: number;
    isWinner: boolean;
    isCompleted: boolean;
    side: "home" | "away";
}

const TeamRow: Component<TeamRowProps> = (props) => {
    const bgClass = () => {
        if (!props.isCompleted) return "";
        if (props.isWinner) return "bg-green-50";
        return "";
    };

    const textClass = () => {
        if (!props.isCompleted) return "text-gray-700";
        if (props.isWinner) return "text-green-800 font-bold";
        return "text-gray-500";
    };

    return (
        <div
            class={`flex items-center justify-between py-2 px-3 rounded ${bgClass()}`}
        >
            <div class="flex items-center gap-2 min-w-0 flex-1">
                <span class="text-xs text-gray-400 uppercase w-10 shrink-0">
                    {props.side === "home" ? "HOME" : "AWAY"}
                </span>
                <A
                    href={`/teams/${props.teamId}`}
                    class={`truncate hover:underline ${textClass()}`}
                    onClick={(e) => e.stopPropagation()}
                >
                    {props.teamName}
                </A>
            </div>
            <Show when={props.isCompleted}>
                <span class={`text-lg font-mono tabular-nums ${textClass()}`}>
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
        <div class="relative bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow duration-300">
            {/* Accent bar */}
            <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary-light to-primary-dark" />
            {/* Game Header */}
            <div
                class={`p-4 ${canExpand() ? "cursor-pointer hover:bg-gray-50" : ""}`}
                onClick={handleToggle}
            >
                <div class="flex items-center justify-between mb-2">
                    <span class="text-sm text-gray-500">
                        {formatGameTime(props.game.gameTime)}
                    </span>
                    <div class="flex items-center gap-2">
                        <Show when={!isCompleted()}>
                            <span class="text-xs font-medium px-2 py-1 rounded bg-blue-100 text-blue-700">
                                Scheduled
                            </span>
                        </Show>
                        <Show when={isCompleted() && winner() === "tie"}>
                            <span class="text-xs font-medium px-2 py-1 rounded bg-gray-100 text-gray-700">
                                Tie
                            </span>
                        </Show>
                    </div>
                </div>

                {/* Teams */}
                <div class="space-y-1">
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
                <div class="flex justify-center pt-3">
                    <Show when={canExpand()}>
                        <ChevronIcon expanded={expanded()} />
                    </Show>
                </div>
            </div>

            {/* Expandable Stats */}
            <Show when={expanded()}>
                <div class="border-t border-gray-200 bg-gray-50 p-4">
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
