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

    var teams: string[] = [];
    if (teamNames) {
        if (teamNames.length !== numberOfTeams) {
            throw new Error(`teamNames length (${teamNames.length}) must match numberOfTeams (${numberOfTeams})`);
        }
        teams = teamNames;
    } else {
        teams = Array.from({ length: numberOfTeams }, (_, i) => `Team ${i + 1}`);
    }

    const pairCount = new Map<string, number>();
    const pairKey = (a: string, b: string): string => {
        const ai = teams.indexOf(a);
        const bi = teams.indexOf(b);
        return ai < bi ? `${a}|${b}` : `${b}|${a}`;
    };

    const gameCount = new Map<string, number>();
    for (const t of teams) gameCount.set(t, 0);

    const allPairs: [string, string][] = [];
    for (let i = 0; i < teams.length; i++) {
        for (let j = i + 1; j < teams.length; j++) {
            allPairs.push([teams[i]!, teams[j]!]);
        }
    }

    const gameQueue: [string, string][] = [];

    const circleTeams = numberOfTeams % 2 === 0
        ? [...teams]
        : [...teams, "BYE"];

    const n = circleTeams.length;
    const roundsPerCycle = n - 1;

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
            const last = rotation[n - 1]!;
            rotation.splice(n - 1, 1);
            rotation.splice(1, 0, last);
        }
        return rounds;
    };

    let cycleRounds = generateCycleRounds();
    let cycleIndex = 0;
    let cycleNumber = 0;

    while (true) {
        if ([...gameCount.values()].every(c => c >= numberOfGames)) break;

        if (cycleIndex === 0 && cycleNumber > 0) {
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

            const minGlobalPlays = Math.min(...allPairs.map(([x, y]) => pairCount.get(pairKey(x, y)) ?? 0));
            if (timesPlayed > minGlobalPlays) continue;

            if ((gameCount.get(a) ?? 0) >= numberOfGames) continue;
            if ((gameCount.get(b) ?? 0) >= numberOfGames) continue;

            gameQueue.push([a, b]);
            pairCount.set(key, timesPlayed + 1);
            gameCount.set(a, (gameCount.get(a) ?? 0) + 1);
            gameCount.set(b, (gameCount.get(b) ?? 0) + 1);
        }

        if (cycleIndex > roundsPerCycle * numberOfGames * numberOfTeams) break;
    }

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

