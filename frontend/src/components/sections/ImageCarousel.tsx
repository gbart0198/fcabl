import { For } from 'solid-js';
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

const carouselImages: CarouselImage[] = [
    { id: 1, src: highlight1, alt: 'Game action from the 2025 season' },
    { id: 2, src: highlight2, alt: 'Championship celebration' },
    { id: 3, src: highlight3, alt: 'Team huddle before tip-off' },
    { id: 4, src: highlight4, alt: 'Playoff moment' },
    { id: 5, src: highlight5, alt: 'Community basketball event' },
    { id: 6, src: highlight6, alt: 'Season highlight' },
    { id: 7, src: highlight7, alt: 'Players on the court' },
];

export default function ImageCarousel() {
    let track: HTMLDivElement | undefined;

    const scroll = (direction: 1 | -1) => {
        if (!track) return;
        track.scrollBy({ left: direction * Math.min(track.clientWidth * 0.8, 640), behavior: 'smooth' });
    };

    return (
        <section class="gallery-section">
            <div class="app-container">
                <div class="gallery-head">
                    <div>
                        <div class="eyebrow">From the court</div>
                        <h2 class="display-md" style="margin: 8px 0 0;">Last season, in frames.</h2>
                    </div>
                    <div class="gallery-arrows">
                        <button type="button" class="icon-btn gallery-arrow" onClick={() => scroll(-1)} aria-label="Previous photos">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M15 18l-6-6 6-6" />
                            </svg>
                        </button>
                        <button type="button" class="icon-btn gallery-arrow" onClick={() => scroll(1)} aria-label="Next photos">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M9 18l6-6-6-6" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>

            <div class="gallery-track no-scrollbar" ref={track}>
                <For each={carouselImages}>
                    {(image, index) => (
                        <figure class={`gallery-item${index() === 0 ? ' gallery-item-first' : ''}`}>
                            <img src={image.src} alt={image.alt} loading="lazy" />
                            <figcaption>{image.alt}</figcaption>
                        </figure>
                    )}
                </For>
            </div>

            <style>{`
                .gallery-section {
                    padding: 40px 0;
                    background: var(--surface);
                    border-block: 1px solid var(--line);
                }

                @media (min-width: 768px) {
                    .gallery-section { padding: 64px 0; }
                }

                .gallery-head {
                    display: flex;
                    align-items: flex-end;
                    justify-content: space-between;
                    gap: 16px;
                    margin-bottom: 20px;
                }

                .gallery-arrows {
                    display: none;
                    gap: 6px;
                }

                @media (min-width: 768px) {
                    .gallery-arrows { display: flex; }
                }

                .gallery-arrow {
                    border: 1px solid var(--line);
                    background: var(--surface);
                    width: 38px;
                    height: 38px;
                }

                .gallery-arrow svg { width: 18px; height: 18px; }

                .gallery-track {
                    display: flex;
                    gap: 12px;
                    overflow-x: auto;
                    scroll-snap-type: x mandatory;
                    scroll-padding-inline: 20px;
                    padding-inline: 20px;
                    -webkit-overflow-scrolling: touch;
                }

                @media (min-width: 768px) {
                    .gallery-track {
                        padding-inline: max(32px, calc((100vw - 1120px) / 2 + 32px));
                        gap: 16px;
                    }
                }

                .gallery-item {
                    position: relative;
                    flex: 0 0 78%;
                    max-width: 420px;
                    margin: 0;
                    scroll-snap-align: start;
                    border-radius: 14px;
                    overflow: hidden;
                    border: 1px solid var(--line);
                    background: var(--surface-2);
                    aspect-ratio: 4 / 3;
                }

                @media (min-width: 640px) {
                    .gallery-item { flex-basis: 46%; }
                }

                @media (min-width: 1024px) {
                    .gallery-item { flex-basis: 31%; }
                }

                .gallery-item img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    display: block;
                }

                .gallery-item figcaption {
                    position: absolute;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    padding: 28px 12px 10px;
                    background: linear-gradient(transparent, rgba(11, 18, 32, 0.78));
                    color: rgba(255, 255, 255, 0.9);
                    font-size: 11px;
                    font-weight: 500;
                    opacity: 0;
                    transition: opacity 150ms ease;
                }

                .gallery-item:hover figcaption,
                .gallery-item:focus-within figcaption {
                    opacity: 1;
                }

                @media (hover: none) {
                    .gallery-item figcaption { display: none; }
                }
            `}</style>
        </section>
    );
}
