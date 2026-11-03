import { describe, expect, it } from 'vitest';
import type { Game, Team } from '../types';
import { calculateStandings, calculateTeamStats, getHeadToHeadDifferential } from './standings';

function makeTeam(id: number, name: string): Team {
  return {
    id,
    name,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  };
}

function makeGame(
  id: number,
  homeTeamId: number,
  awayTeamId: number,
  homeScore: number,
  awayScore: number,
  status: Game['status'] = 'completed'
): Game {
  return {
    id,
    homeTeamId,
    awayTeamId,
    homeScore,
    awayScore,
    gameTime: '2024-02-10T18:00:00',
    status,
    isPlayoff: false,
  };
}

const teamA = makeTeam(1, 'Team A');
const teamB = makeTeam(2, 'Team B');
const teamC = makeTeam(3, 'Team C');

describe('calculateTeamStats', () => {
  it('attributes home and away scores to the requested team', () => {
    const games = [
      makeGame(1, 1, 2, 30, 20),
      makeGame(2, 2, 1, 10, 40),
      makeGame(3, 1, 3, 15, 25),
    ];

    expect(calculateTeamStats(games, 1)).toEqual({
      wins: 2,
      losses: 1,
      totalPoints: 85,
      totalPointsAgainst: 55,
      avgPoints: 85 / 3,
      avgPointsAgainst: 55 / 3,
    });
  });

  it('ignores scheduled games and games the team did not play in', () => {
    const games = [
      makeGame(1, 1, 2, 30, 20),
      makeGame(2, 2, 3, 99, 1, 'scheduled'),
      makeGame(3, 2, 3, 50, 40),
    ];

    expect(calculateTeamStats(games, 1)).toMatchObject({
      wins: 1,
      losses: 0,
      totalPoints: 30,
      totalPointsAgainst: 20,
      avgPoints: 30,
      avgPointsAgainst: 20,
    });
  });

  it('counts ties in the scoring averages but not as wins or losses', () => {
    expect(
      calculateTeamStats([makeGame(1, 1, 2, 20, 20)], 1)
    ).toMatchObject({
      wins: 0,
      losses: 0,
      avgPoints: 20,
      avgPointsAgainst: 20,
    });
  });

  it('returns zero averages when the team has no completed games', () => {
    expect(calculateTeamStats([makeGame(1, 2, 3, 0, 0, 'scheduled')], 1)).toEqual({
      wins: 0,
      losses: 0,
      totalPoints: 0,
      totalPointsAgainst: 0,
      avgPoints: 0,
      avgPointsAgainst: 0,
    });
  });
});

describe('getHeadToHeadDifferential', () => {
  it('nets wins and losses across completed meetings', () => {
    const games = [
      makeGame(1, 1, 2, 30, 20),
      makeGame(2, 2, 1, 40, 10),
      makeGame(3, 1, 2, 50, 10, 'scheduled'),
      makeGame(4, 1, 3, 30, 20),
    ];

    expect(getHeadToHeadDifferential(games, 1, 2)).toBe(0);
    expect(getHeadToHeadDifferential([games[0]], 1, 2)).toBe(1);
    expect(getHeadToHeadDifferential([games[1]], 1, 2)).toBe(-1);
  });
});

describe('calculateStandings', () => {
  it('ranks by wins first and assigns 1-based ranks', () => {
    const games = [
      makeGame(1, 1, 2, 30, 20),
      makeGame(2, 1, 3, 25, 20),
      makeGame(3, 2, 3, 20, 10),
    ];

    const standings = calculateStandings([teamA, teamB, teamC], games);

    expect(standings.map((s) => [s.team.name, s.rank])).toEqual([
      ['Team A', 1],
      ['Team B', 2],
      ['Team C', 3],
    ]);
  });

  it('breaks equal records by head-to-head before total points', () => {
    const games = [
      makeGame(1, 1, 2, 10, 9),
      makeGame(2, 4, 1, 50, 0),
      makeGame(3, 2, 5, 100, 0),
      makeGame(4, 4, 5, 30, 20),
    ];

    const standings = calculateStandings(
      [teamA, teamB, makeTeam(4, 'Team D'), makeTeam(5, 'Team E')],
      games
    );

    expect(
      standings.map((s) => [s.team.name, `${s.wins}-${s.losses}`, s.totalPoints])
    ).toEqual([
      ['Team D', '2-0', 80],
      ['Team A', '1-1', 10],
      ['Team B', '1-1', 109],
      ['Team E', '0-2', 20],
    ]);
  });

  it('breaks head-to-head ties by total points, then fewest points allowed', () => {
    const games = [
      makeGame(1, 1, 4, 31, 20),
      makeGame(2, 2, 5, 40, 20),
    ];

    expect(calculateStandings([makeTeam(1, 'Low'), makeTeam(2, 'High')], games).map((s) => s.team.name)).toEqual([
      'High',
      'Low',
    ]);

    const pointsAllowed = calculateStandings(
      [makeTeam(3, 'Tight'), makeTeam(4, 'Loose')],
      [makeGame(3, 3, 5, 20, 10), makeGame(4, 4, 5, 20, 15)]
    );

    expect(pointsAllowed.map((s) => s.team.name)).toEqual(['Tight', 'Loose']);
  });

  it('does not mutate the input team array', () => {
    const teams = [teamB, teamA];
    calculateStandings(teams, []);

    expect(teams).toEqual([teamB, teamA]);
  });
});
