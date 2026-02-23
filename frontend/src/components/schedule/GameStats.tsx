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
    <div style="flex: 1; min-width: 0;">
      <h4
        style="font-family: 'Barlow Condensed', sans-serif; font-size: 1rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: rgba(255,255,255,0.85); margin-bottom: 0.5rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"
      >
        {props.teamName}
      </h4>
      <div style="overflow-x: auto;">
        <table style="width: 100%; font-size: 0.8rem;">
          <thead>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
              <th style="text-align: left; padding: 0.3rem 0.5rem 0.3rem 0; font-weight: 600; color: rgba(255,255,255,0.35); letter-spacing: 0.04em; text-transform: uppercase; font-size: 0.7rem;">Player</th>
              <th style="text-align: center; padding: 0.3rem 0.5rem; font-weight: 600; color: rgba(255,255,255,0.35); letter-spacing: 0.04em; text-transform: uppercase; font-size: 0.7rem; width: 3rem;">#</th>
              <th style="text-align: right; padding: 0.3rem 0 0.3rem 0.5rem; font-weight: 600; color: #d4b93f; letter-spacing: 0.04em; text-transform: uppercase; font-size: 0.7rem; width: 3rem;">PTS</th>
            </tr>
          </thead>
          <tbody>
            <For each={sortedStats()}>
              {(stat) => (
                <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                  <td style="padding: 0.4rem 0.5rem 0.4rem 0; color: rgba(255,255,255,0.75); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 120px;">
                    {stat.firstName} {stat.lastName}
                  </td>
                  <td style="padding: 0.4rem 0.5rem; text-align: center; color: rgba(255,255,255,0.3);">
                    {stat.jerseyNumber ?? '-'}
                  </td>
                  <td style="padding: 0.4rem 0 0.4rem 0.5rem; text-align: right; font-weight: 600; color: rgba(255,255,255,0.85);">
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
        <p style="font-size: 0.82rem; color: rgba(255,255,255,0.3); text-align: center; padding: 0.5rem 0;">
          No stats available for this game.
        </p>
      }
    >
      <div style="display: flex; flex-direction: column; gap: 1.5rem; padding-top: 0.25rem;">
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
