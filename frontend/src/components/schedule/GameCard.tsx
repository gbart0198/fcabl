import { Component, Show, createSignal } from "solid-js";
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
        <span class={`truncate ${textClass()}`}>{props.teamName}</span>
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
    <div class="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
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
            teamName={homeTeamName()}
            score={props.game.homeScore}
            isWinner={winner() === "home"}
            isCompleted={isCompleted()}
            side="home"
          />
          <TeamRow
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
