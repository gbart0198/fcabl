import { Component, For, createSignal } from 'solid-js';
import type { Game, TeamMap } from '../../types';
import {
    groupGamesByDate,
    sortGamesChronologically,
    getSortedDateKeys,
    sortGamesByTime,
} from '../../utils/schedule';
import DateHeader from './DateHeader';
import GameCard from './GameCard';

interface ScheduleListProps {
    games: Game[];
    teamMap: TeamMap;
}

const ScheduleList: Component<ScheduleListProps> = (props) => {
    const sortedGames = () => sortGamesChronologically(props.games);
    const groupedGames = () => groupGamesByDate(sortedGames());
    const dateKeys = () => getSortedDateKeys(groupedGames());

    // Track which dates have been explicitly collapsed.
    // All dates start open; toggling adds/removes from the closed set.
    const [closedDates, setClosedDates] = createSignal<Set<string>>(new Set());

    const isOpen = (dateKey: string) => !closedDates().has(dateKey);

    const toggle = (dateKey: string) => {
        setClosedDates((prev) => {
            const next = new Set(prev);
            if (next.has(dateKey)) {
                next.delete(dateKey);
            } else {
                next.add(dateKey);
            }
            return next;
        });
    };

    return (
        <div class="space-y-6">
            <For each={dateKeys()}>
                {(dateKey) => {
                    const gamesForDate = () =>
                        sortGamesByTime(groupedGames().get(dateKey) ?? []);

                    return (
                        <section>
                            <DateHeader
                                date={dateKey}
                                isOpen={isOpen(dateKey)}
                                onClick={() => toggle(dateKey)}
                            />
                            <div
                                style={isOpen(dateKey)
                                    ? 'overflow: hidden; transition: opacity 0.2s ease;'
                                    : 'overflow: hidden; height: 0; opacity: 0; pointer-events: none;'}
                                class="mt-3 space-y-3"
                            >
                                <For each={gamesForDate()}>
                                    {(game) => <GameCard game={game} teamMap={props.teamMap} />}
                                </For>
                            </div>
                        </section>
                    );
                }}
            </For>
        </div>
    );
};

export default ScheduleList;
