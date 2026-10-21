import { describe, expect, it } from 'vitest';
import type { Game } from '../types';
import {
  getSortedDateKeys,
  groupGamesByDate,
  sortGamesByTime,
  sortGamesChronologically,
} from './schedule';

function makeGame(
  id: number,
  gameTime: string,
  status: Game['status'] = 'scheduled'
): Game {
  return {
    id,
    homeTeamId: 1,
    awayTeamId: 2,
    homeScore: 0,
    awayScore: 0,
    gameTime,
    status,
    isPlayoff: false,
  };
}

const early = makeGame(1, '2024-02-10T18:00:00');
const late = makeGame(2, '2024-02-10T20:00:00');
const nextDay = makeGame(3, '2024-02-11T18:00:00');

describe('sortGamesChronologically', () => {
  it('sorts oldest to newest by default', () => {
    expect(
      sortGamesChronologically([nextDay, late, early]).map((g) => g.id)
    ).toEqual([1, 2, 3]);
  });

  it('sorts newest to oldest when order is desc', () => {
    expect(
      sortGamesChronologically([early, nextDay, late], 'desc').map((g) => g.id)
    ).toEqual([3, 2, 1]);
  });

  it('does not mutate the input array', () => {
    const games = [nextDay, early];
    sortGamesChronologically(games, 'desc');
    expect(games).toEqual([nextDay, early]);
  });
});

describe('sortGamesByTime', () => {
  it('sorts earliest to latest by default', () => {
    expect(sortGamesByTime([late, early]).map((g) => g.id)).toEqual([1, 2]);
  });

  it('sorts latest to earliest when order is desc', () => {
    expect(sortGamesByTime([early, late], 'desc').map((g) => g.id)).toEqual([
      2, 1,
    ]);
  });
});

describe('getSortedDateKeys', () => {
  const grouped = groupGamesByDate([nextDay, early, late]);

  it('returns date keys oldest first by default', () => {
    expect(getSortedDateKeys(grouped)).toEqual(['2024-02-10', '2024-02-11']);
  });

  it('returns date keys newest first when order is desc', () => {
    expect(getSortedDateKeys(grouped, 'desc')).toEqual([
      '2024-02-11',
      '2024-02-10',
    ]);
  });
});
