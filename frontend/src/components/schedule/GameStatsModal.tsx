import { Component, Show, createSignal, onMount } from 'solid-js';
import type { Game } from '../../types';
import { fetchGameById } from '@/api/games';
import { formatGameTime } from '../../utils/schedule';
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
    const homeTeamName = () =>
        props.game.homeTeamName ?? `Team ${props.game.homeTeamId}`;
    const awayTeamName = () =>
        props.game.awayTeamName ?? `Team ${props.game.awayTeamId}`;

    onMount(async () => {
        if (!isCompleted()) {
            // Nothing to fetch for a game that hasn't been played yet.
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
        <Modal
            isOpen={true}
            onClose={props.onClose}
            title={`${homeTeamName()} vs ${awayTeamName()}`}
        >
            <div
                style="display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding-bottom: 0.85rem; margin-bottom: 1rem; border-bottom: 1px solid rgba(255,255,255,0.08);"
            >
                <div style="display: flex; align-items: center; gap: 0.5rem; min-width: 0;">
                    <Show when={props.game.isPlayoff}>
                        <span
                            title="Playoff game"
                            style="display: inline-flex; align-items: center; gap: 0.25rem; font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; padding: 0.15rem 0.55rem; border-radius: 20px; background: rgba(212,185,63,0.15); border: 1px solid rgba(212,185,63,0.35); color: #d4b93f; white-space: nowrap;"
                        >
                            <IconTrophy />
                            Playoff
                        </span>
                    </Show>
                    <span
                        style="font-size: 0.78rem; color: rgba(255,255,255,0.45); letter-spacing: 0.04em; white-space: nowrap;"
                    >
                        {gameDate()} &middot; {formatGameTime(props.game.gameTime)}
                    </span>
                </div>
                <Show when={isCompleted()}>
                    <span
                        style="font-family: 'Barlow Condensed', sans-serif; font-size: 1.5rem; font-weight: 700; color: #ffffff; font-variant-numeric: tabular-nums; white-space: nowrap;"
                    >
                        {props.game.homeScore}&nbsp;&ndash;&nbsp;{props.game.awayScore}
                    </span>
                </Show>
            </div>

            <Show
                when={!loading()}
                fallback={
                    <div
                        style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.75rem; padding: 2.5rem 0; color: rgba(255,255,255,0.5); font-size: 0.85rem;"
                    >
                        <div class="gsm-spinner" />
                        Loading stats...
                    </div>
                }
            >
                <Show
                    when={!failed()}
                    fallback={
                        <p
                            style="font-size: 0.82rem; color: rgba(252,165,165,0.8); text-align: center; padding: 1rem 0;"
                        >
                            Failed to load stats for this game. Please try again later.
                        </p>
                    }
                >
                    <Show
                        when={isCompleted()}
                        fallback={
                            <p
                                style="font-size: 0.82rem; color: rgba(255,255,255,0.4); text-align: center; padding: 1.5rem 0;"
                            >
                                This game hasn't been played yet &mdash; stats will be
                                available after the game.
                            </p>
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
                .gsm-spinner {
                    width: 24px;
                    height: 24px;
                    border: 2px solid rgba(212,185,63,0.2);
                    border-top-color: #d4b93f;
                    border-radius: 50%;
                    animation: gsmSpin 0.8s linear infinite;
                }
                @keyframes gsmSpin { to { transform: rotate(360deg); } }
            `}</style>
        </Modal>
    );
};

export default GameStatsModal;
