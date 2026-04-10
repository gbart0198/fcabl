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
        <div class="space-y-4">
            <For each={dateKeys()}>
                {(dateKey) => {
                    const gamesForDate = () =>
                        sortGamesByTime(groupedGames().get(dateKey) ?? []);

                    return (
                        <section
                            style="position: relative; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.09); border-radius: 14px; overflow: hidden; backdrop-filter: blur(8px); box-shadow: 0 8px 24px rgba(0,0,0,0.2);"
                        >
                            {/* Gold accent bar at top of the card */}
                            <div style="position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, #d4b93f, #b4992f);" />

                            <DateHeader
                                date={dateKey}
                                isOpen={isOpen(dateKey)}
                                gameCount={gamesForDate().length}
                                onClick={() => toggle(dateKey)}
                            />

                            {/* Bottom border of header shown when open */}
                            <div
                                style={isOpen(dateKey)
                                    ? 'height: 1px; background: rgba(255,255,255,0.07); margin: 0 1.25rem; transition: opacity 0.15s ease;'
                                    : 'height: 1px; background: rgba(255,255,255,0.07); margin: 0 1.25rem; opacity: 0;'}
                            />

                            <div
                                style={isOpen(dateKey)
                                    ? 'overflow: hidden; transition: opacity 0.2s ease;'
                                    : 'overflow: hidden; height: 0; opacity: 0; pointer-events: none;'}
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
