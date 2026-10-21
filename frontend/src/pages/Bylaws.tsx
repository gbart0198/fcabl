import { A } from '@solidjs/router';
import { For, type Component } from 'solid-js';

const sanctions = [
    {
        infraction: 'Use of alcohol or drugs',
        directedTowards: 'During a game, practice, or other league or team event where players are present',
        penalty: '1st offense: Suspension for the remainder of the season.',
    },
    {
        infraction:
            'Knowingly requiring or allowing a player to play while having a serious injury that creates unsafe playing conditions (including failure to notify staff at the time of injury).',
        directedTowards: 'During a game, practice, or other league or team event where players are present',
        penalty: '1st offense: Two-game suspension and a meeting with league staff. 2nd offense: Suspension for the remainder of the season.',
    },
    {
        infraction: 'Foul or abusive language',
        directedTowards: 'A player, coach, official, or spectator',
        penalty: '1st offense: Ejection from the current game and a one-game suspension. 2nd offense: Two-game suspension and a meeting with league staff.',
    },
    {
        infraction: 'Threatening or derogatory gesture or language',
        directedTowards: 'A player, coach, official, or spectator',
        penalty: '1st offense: Ejection from the current game and a two-game suspension. 2nd offense: Suspension for the remainder of the season.',
    },
    {
        infraction: 'Knowingly permitting a player to participate in a game without having registered for the program',
        directedTowards: 'League and league administrators',
        penalty: 'Ejection for the remainder of the league or activity season.',
    },
    {
        infraction: 'Striking or bodily assault resulting in contact and/or injury',
        directedTowards: 'A player, coach, official, or spectator',
        penalty: 'Lifetime suspension from all Fairfield County Sports.',
    },
    {
        infraction: 'Use of alcohol or drugs',
        directedTowards: 'Within any county facility during a game, practice, or other league or team event where players are present',
        penalty: 'Lifetime suspension from all Fairfield County Sports.',
    },
    {
        infraction: 'Interference with the conduct of the game',
        directedTowards: 'Resulting in stoppage of play',
        penalty: '1st offense: Ejection from the facility. 2nd offense: Two-week suspension. 3rd offense: Suspension for the remainder of the season.',
    },
    {
        infraction: 'Foul or abusive language',
        directedTowards: 'A player, coach, official, or spectator',
        penalty: 'Ejection from the facility or park and a mandatory meeting with league administrators.',
    },
    {
        infraction: 'Threatening or derogatory gesture and/or language',
        directedTowards: 'A player, coach, official, or spectator',
        penalty: 'Ejection from the facility or park, a one-week suspension from Lancaster Park and Recreation facilities and parks, and a mandatory meeting with league administrators.',
    },
    {
        infraction: 'Striking in any threatening fashion',
        directedTowards: 'A player, coach, official, or spectator',
        penalty: '1st offense: Ejection from the facility or park and a one-year suspension from the date of occurrence. 2nd offense: Lifetime suspension from all Fairfield County Sports.',
    },
];

