import { Component, For, Show } from 'solid-js';
import type { PlayerStat } from '../../types';

interface GameStatsProps {
    homeStats: PlayerStat[];
    awayStats: PlayerStat[];
    homeTeamName: string;
    awayTeamName: string;
}

interface StatsTableProps {
    stats: PlayerStat[];
    teamName: string;
}

const StatsTable: Component<StatsTableProps> = (props) => {
    const sortedStats = () =>
        [...props.stats].sort((a, b) => b.score - a.score);

    return (
        <div class="flex-1 min-w-0">
            <h4 class="font-semibold text-lg text-gray-700 mb-2 truncate">
                {props.teamName}
            </h4>
            <div class="overflow-x-auto">
                <table class="w-full text-sm">
                    <thead>
                        <tr class="border-b border-gray-200">
                            <th class="text-left py-1 pr-2 font-medium text-gray-500">Player</th>
                            <th class="text-center py-1 px-2 font-medium text-gray-500 w-12">#</th>
                            <th class="text-right py-1 pl-2 font-medium text-gray-500 w-12">PTS</th>
                        </tr>
                    </thead>
                    <tbody>
                        <For each={sortedStats()}>
                            {(stat) => (
                                <tr class="border-b border-gray-100 last:border-0">
                                    <td class="py-1.5 pr-2 truncate max-w-[120px]">
                                        {stat.firstName} {stat.lastName}
                                    </td>
                                    <td class="py-1.5 px-2 text-center text-gray-500">
                                        {stat.jerseyNumber ?? '-'}
                                    </td>
                                    <td class="py-1.5 pl-2 text-right font-medium">
                                        {stat.score}
                                    </td>
                                </tr>
                            )}
                        </For>
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const GameStats: Component<GameStatsProps> = (props) => {
    const hasStats = () =>
        (props.homeStats?.length ?? 0) > 0 || (props.awayStats?.length ?? 0) > 0;

    return (
        <Show
            when={hasStats()}
            fallback={
                <p class="text-sm text-gray-500 text-center py-2">
                    No stats available for this game.
                </p>
            }
        >
            <div class="flex flex-col sm:flex-row gap-6 pt-2">
                <Show when={(props.homeStats?.length ?? 0) > 0}>
                    <StatsTable stats={props.homeStats} teamName={props.homeTeamName} />
                </Show>
                <Show when={(props.awayStats?.length ?? 0) > 0}>
                    <StatsTable stats={props.awayStats} teamName={props.awayTeamName} />
                </Show>
            </div>
        </Show>
    );
};

export default GameStats;
