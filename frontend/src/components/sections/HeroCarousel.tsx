import { For, createEffect, createSignal, onCleanup, onMount } from 'solid-js';
import highlight1 from '../../../assets/1_highlight2025.jpg';
import highlight2 from '../../../assets/2_highlight2025.jpg';
import highlight3 from '../../../assets/3_highlight2025.jpg';
import highlight4 from '../../../assets/4_highlight2025.jpg';
import highlight5 from '../../../assets/5_highlight2025.jpg';
import highlight6 from '../../../assets/6_highlight2025.jpg';
import highlight7 from '../../../assets/7_highlight2025.jpg';

interface CarouselImage {
    id: number;
    alt: string;
    src: string;
}

const images: CarouselImage[] = [
    { id: 1, src: highlight1, alt: 'Game action from the 2025 season' },
    { id: 2, src: highlight2, alt: 'Championship celebration' },
    { id: 3, src: highlight3, alt: 'Team huddle before tip-off' },
    { id: 4, src: highlight4, alt: 'Playoff moment' },
    { id: 5, src: highlight5, alt: 'Community basketball event' },
    { id: 6, src: highlight6, alt: 'Season highlight' },
    { id: 7, src: highlight7, alt: 'Players on the court' },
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

    createEffect(() => {
        if (paused() || reduceMotion()) return;
        const timer = window.setInterval(
            () => setActive((current) => (current + 1) % images.length),
            5000,
        );
        onCleanup(() => window.clearInterval(timer));
    });

    return (
        <div
            class="hero-carousel"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocusIn={() => setPaused(true)}
            onFocusOut={() => setPaused(false)}
        >
            <For each={images}>
                {(image, index) => (
                    <img
                        class={`hero-carousel-img${index() === active() ? ' is-active' : ''}`}
                        src={image.src}
                        alt={image.alt}
                        loading={index() === 0 ? 'eager' : 'lazy'}
                        aria-hidden={index() !== active()}
                    />
                )}
            </For>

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
