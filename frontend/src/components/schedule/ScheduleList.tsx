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
        <div class="schedule-days">
            <For each={dateKeys()}>
                {(dateKey) => {
                    const gamesForDate = () =>
                        sortGamesByTime(groupedGames().get(dateKey) ?? []);

                    return (
                        <section class="schedule-day card">
                            <DateHeader
                                date={dateKey}
                                isOpen={isOpen(dateKey)}
                                gameCount={gamesForDate().length}
                                onClick={() => toggle(dateKey)}
                            />

                            <div class="schedule-day-body" hidden={!isOpen(dateKey)}>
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

            <style>{`
                .schedule-days {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }

                .schedule-day {
                    overflow: hidden;
                }

                .schedule-day-body {
                    border-top: 1px solid var(--line);
                }

                .date-header {
                    display: flex;
                    width: 100%;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    padding: 14px 16px;
                    background: transparent;
                    border: 0;
                    text-align: left;
                    transition: background 150ms ease;
                }

                .date-header:hover {
                    background: var(--surface-2);
                }

                .date-header-left {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    min-width: 0;
                }

                .date-header h2 {
                    margin: 0;
                    font-size: 15px;
                    font-weight: 600;
                    letter-spacing: -0.01em;
                }

                .date-header-chevron {
                    width: 18px;
                    height: 18px;
                    flex-shrink: 0;
                    color: var(--ink-3);
                    transition: transform 180ms ease;
                }

                @media (min-width: 768px) {
                    .date-header { padding: 16px 20px; }
                    .date-header h2 { font-size: 16px; }
                }
            `}</style>
        </div>
    );
};

export default ScheduleList;