const Bylaws: Component = () => {
    return (
        <>
            <style>{`
                .bylaws-contact {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                    margin: -10px 0 24px;
                }

                .bylaws-contact-item {
                    display: inline-flex;
                    align-items: center;
                    min-height: 30px;
                    padding: 5px 10px;
                    border-radius: 999px;
                    border: 1px solid var(--line);
                    background: var(--surface);
                    color: var(--ink-2);
                    font-size: 12px;
                    font-weight: 500;
                }

                a.bylaws-contact-item {
                    color: var(--brand);
                    text-decoration: none;
                }

                a.bylaws-contact-item:hover { text-decoration: underline; }

                .bylaws-main {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    min-width: 0;
                }

                .bylaws-card {
                    background: var(--surface);
                    border: 1px solid var(--line);
                    border-radius: var(--radius-lg);
                    padding: 22px 20px;
                    scroll-margin-top: 88px;
                }

                @media (min-width: 640px) {
                    .bylaws-card { padding: 28px; }
                }

                .bylaws-section-title {
                    margin: 0 0 10px;
                    font-family: 'Inter Tight', sans-serif;
                    font-size: 18px;
                    font-weight: 600;
                    letter-spacing: -0.02em;
                    color: var(--ink);
                }

                .bylaws-text {
                    margin: 0;
                    color: var(--ink-2);
                    font-size: 14.5px;
                    line-height: 1.75;
                }

                .bylaws-stack {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }

                .bylaws-list {
                    margin: 0;
                    padding-left: 20px;
                    color: var(--ink-2);
                    font-size: 14.5px;
                    line-height: 1.75;
                }

                .bylaws-list li + li { margin-top: 10px; }

                .bylaws-sublist {
                    margin-top: 8px;
                    padding-left: 18px;
                }

                .bylaws-card strong {
                    color: var(--ink);
                    font-weight: 600;
                }

                .bylaws-table-wrap {
                    margin-top: 16px;
                    border: 1px solid var(--line);
                    border-radius: 12px;
                    overflow: hidden;
                }

                .bylaws-table {
                    width: 100%;
                    border-collapse: collapse;
                }

                .bylaws-table th,
                .bylaws-table td {
                    padding: 10px 14px;
                    text-align: left;
                    vertical-align: top;
                    border-bottom: 1px solid var(--line);
                    color: var(--ink-2);
                    font-size: 13px;
                    line-height: 1.6;
                }

                .bylaws-table th {
                    background: var(--surface-2);
                    color: var(--ink-3);
                    font-size: 10.5px;
                    font-weight: 600;
                    letter-spacing: 0.06em;
                    text-transform: uppercase;
                }

                .bylaws-table tr:last-child td { border-bottom: 0; }

                .bylaws-table td:first-child {
                    color: var(--ink);
                    font-weight: 600;
                }

                @media (max-width: 800px) {
                    .bylaws-table-wrap {
                        border: 0;
                        overflow: visible;
                    }

                    .bylaws-table,
                    .bylaws-table tbody,
                    .bylaws-table tr,
                    .bylaws-table td {
                        display: block;
                        width: 100%;
                    }

                    .bylaws-table thead { display: none; }

                    .bylaws-table tr {
                        margin-bottom: 10px;
                        border: 1px solid var(--line);
                        border-radius: 12px;
                        background: var(--surface);
                        overflow: hidden;
                    }

                    .bylaws-table td {
                        border-bottom: 1px solid var(--line);
                        padding: 12px 14px;
                    }

                    .bylaws-table td:last-child { border-bottom: 0; }

                    .bylaws-table td::before {
                        display: block;
                        margin-bottom: 4px;
                        font-size: 10px;
                        font-weight: 600;
                        letter-spacing: 0.06em;
                        text-transform: uppercase;
                        color: var(--ink-4);
                    }

                    .bylaws-table td:nth-child(1)::before { content: 'Infraction'; }
                    .bylaws-table td:nth-child(2)::before { content: 'Directed towards'; }
                    .bylaws-table td:nth-child(3)::before { content: 'Penalty / sanction'; }

                    .bylaws-table td:first-child { color: var(--ink); }
                }

                .back-link {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    margin-top: 16px;
                    color: var(--ink-3);
                    font-size: 13px;
                    font-weight: 500;
                }

                .back-link svg { width: 15px; height: 15px; }
                .back-link:hover { color: var(--ink); }
            `}</style>

            <div class="page">
                <div class="app-container">
                    <header class="page-header">
                        <div>
                            <div class="eyebrow">FCABL league rules</div>
                            <h1 class="display-lg">League bylaws</h1>
                            <p class="muted" style="margin: 8px 0 0; max-width: 640px; font-size: 15px; line-height: 1.65;">
                                A cleaned-up web version of the Fairfield County Adult Basketball League bylaws.
                                Schedule details reflect Wednesday games from 6–8 PM starting August 5.
                            </p>
                        </div>
                    </header>

                    <div class="bylaws-contact">
                        <div class="bylaws-contact-item">President: Joshua Newman</div>
                        <div class="bylaws-contact-item">740-856-0020</div>
                        <a class="bylaws-contact-item" href="mailto:joshua.newman@fairfieldcountyohio.gov">
                            joshua.newman@fairfieldcountyohio.gov
                        </a>
                    </div>

                    <div class="legal-layout">
                        <nav class="legal-toc" aria-label="On this page">
                            <div class="eyebrow" style="margin-bottom: 8px;">On this page</div>
                            <a href="#objectives">Objectives</a>
                            <a href="#rules">Rules</a>
                            <a href="#conduct">Player's code of conduct</a>
                            <a href="#officials">Officials</a>
                            <a href="#registration">Registration</a>
                            <a href="#schedule">Schedule</a>
                            <a href="#refunds">Refund policy</a>
                            <a href="#rosters">Rosters and players</a>
                            <a href="#uniforms">Uniforms</a>
                            <a href="#length">Length of games</a>
                            <a href="#forfeits">Forfeited games</a>
                            <a href="#league-rules">League specific rules</a>
                            <a href="#technical">Technical foul summary</a>
                            <a href="#discipline">Conduct and discipline</a>
                            <a href="#tournament">Tournament</a>
                            <a href="#eligibility">Tournament eligibility</a>
                            <a href="#awards">Awards and prizes</a>
                            <a href="#staff">Officials and staff</a>
                            <a href="#other">Other concerns</a>
                        </nav>

                        <div class="bylaws-main">
                        <section class="bylaws-card" id="objectives">
                            <h2 class="bylaws-section-title">I. Objectives</h2>
                            <p class="bylaws-text">
                                The objectives of the Fairfield County Adult Basketball League are to promote and conduct a positive leisure-time activity that encourages fitness, healthy competition, and an atmosphere conducive to fun and fellowship.
                            </p>
                        </section>

                        <section class="bylaws-card" id="rules">
                            <h2 class="bylaws-section-title">II. Rules</h2>
                            <p class="bylaws-text">
                                All games in the Fairfield County Adult Basketball League are governed by the current NCAA Basketball Rules (Rule 2-Rule 10), except as specified herein.
                            </p>
                        </section>

                        <section class="bylaws-card" id="conduct">
                            <h2 class="bylaws-section-title">III. Player&apos;s Code of Conduct</h2>
                            <p class="bylaws-text">
                                All players, managers, coaches, and spectators will abide by the Fairfield County Player&apos;s Code of Conduct. It is the team manager&apos;s responsibility to make sure all players on their team are aware of and abide by the code of conduct.
                            </p>
                        </section>

                        <section class="bylaws-card" id="officials">
                            <h2 class="bylaws-section-title">IV. Officials</h2>
                            <ol class="bylaws-list" type="A">
                                <li>Officials assigned to games have complete charge of the gymnasium and games. They have the authority to banish players, managers, or spectators from the game, the player bench, and the gymnasium for misconduct, delay of game, or for the good of the game. Officials include the two referees, the timer, the scorer, and their assistants.</li>
                                <li>An official&apos;s decision is final except in cases of misinterpretation of the rules.</li>
                                <li>Officials will submit a report to the League Supervisor within 24 hours after any game in which a protest is filed or when it becomes necessary to banish players from a game. Any player who continues to direct remarks toward officials or opposing players after being banished from a game will be suspended from further league play. This includes players who abuse game or league officials after a game is completed.</li>
                                <li>The League Supervisor and Directors make all decisions on protests, and their decisions are final.</li>
                            </ol>
                        </section>

                        <section class="bylaws-card" id="registration">
                            <h2 class="bylaws-section-title">V. Registration</h2>
                            <div class="bylaws-stack">
                                <p class="bylaws-text">
                                    Registration will run during the offseason calendar year through June 30th. Please see team registration and fees for registration purposes.
                                </p>
                                <p class="bylaws-text">
                                    Individual players can register for a team up to three weeks prior to the season start, with July 13th being the cutoff date.
                                </p>
                            </div>
                        </section>

                        <section class="bylaws-card" id="schedule">
                            <h2 class="bylaws-section-title">VI. Schedule</h2>
                            <ol class="bylaws-list" type="A">
                                <li>Games will be played on Wednesdays between 6:00 p.m. and 8:00 p.m., beginning August 5th, as scheduled by the Fairfield County Adult Basketball League Operations Coordinator.</li>
                                <li>Game times will depend upon the number of teams in the league. All games will be played at the Lancaster Parks and Recreation Community Building (Old General Sherman Gymnasium) and will be posted on the season schedule before the league starts.</li>
                            </ol>
                        </section>

                        <section class="bylaws-card" id="refunds">
                            <h2 class="bylaws-section-title">VII. Refund Policy</h2>
                            <ol class="bylaws-list" type="A">
                                <li>Refunds will only be granted to teams or individuals up to 14 days prior to Game 1 and are subject to Fairfield County Adult Basketball League approval.</li>
                                <li>No refunds will be granted for no-shows.</li>
                            </ol>
                        </section>

                        <section class="bylaws-card" id="rosters">
                            <h2 class="bylaws-section-title">VIII. Rosters and Players</h2>
                            <ol class="bylaws-list" type="A">
                                <li>All players must be 16 years of age or older and signed up on the official team roster, which the team manager may pick up from the League Supervisor or from the scorekeeper at their game.</li>
                                <li>Teams using unregistered or ineligible players will forfeit the game in which those players took part to the opposing team. Responsibility for enforcing this rule lies with the official scorer for each game. The scorer will check rosters before each game. Any team entering an ineligible player name in the scorebook will forfeit that game. A practice game may then be played. The opposing team manager or any official may request a check of a player&apos;s identity.</li>
                                <li>If a player&apos;s identity is in question, the player will be required to submit identification to the scorer. If the player is unable to prove their identity, they will not be allowed to play in the game. Any player unable to identify themselves prior to the game will be required to submit identification to the League Supervisor on the day following the game and present valid ID. Failure to do so will result in the forfeiture of the previous day&apos;s game.</li>
                                <li>Each team may carry a maximum of eight players on its roster at any one time. After the first game, no new players may be added.</li>
                                <li>The FCABL Board has final authority in determining player and team eligibility.</li>
                                <li>Players who are on current high school, junior college, college, or semi-pro rosters are not eligible to participate in the Fairfield County Adult Basketball League.</li>
                                <li>
                                    Division and age ranges work as follows:
                                    <ul class="bylaws-sublist">
                                        <li>Recreational men&apos;s and women&apos;s divisions are intended for players who are out to have a good time playing basketball.</li>
                                        <li>18-35 years of age</li>
                                        <li>36+ years of age (if there are not enough 36+ teams, those teams will remain in the 18-35 division)</li>
                                    </ul>
                                </li>
                                <li>Team managers must be elected by their team roster, and the team manager name must be submitted to Fairfield County Adult Basketball League no later than one week prior to Game 1. No changes may be made to the team manager position unless necessary and approved by Fairfield County Adult Basketball League.</li>
                                <li>Team managers are responsible for substitutions, game rosters, timeouts, and coordinating league information for their team. Team managers must provide a working cell phone number to the FCABL Board of Directors before Game 1 so the board can communicate with the team manager by text or phone.</li>
                                <li>All individuals who join without a team will be placed on an appropriate team to fill a roster spot.</li>
                            </ol>
                        </section>

                        <section class="bylaws-card" id="uniforms">
                            <h2 class="bylaws-section-title">IX. Uniforms</h2>
                            <ol class="bylaws-list" type="A">
                                <li>All teams must wear shirts or jerseys of the same color with an identifying number on the back.</li>
                                <li>All players are required to wear gym shoes and appropriate basketball attire.</li>
                                <li>Each team must provide its own practice balls and towels. The league will provide the game ball. Locker rooms may be used, but only team players, referees, and board members may enter. No family members of players are permitted in the locker rooms. Locker rooms must be inspected before leaving to make sure they are appropriately cleaned. No food or drinks other than water may be brought into the gym or locker rooms. Locker room violations will result in game forfeiture and/or suspension from the league. Fairfield County Adult Basketball League is responsible for the locker rooms during your time there, so please clean up after yourself. Feel free to use the lockers during your games.</li>
                            </ol>
                        </section>

                        <section class="bylaws-card" id="length">
                            <h2 class="bylaws-section-title">X. Length of Games</h2>
                            <ol class="bylaws-list" type="A">
                                <li>
                                    Games are twenty-minute halves with a continuous clock. Except for the last two minutes of the second half, every whistle will stop the clock. Two 30-second timeouts and three full 1-minute timeouts will be granted to both teams, with no more than two timeouts used in one half. Games will follow this format:
                                    <ul class="bylaws-sublist">
                                        <li>5-minute warmup period</li>
                                        <li>Start game with jump ball</li>
                                        <li>20-minute continuous first half</li>
                                        <li>5-minute halftime</li>
                                        <li>20-minute continuous second half</li>
                                        <li>Last two minutes of the second half are stop time</li>
                                    </ul>
                                </li>
                                <li>Games ending in a tie will be decided by a 2-minute overtime. If still tied, the game moves to sudden death. A jump ball will be performed, and the first team to score will be declared the winner.</li>
                                <li>If any team is down by 20 points or more, the clock is continuous while that team is down 20+.</li>
                                <li>All games will start according to the official schedule. If a team cannot field a team when scheduled and needs to forfeit, it should contact the Fairfield County Adult Basketball League Supervisor at 740-856-0020.</li>
                                <li>The Fairfield County Adult Basketball League reserves the right to reschedule any games. The Board of Directors will contact teams if any games need to be rescheduled.</li>
                            </ol>
                        </section>

                        <section class="bylaws-card" id="forfeits">
                            <h2 class="bylaws-section-title">XI. Forfeited Games</h2>
                            <ol class="bylaws-list" type="A">
                                <li>Teams have a 5-minute grace period after their scheduled game time before a forfeit is called.</li>
                                <li>Teams may play with a minimum of four players but must finish with at least three players. If a player fouls out and the team drops to three players, play continues. If a second player fouls out and the team drops below three players, the game is forfeited.</li>
                                <li>Teams may elect to substitute a player from another team, and that player may only be used once per season for that team. Teams may fill their roster to match the number of players on the opposing team. For example, if a team shows up with four players and the other team has seven, the team with four may use three players from different teams to fill the missing spots. Individual players may only substitute for a team twice per season, so if a player has already subbed for Team X once during the season, they may not sub for Team X again. All substitutions must be made clear to the official scorer before the game and to a member of the Board of Directors. Teams found violating the substitution rule can and will be suspended from the league.</li>
                                <li>Teams forfeiting two successive games shall be dropped from the league. League entry fees will not be refunded.</li>
                            </ol>
                        </section>

                        <section class="bylaws-card" id="league-rules">
                            <h2 class="bylaws-section-title">XIII. League Specific Rules</h2>
                            <ol class="bylaws-list" type="A">
                                <li>A team must finish the game with at least three players.</li>
                                <li>A 5-foul rule will be in effect in the Fairfield County Adult Basketball League.</li>
                                <li>The following acts constitute a foul when committed against a ball handler or dribbler: placing two hands on the player excessively (pushing or shoving), placing an extended arm bar on the player, placing and keeping a hand on the player (holding), or contacting the player more than once with the same hand or alternating hands excessively (shoving).</li>
                                <li>An intentional foul includes excessive contact with an opponent while the ball is live or until an airborne shooter returns to the floor. Defenders must leave a clear space for the shooter to land.</li>
                                <li>Each team is allowed two 30-second timeouts and three full 1-minute timeouts. Unused timeouts may be carried into overtime periods.</li>
                                <li>Common fouls will be shot on a normal basis according to NCAA Rule 8.</li>
                                <li>Any team enters the team foul bonus after committing more than five fouls in a half. Each foul after five will constitute a one-and-one situation.</li>
                                <li>All technical fouls during the game result in two free throws for the other team per foul plus loss of possession. Any unsportsmanlike technical foul also requires the player to sit out the remainder of that half.</li>
                                <li>Dunking is permitted; however, hanging on the rim is not. This is considered a technical foul and is treated like all other technical fouls.</li>
                                <li>Inter-league substitution is allowed to fill a team to the opposing team&apos;s number of players. For example, if a team has seven players and the other team has five, the short-handed team may substitute two players to make seven. If a team has fewer than five players, it may use enough league players to field a five-person roster. No team is allowed to substitute the same league player more than twice in a season. If a team needs to continue substituting, it must use a new player after a player has already subbed once for that team.</li>
                            </ol>
                        </section>

                        <section class="bylaws-card" id="technical">
                            <h2 class="bylaws-section-title">XIV. Technical Foul Summary</h2>
                            <ol class="bylaws-list" type="A">
                                <li>One technical foul by one player in a game: the player sits out the rest of the half. Two points and the ball are awarded to the opposing team.</li>
                                <li>One technical foul categorized as flagrant: the player will be ejected and suspended from league play for the following game. The player will be placed on probation for the remainder of the season.</li>
                                <li>Two technical fouls by one player in a game: the player will be ejected from the game and site and suspended from league play for the following game. If conduct warrants, the player may be suspended permanently. The manager will also be ejected. Two points and the ball are awarded to the opposing team.</li>
                                <li>Two technical fouls by one player in a season: the player will be suspended for one league game and placed on probation.</li>
                                <li>Three technical fouls by one team in a game: the game will be forfeited and the team will be dropped from the league.</li>
                                <li>Four technical fouls by one player during a season: the player will be suspended from participating in Fairfield County Adult Basketball League for a minimum period of one calendar year from the date of the violation.</li>
                                <li>Five technical fouls by one team during a season: the team will be suspended for its next scheduled league game.</li>
                                <li>Six technical fouls by one team during a season: the team will be suspended for the remainder of the season and cannot play in the following season.</li>
                            </ol>
                        </section>

                        <section class="bylaws-card" id="discipline">
                            <h2 class="bylaws-section-title">XV. Conduct and Disciplinary Actions</h2>
                            <div class="bylaws-stack">
                                <p class="bylaws-text">
                                    All participants, captains, officials, and spectators are expected to conduct themselves in a manner aligned with the goals and objectives of the Fairfield County Adult Basketball League. Any individual found to be in violation of any rule or regulation shall be sanctioned according to the penalties and sanctions below.
                                </p>
                                <p class="bylaws-text">
                                    In addition to the rules explained in the penalties and sanctions, any participant, coach, or spectator ejected by an official is automatically suspended for the remainder of that day&apos;s games and the following game, in addition to ejection from the facility.
                                </p>
                                <p class="bylaws-text">
                                    All penalties and sanctions levied by an official or Fairfield County Adult Basketball League are determined on a case-by-case basis and are final. No protests will be permitted regarding penalties and sanctions.
                                </p>
                            </div>

                            <div class="bylaws-table-wrap" style="margin-top: 1rem;">
                                <table class="bylaws-table">
                                    <thead>
                                        <tr>
                                            <th>Infraction</th>
                                            <th>Directed Towards</th>
                                            <th>Penalty / Sanction(s)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <For each={sanctions}>
                                            {(row) => (
                                                <tr>
                                                    <td>{row.infraction}</td>
                                                    <td>{row.directedTowards}</td>
                                                    <td>{row.penalty}</td>
                                                </tr>
                                            )}
                                        </For>
                                    </tbody>
                                </table>
                            </div>

                            <div class="bylaws-stack" style="margin-top: 1rem;">
                                <p class="bylaws-text">
                                    No intoxicating beverages will be permitted at the Old General Sherman grounds before, during, or after a game. Any player seen drinking or suspected of being intoxicated directly before or during a game will be ejected. If the problem reoccurs, the player and/or team may be expelled from the league for a minimum of one year.
                                </p>
                                <p class="bylaws-text">
                                    <strong>Ejections and Suspensions.</strong> When a player is suspended or ejected from a league game, that person is not permitted to be in the playing area (gymnasium) for the duration of the suspension or ejection. If that player does not vacate the premises in a timely manner or attempts to reenter the playing area, officials or staff may award the opposing team a win by forfeit. Any team player or manager ejected from a game will not be allowed to participate in the next league game. A player ejected more than two times in a season, or multiple times over several seasons, will be terminated from the league entirely. There will be no refund to any player who has been suspended or dismissed from the league.
                                </p>
                                <p class="bylaws-text">
                                    <strong>Role of the Official in Regard to Conduct.</strong> Any matter not covered by the Fairfield County Adult Basketball League shall be left to game officials and league staff. Any game will be stopped if the referee and/or league staff deems the game out of control or the team captain ineffective in controlling their team. Referee decisions are final.
                                </p>
                                <p class="bylaws-text">
                                    The referee shall forfeit the game if a team refuses to play after being instructed to do so by an official. The referee may also forfeit a game if any player, team member, bench personnel, or coach fails to comply with any technical foul, penalty, or repeatedly commits technical-foul infractions or other acts that make a travesty of the game. If the team to which the game is forfeited is ahead, the score at the time of forfeiture shall stand. If that team is not ahead, the score shall be recorded as 15-0 in its favor.
                                </p>
                            </div>
                        </section>

                        <section class="bylaws-card" id="tournament">
                            <h2 class="bylaws-section-title">XVI. Tournament</h2>
                            <div class="bylaws-stack">
                                <p class="bylaws-text">
                                    A single-elimination tournament will be played at the end of the season. Tournament games will be played under the same rules as regular league play, with the exception of additional overtime periods if necessary.
                                </p>
                                <div>
                                    <p class="bylaws-text">Seeding for tournament play will be determined by:</p>
                                    <ol class="bylaws-list">
                                        <li>Division record</li>
                                        <li>Head-to-head record</li>
                                        <li>Point differential (within division)</li>
                                        <li>Coin toss</li>
                                    </ol>
                                </div>
                                <p class="bylaws-text">
                                    Tournament games shall be held during the weekday as scheduled by the Fairfield County Adult Basketball League.
                                </p>
                            </div>
                        </section>

                        <section class="bylaws-card" id="eligibility">
                            <h2 class="bylaws-section-title">XVII. Tournament Eligibility and Forfeits</h2>
                            <div class="bylaws-stack">
                                <p class="bylaws-text">
                                    Any player listed on the roster must play in at least three games to be eligible for the playoffs and championship game. It is the responsibility of the captain to ensure that any player in attendance for a game is recorded on the game scoresheet as present.
                                </p>
                                <p class="bylaws-text">
                                    If a player is present for a game and the game is subsequently canceled due to a forfeit, that player still receives credit for attending the game and may count that game toward the required three games for tournament play.
                                </p>
                            </div>
                        </section>

                        <section class="bylaws-card" id="awards">
                            <h2 class="bylaws-section-title">XVIII. Awards and Prizes</h2>
                            <p class="bylaws-text">
                                The league will provide championship prizes to the first-place and second-place winners. Prizes will be determined by the league.
                            </p>
                        </section>

                        <section class="bylaws-card" id="staff">
                            <h2 class="bylaws-section-title">XIX. Officials and Staff</h2>
                            <p class="bylaws-text">
                                All officials, supervisors, and scorekeepers will be assigned by the Fairfield County Adult Basketball League. All game officials are responsible for rules enforcement on the court during games. Fairfield County Adult Basketball League staff are responsible for overseeing all activity within the facility.
                            </p>
                        </section>

                        <section class="bylaws-card" id="other">
                            <h2 class="bylaws-section-title">XX. Other Concerns</h2>
                            <div class="bylaws-stack">
                                <p class="bylaws-text">
                                    <strong>Insurance.</strong> Fairfield County Adult Basketball League is not responsible for and does not provide insurance to any teams or individuals in the league.
                                </p>
                                <p class="bylaws-text">
                                    <strong>Cancellation Announcements.</strong> Cancellation announcements will be made through the league Facebook page. Inclement weather or other unforeseen circumstances may require games to be canceled. When possible, a decision will be made by 1:00 p.m. on the day of the scheduled game. A good-faith effort will be made to notify captains of a cancellation. Team managers are also responsible for checking the league Facebook group and TeamReach for cancellation information.
                                </p>
                            </div>
                        </section>

                        <A href="/" class="back-link">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M19 12H5M11 18l-6-6 6-6" />
                            </svg>
                            Back to home
                        </A>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default Bylaws;
