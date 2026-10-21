import { Component, For, createSignal } from 'solid-js';
import type { Game } from '../../types';
import {
    groupGamesByDate,
    sortGamesChronologically,
    getSortedDateKeys,
    sortGamesByTime,
    type GameSortOrder,
} from '../../utils/schedule';
import DateHeader from './DateHeader';
import GameCard from './GameCard';

interface ScheduleListProps {
    games: Game[];
    /** Date-group order. `asc` (default) = oldest first, `desc` = newest first. */
    sortOrder?: GameSortOrder;
    /**
     * When set, the winning row in each game is colored by that team's
     * result: light green for a win, light red for a loss.
     */
    highlightTeamId?: number;
}

const ScheduleList: Component<ScheduleListProps> = (props) => {
    const sortOrder = () => props.sortOrder ?? 'asc';
    const sortedGames = () => sortGamesChronologically(props.games, sortOrder());
    const groupedGames = () => groupGamesByDate(sortedGames());
    const dateKeys = () => getSortedDateKeys(groupedGames(), sortOrder());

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
                    // Inside a day, games always read earliest → latest, even
                    // when the date groups themselves are newest → oldest.
                    const gamesForDate = () =>
                        sortGamesByTime(groupedGames().get(dateKey) ?? []);

                    return (
                        <section
                            style="position: relative; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.09); border-radius: 14px; overflow: hidden; backdrop-filter: blur(8px); box-shadow: 0 8px 24px rgba(0,0,0,0.2);"
                        >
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
                                    {(game) => (
                                        <GameCard
                                            game={game}
                                            highlightTeamId={props.highlightTeamId}
                                        />
                                    )}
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
