/*
 * Scheduling constraints:
 * Max of maxGamesPerDay games per day (configurable, defaults to 2)
 * Each team can only play once per day
 * Each team must play a total of N games, where N is an input parameter >= the number of teams - 1
 * Each team must play against every other team at least once
 * Each team should not play against a team M times until they have played against all other teams at least M-1 times
 */
function generateRoundRobinSchedule(
    numberOfTeams: number,
    numberOfGames: number,
    teamNames?: string[] | undefined,
    maxGamesPerDay?: number
): Map<string, string[]> {
    if (numberOfTeams < 2) {
        throw new Error("numberOfTeams must be at least 2");
    }
    const minGames = numberOfTeams - 1;
    if (numberOfGames < minGames) {
        throw new Error(
            `numberOfGames (${numberOfGames}) must be >= numberOfTeams - 1 (${minGames}) ` +
            `so that every team can play every other team at least once`
        );
    }
    const maxSimultaneousGames = Math.floor(numberOfTeams / 2);
    // Resolve effective maxGamesPerDay: default to 2, but never exceed the
    // theoretical simultaneous-game ceiling (which depends on numberOfTeams).
    const resolvedMaxGamesPerDay = maxGamesPerDay ?? Math.min(2, maxSimultaneousGames);
    if (resolvedMaxGamesPerDay < 1) {
        throw new Error("maxGamesPerDay must be at least 1");
    }
    if (maxGamesPerDay !== undefined && maxGamesPerDay > maxSimultaneousGames) {
        throw new Error(
            `maxGamesPerDay (${maxGamesPerDay}) cannot exceed floor(numberOfTeams / 2) (${maxSimultaneousGames}), ` +
            `since only ${maxSimultaneousGames} games can run simultaneously with ${numberOfTeams} teams`
        );
    }

    // Build team labels: "Team 1", "Team 2", ...
    // If teamNames are provided, use those instead (but still validate length).
    var teams: string[] = [];
    if (teamNames) {
        if (teamNames.length !== numberOfTeams) {
            throw new Error(`teamNames length (${teamNames.length}) must match numberOfTeams (${numberOfTeams})`);
        }
        teams = teamNames;
    } else {
        teams = Array.from({ length: numberOfTeams }, (_, i) => `Team ${i + 1}`);
    }

    // Track how many times each pair has been scheduled.
    // Key: canonical "Team A|Team B" (lower index first).
    const pairCount = new Map<string, number>();
    const pairKey = (a: string, b: string): string => {
        // Ensure canonical order by team index
        const ai = teams.indexOf(a);
        const bi = teams.indexOf(b);
        return ai < bi ? `${a}|${b}` : `${b}|${a}`;
    };

    // gameCount[team] = how many games this team has been scheduled for
    const gameCount = new Map<string, number>();
    for (const t of teams) gameCount.set(t, 0);

    // All unique pairs
    const allPairs: [string, string][] = [];
    for (let i = 0; i < teams.length; i++) {
        for (let j = i + 1; j < teams.length; j++) {
            allPairs.push([teams[i]!, teams[j]!]);
        }
    }

    // The ordered list of games to be played (before day-assignment)
    const gameQueue: [string, string][] = [];

    /*
     * Build the game queue respecting constraint 5:
     * A pair may not play their M-th game until every pair has played at least M-1 times.
     *
     * We do this in "rounds". In each round we schedule each pair at most once,
     * using the circle-method (round-robin) to keep each round conflict-free where
     * possible. We keep scheduling rounds until every team has reached numberOfGames.
     *
     * Within a round we use the circle method to order matchups so that the
     * greedy day-assignment can pack them efficiently.
     */

    // Generate rounds using the circle method.
    // For an even number of teams this produces (n-1) rounds of (n/2) games each,
    // covering every pair exactly once — a perfect 1-factor decomposition.
    // For odd n we add a "bye" (dummy) team so the math stays even, then drop
    // any game that involves the bye.
    const circleTeams = numberOfTeams % 2 === 0
        ? [...teams]
        : [...teams, "BYE"];

    const n = circleTeams.length; // always even
    const roundsPerCycle = n - 1;

    // Generate one full cycle of rounds (covers every pair once)
    const generateCycleRounds = (): [string, string][][] => {
        const rounds: [string, string][][] = [];
        const rotation = [...circleTeams];

        for (let r = 0; r < roundsPerCycle; r++) {
            const round: [string, string][] = [];
            for (let i = 0; i < n / 2; i++) {
                const home = rotation[i]!;
                const away = rotation[n - 1 - i]!;
                if (home !== "BYE" && away !== "BYE") {
                    round.push([home, away]);
                }
            }
            rounds.push(round);
            // Rotate: keep index 0 fixed, rotate the rest
            const last = rotation[n - 1]!;
            rotation.splice(n - 1, 1);
            rotation.splice(1, 0, last);
        }
        return rounds;
    };

    // Keep adding rounds until every team has numberOfGames scheduled.
    let cycleRounds = generateCycleRounds();
    let cycleIndex = 0; // which round within the current cycle we're on
    let cycleNumber = 0; // how many full cycles have been completed (= min plays per pair so far)

    while (true) {
        // Check if every team already has numberOfGames
        if ([...gameCount.values()].every(c => c >= numberOfGames)) break;

        // Pull the next round from the cycle
        if (cycleIndex === 0 && cycleNumber > 0) {
            // Starting a new cycle: regenerate (same structure, but used to track M)
            cycleRounds = generateCycleRounds();
        }

        const round = cycleRounds[cycleIndex % roundsPerCycle]!;
        cycleIndex++;
        if (cycleIndex % roundsPerCycle === 0) {
            cycleNumber++;
            cycleIndex = 0;
        }

        for (const [a, b] of round) {
            const key = pairKey(a, b);
            const timesPlayed = pairCount.get(key) ?? 0;

            // Constraint 5: pair may only play their (timesPlayed+1)-th game
            // if every pair has already played at least timesPlayed times.
            const minGlobalPlays = Math.min(...allPairs.map(([x, y]) => pairCount.get(pairKey(x, y)) ?? 0));
            if (timesPlayed > minGlobalPlays) continue; // not yet balanced enough

            // Don't over-schedule either team
            if ((gameCount.get(a) ?? 0) >= numberOfGames) continue;
            if ((gameCount.get(b) ?? 0) >= numberOfGames) continue;

            gameQueue.push([a, b]);
            pairCount.set(key, timesPlayed + 1);
            gameCount.set(a, (gameCount.get(a) ?? 0) + 1);
            gameCount.set(b, (gameCount.get(b) ?? 0) + 1);
        }

        // Safety: if we've looped far more than needed, break to avoid infinite loop
        if (cycleIndex > roundsPerCycle * numberOfGames * numberOfTeams) break;
    }

    /*
     * Assign games to days.
     * Rules:
     *   - Max maxGamesPerDay games per day
     *   - Each team plays at most once per day
     *
     * Greedy approach: maintain a pointer into gameQueue; each day, greedily pick
     * up to maxGamesPerDay non-conflicting games.
     */
    const schedule = new Map<string, string[]>();
    const scheduled = new Array<boolean>(gameQueue.length).fill(false);
    let remaining = gameQueue.length;
    let day = 1;

    while (remaining > 0) {
        const dayGames: string[] = [];
        const teamsPlayingToday = new Set<string>();

        for (let i = 0; i < gameQueue.length && dayGames.length < resolvedMaxGamesPerDay; i++) {
            if (scheduled[i]) continue;
            const [a, b] = gameQueue[i]!;
            if (teamsPlayingToday.has(a) || teamsPlayingToday.has(b)) continue;

            dayGames.push(`${a} vs ${b}`);
            teamsPlayingToday.add(a);
            teamsPlayingToday.add(b);
            scheduled[i] = true;
            remaining--;
        }

        schedule.set(`Day ${day}`, dayGames);
        day++;
    }

    return schedule;
}

export { generateRoundRobinSchedule as generateSchedule };

