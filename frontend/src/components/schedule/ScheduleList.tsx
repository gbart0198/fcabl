import { Component, For } from 'solid-js';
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

  return (
    <div class="space-y-8">
      <For each={dateKeys()}>
        {(dateKey) => {
          const gamesForDate = () =>
            sortGamesByTime(groupedGames().get(dateKey) ?? []);

          return (
            <section>
              <DateHeader date={dateKey} />
              <div class="mt-4 space-y-3">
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
