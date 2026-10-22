import { Component, Show, createSignal, onMount } from 'solid-js';
import type { Game } from '../../types';
import { fetchGameById } from '@/api/games';
import { formatGameTime, getWinner } from '../../utils/schedule';
import { IconTrophy } from '../../icons';
import GameStats from './GameStats';
import Modal from '@/components/ui/Modal';

interface GameStatsModalProps {
    game: Game;
    onClose: () => void;
}

/**
 * Modal that lazily loads and displays the player stats for a single game.
 * The stats fetch happens on mount (i.e. when the modal is opened), not with
 * the game list. Renders the same GameStats tables used elsewhere.
 */
const GameStatsModal: Component<GameStatsModalProps> = (props) => {
    const [statsGame, setStatsGame] = createSignal<Game | null>(null);
    const [loading, setLoading] = createSignal(true);
    const [failed, setFailed] = createSignal(false);

    const isCompleted = () => props.game.status === 'completed';
    const winner = () => getWinner(props.game);
    const homeTeamName = () =>
        props.game.homeTeamName ?? `Team ${props.game.homeTeamId}`;
    const awayTeamName = () =>
        props.game.awayTeamName ?? `Team ${props.game.awayTeamId}`;

    onMount(async () => {
        if (!isCompleted()) {
            setLoading(false);
            return;
        }
        try {
            setStatsGame(await fetchGameById(props.game.id));
        } catch {
            setFailed(true);
        } finally {
            setLoading(false);
        }
    });

    const gameDate = () =>
        new Date(props.game.gameTime).toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
        });

    return (
        <Modal isOpen={true} onClose={props.onClose} title="Game details" size="lg">
            <div class="gsm-head">
                <div>
                    <div class="gsm-meta">
                        {gameDate()} · {formatGameTime(props.game.gameTime)}
                        <Show when={props.game.isPlayoff}>
                            <span class="chip chip-accent" style="margin-left: 8px; min-height: 22px; padding: 2px 7px; font-size: 10px;">
                                <IconTrophy />
                                Playoff
                            </span>
                        </Show>
                    </div>
                    <div class="gsm-matchup">
                        <span class={winner() === 'home' ? 'gsm-team-winner' : undefined}>
                            {homeTeamName()}
                        </span>
                        <Show when={isCompleted()}>
                            <span class="gsm-score">{props.game.homeScore} – {props.game.awayScore}</span>
                        </Show>
                        <Show when={!isCompleted()}>
                            <span class="gsm-vs">vs</span>
                        </Show>
                        <span class={winner() === 'away' ? 'gsm-team-winner' : undefined}>
                            {awayTeamName()}
                        </span>
                    </div>
                </div>
            </div>

            <Show
                when={!loading()}
                fallback={
                    <div class="gsm-loading">
                        <div class="gsm-spinner" />
                        Loading stats…
                    </div>
                }
            >
                <Show
                    when={!failed()}
                    fallback={
                        <p class="alert alert-error" style="font-size: 13px;">
                            We couldn't load stats for this game. Please try again later.
                        </p>
                    }
                >
                    <Show
                        when={isCompleted()}
                        fallback={
                            <div class="card-flat" style="padding: 20px; text-align: center;">
                                <p class="muted" style="margin: 0; font-size: 13.5px; line-height: 1.6;">
                                    This game hasn't been played yet. Player stats will be available after the final score is entered.
                                </p>
                            </div>
                        }
                    >
                        <GameStats
                            homeStats={statsGame()?.homeStats ?? []}
                            awayStats={statsGame()?.awayStats ?? []}
                            homeTeamName={homeTeamName()}
                            awayTeamName={awayTeamName()}
                        />
                    </Show>
                </Show>
            </Show>

            <style>{`
                .gsm-head {
                    padding-bottom: 16px;
                    margin-bottom: 16px;
                    border-bottom: 1px solid var(--line);
                }

                .gsm-meta {
                    display: flex;
                    align-items: center;
                    font-size: 12px;
                    color: var(--ink-3);
                    font-variant-numeric: tabular-nums;
                }

                .gsm-matchup {
                    display: flex;
                    flex-direction: column;
                    gap: 2px;
                    margin-top: 6px;
                    font-family: 'Inter Tight', sans-serif;
                    font-size: 20px;
                    font-weight: 600;
                    letter-spacing: -0.02em;
                    color: var(--ink);
                }

                @media (min-width: 640px) {
                    .gsm-matchup {
                        flex-direction: row;
                        align-items: center;
                        gap: 10px;
                        font-size: 22px;
                    }
                }

                .gsm-team-winner { color: var(--success); }

                .gsm-score {
                    color: var(--brand);
                    font-variant-numeric: tabular-nums;
                    white-space: nowrap;
                }

                .gsm-vs {
                    color: var(--ink-4);
                    font-size: 14px;
                    font-weight: 500;
                }

                .gsm-loading {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 12px;
                    padding: 40px 0;
                    color: var(--ink-3);
                    font-size: 13px;
                }

                .gsm-spinner {
                    width: 24px;
                    height: 24px;
                    border: 2.5px solid var(--line);
                    border-top-color: var(--brand);
                    border-radius: 50%;
                    animation: gsmSpin 0.8s linear infinite;
                }

                @keyframes gsmSpin { to { transform: rotate(360deg); } }
            `}</style>
        </Modal>
    );
};

export default GameStatsModal;
