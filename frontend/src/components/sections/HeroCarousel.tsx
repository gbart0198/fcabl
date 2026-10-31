import { For, createEffect, createSignal, onCleanup, onMount } from 'solid-js';
import champs from '../../../assets/champs.jpg';
import photo2 from '../../../assets/IMG_1227.jpg';
import photo3 from '../../../assets/IMG_20261023_131311.jpg';
import photo4 from '../../../assets/IMG_20261023_131322.jpg';
import photo5 from '../../../assets/IMG_20261023_131328.jpg';
import photo6 from '../../../assets/IMG_20261028_222708.jpg';
import photo7 from '../../../assets/IMG_20261028_222714.jpg';
import photo8 from '../../../assets/IMG_20261028_222808.jpg';

interface CarouselImage {
    id: number;
    alt: string;
    src: string;
}

const images: CarouselImage[] = [
    { id: 1, src: champs, alt: 'League champions' },
    { id: 2, src: photo2, alt: 'Team posing with medals after a win' },
    { id: 3, src: photo3, alt: 'Game action from the season' },
    { id: 4, src: photo4, alt: 'Players on the court' },
    { id: 5, src: photo5, alt: 'Team photo after the game' },
    { id: 6, src: photo6, alt: 'Season highlight' },
    { id: 7, src: photo7, alt: 'Playoff moment' },
    { id: 8, src: photo8, alt: 'Playoff moment' },
];

export default function HeroCarousel() {
    const [active, setActive] = createSignal(0);
    const [paused, setPaused] = createSignal(false);
    const [reduceMotion, setReduceMotion] = createSignal(false);

    onMount(() => {
        const media = window.matchMedia('(prefers-reduced-motion: reduce)');
        setReduceMotion(media.matches);
        const handleChange = (event: MediaQueryListEvent) => setReduceMotion(event.matches);
        media.addEventListener('change', handleChange);
        onCleanup(() => media.removeEventListener('change', handleChange));
    });

    const next = () => setActive((current) => (current + 1) % images.length);
    const previous = () =>
        setActive((current) => (current - 1 + images.length) % images.length);

    let swipeStartX: number | null = null;
    let swipeStartY: number | null = null;

    const startSwipe = (event: PointerEvent) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        if ((event.target as HTMLElement).closest('button')) return;
        swipeStartX = event.clientX;
        swipeStartY = event.clientY;
    };

    const endSwipe = (event: PointerEvent) => {
        if (swipeStartX == null || swipeStartY == null) return;
        const deltaX = event.clientX - swipeStartX;
        const deltaY = event.clientY - swipeStartY;
        swipeStartX = null;
        swipeStartY = null;
        if (Math.abs(deltaX) < 40 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
        if (deltaX < 0) next();
        else previous();
    };

    const cancelSwipe = () => {
        swipeStartX = null;
        swipeStartY = null;
    };

    createEffect(() => {
        if (paused() || reduceMotion()) return;
        const timer = window.setInterval(next, 5000);
        onCleanup(() => window.clearInterval(timer));
    });

    return (
        <div
            class="hero-carousel"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocusIn={() => setPaused(true)}
            onFocusOut={() => setPaused(false)}
            onPointerDown={startSwipe}
            onPointerUp={endSwipe}
            onPointerCancel={cancelSwipe}
        >
            <For each={images}>
                {(image, index) => (
                    <img
                        class={`hero-carousel-img${index() === active() ? ' is-active' : ''}`}
                        src={image.src}
                        alt={image.alt}
                        loading={index() === 0 ? 'eager' : 'lazy'}
                        draggable={false}
                        aria-hidden={index() !== active()}
                    />
                )}
            </For>

            <button
                type="button"
                class="hero-carousel-arrow hero-carousel-arrow--prev"
                aria-label="Previous photo"
                onClick={previous}
            >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="m15 18-6-6 6-6" />
                </svg>
            </button>
            <button
                type="button"
                class="hero-carousel-arrow hero-carousel-arrow--next"
                aria-label="Next photo"
                onClick={next}
            >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="m9 18 6-6-6-6" />
                </svg>
            </button>

            <div class="hero-carousel-dots" role="group" aria-label="Season photos">
                <For each={images}>
                    {(image, index) => (
                        <button
                            type="button"
                            class="hero-carousel-dot"
                            aria-label={`Show ${image.alt}`}
                            aria-pressed={index() === active()}
                            onClick={() => setActive(index())}
                        />
                    )}
                </For>
            </div>

            <style>{`
                .hero-carousel {
                    position: absolute;
                    inset: 0;
                    touch-action: pan-y;
                    user-select: none;
                }

                .hero-carousel-img {
                    position: absolute;
                    inset: 0;
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    display: block;
                    opacity: 0;
                    transition: opacity 650ms ease;
                }

                .hero-carousel-img.is-active { opacity: 1; }

                .hero-carousel-arrow {
                    position: absolute;
                    top: 50%;
                    z-index: 2;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    width: 30px;
                    height: 30px;
                    padding: 0;
                    transform: translateY(-50%);
                    border: 1px solid rgba(255, 255, 255, 0.22);
                    border-radius: 999px;
                    background: rgba(11, 18, 32, 0.45);
                    color: #fff;
                    cursor: pointer;
                    backdrop-filter: blur(6px);
                    -webkit-backdrop-filter: blur(6px);
                    transition: background 150ms ease, border-color 150ms ease;
                }

                .hero-carousel-arrow:hover {
                    background: rgba(11, 18, 32, 0.72);
                    border-color: rgba(255, 255, 255, 0.42);
                }

                .hero-carousel-arrow svg {
                    width: 15px;
                    height: 15px;
                }

                .hero-carousel-arrow--prev { left: 10px; }
                .hero-carousel-arrow--next { right: 10px; }

                .hero-carousel-dots {
                    position: absolute;
                    left: 0;
                    right: 0;
                    bottom: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 6px;
                    z-index: 1;
                }

                .hero-carousel-dot {
                    width: 6px;
                    height: 6px;
                    padding: 0;
                    border: 0;
                    border-radius: 999px;
                    background: rgba(255, 255, 255, 0.45);
                    cursor: pointer;
                    transition: width 180ms ease, background 180ms ease;
                }

                .hero-carousel-dot:hover { background: rgba(255, 255, 255, 0.75); }

                .hero-carousel-dot[aria-pressed="true"] {
                    width: 20px;
                    background: #fff;
                }
            `}</style>
        </div>
    );
}
