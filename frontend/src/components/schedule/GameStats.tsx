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
    <div class="stats-table-wrap">
      <h4>{props.teamName}</h4>
      <div style="overflow-x: auto;">
        <table class="stats-table">
          <thead>
            <tr>
              <th style="text-align: left;">Player</th>
              <th style="text-align: center; width: 44px;">#</th>
              <th style="text-align: right; width: 44px;">PTS</th>
            </tr>
          </thead>
          <tbody>
            <For each={sortedStats()}>
              {(stat) => (
                <tr>
                  <td class="stats-player">
                    {stat.firstName} {stat.lastName}
                  </td>
                  <td class="stats-jersey">{stat.jerseyNumber ?? '–'}</td>
                  <td class="stats-score">{stat.score}</td>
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
        <p class="muted" style="font-size: 14px; text-align: center; padding: 12px 0;">
          No player stats were recorded for this game.
        </p>
      }
    >
      <div class="stats-grid">
        <Show when={(props.homeStats?.length ?? 0) > 0}>
          <StatsTable stats={props.homeStats} teamName={props.homeTeamName} />
        </Show>
        <Show when={(props.awayStats?.length ?? 0) > 0}>
          <StatsTable stats={props.awayStats} teamName={props.awayTeamName} />
        </Show>
      </div>

      <style>{`
        .stats-grid {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        @media (min-width: 860px) {
          .stats-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
          }
        }

        .stats-table-wrap {
          min-width: 0;
          border: 1px solid var(--line);
          border-radius: 12px;
          overflow: hidden;
        }

        .stats-table-wrap h4 {
          margin: 0;
          padding: 10px 14px;
          background: var(--surface-2);
          border-bottom: 1px solid var(--line);
          font-size: 13px;
          font-weight: 600;
          letter-spacing: -0.01em;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .stats-table {
          width: 100%;
          border-collapse: collapse;
        }

        .stats-table th {
          padding: 8px 14px;
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: var(--ink-3);
          border-bottom: 1px solid var(--line);
        }

        .stats-table td {
          padding: 9px 14px;
          border-bottom: 1px solid var(--line);
          font-size: 13px;
        }

        .stats-table tr:last-child td { border-bottom: 0; }

        .stats-player {
          color: var(--ink-2);
          max-width: 180px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .stats-jersey {
          text-align: center;
          color: var(--ink-4);
          font-variant-numeric: tabular-nums;
        }

        .stats-score {
          text-align: right;
          color: var(--ink);
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }
      `}</style>
    </Show>
  );
};

export default GameStats;
