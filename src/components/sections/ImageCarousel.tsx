import { createSignal, onMount, onCleanup, For } from 'solid-js';

export interface CarouselImage {
    id: number;
    alt: string;
}

const carouselImages: CarouselImage[] = [
    { id: 1, alt: 'Game action from 2025 season' },
    { id: 2, alt: 'Championship celebration' },
    { id: 3, alt: 'Team huddle before tip-off' },
    { id: 4, alt: 'Exciting playoff moment' },
    { id: 5, alt: 'Community basketball event' },
];

export default function ImageCarousel() {
    const [currentIndex, setCurrentIndex] = createSignal(0);
    let intervalId: number;

    const nextSlide = () => {
        setCurrentIndex((prev) => (prev + 1) % carouselImages.length);
    };

    const prevSlide = () => {
        setCurrentIndex((prev) => (prev - 1 + carouselImages.length) % carouselImages.length);
    };

    const goToSlide = (index: number) => {
        setCurrentIndex(index);
    };

    onMount(() => {
        intervalId = window.setInterval(nextSlide, 5000);
    });

    onCleanup(() => {
        clearInterval(intervalId);
    });

    return (
        <section
            style="border-bottom: 1px solid rgba(255,255,255,0.05);"
            class="py-16 px-4"
        >
            <div class="max-w-4xl mx-auto">
                <h2
                    style="font-family: 'Barlow Condensed', sans-serif; font-size: 2rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #ffffff;"
                    class="text-center mb-2"
                >
                    Last Season Highlights
                </h2>
                <div
                    style="width: 2rem; height: 2px; background: linear-gradient(90deg, #d4b93f, #b4992f); margin: 0 auto 2rem; border-radius: 2px;"
                />

                <div class="relative">
                    {/* Carousel Container */}
                    <div
                        style="border-radius: 12px; overflow: hidden; border: 1px solid rgba(255,255,255,0.08);"
                    >
                        <div
                            class="flex transition-transform duration-500 ease-in-out"
                            style={{ transform: `translateX(-${currentIndex() * 100}%)` }}
                        >
                            <For each={carouselImages}>
                                {(image) => (
                                    <div class="w-full flex-shrink-0">
                                        <div
                                            style="aspect-ratio: 16/9; background: rgba(255,255,255,0.04); display: flex; flex-direction: column; align-items: center; justify-content: center;"
                                        >
                                            <svg
                                                style="width: 4rem; height: 4rem; color: rgba(212,185,63,0.3); margin-bottom: 0.75rem;"
                                                fill="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" />
                                                <circle cx="12" cy="12" r="3" />
                                                <path d="M7 12c0-1.1.45-2.1 1.17-2.83L7 8a5.96 5.96 0 000 8l1.17-1.17A3.95 3.95 0 017 12zm10 0c0 1.1-.45 2.1-1.17 2.83L17 16a5.96 5.96 0 000-8l-1.17 1.17c.72.73 1.17 1.73 1.17 2.83z" />
                                            </svg>
                                            <span style="color: rgba(255,255,255,0.3); font-size: 0.9rem; font-weight: 500;">
                                                {image.alt}
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </For>
                        </div>
                    </div>

                    {/* Navigation Arrows */}
                    <button
                        onClick={prevSlide}
                        style="position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.12); backdrop-filter: blur(8px); border-radius: 50%; padding: 0.5rem; color: #d4b93f; transition: all 0.2s ease;"
                        aria-label="Previous slide"
                        onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(212,185,63,0.15)')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
                    >
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>

                    <button
                        onClick={nextSlide}
                        style="position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%); background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.12); backdrop-filter: blur(8px); border-radius: 50%; padding: 0.5rem; color: #d4b93f; transition: all 0.2s ease;"
                        aria-label="Next slide"
                        onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(212,185,63,0.15)')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
                    >
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
                        </svg>
                    </button>
                </div>

                {/* Dots Indicator */}
                <div class="flex justify-center gap-2 mt-4">
                    <For each={carouselImages}>
                        {(_, index) => (
                            <button
                                onClick={() => goToSlide(index())}
                                style={currentIndex() === index()
                                    ? 'width: 1.5rem; height: 0.5rem; border-radius: 4px; background: #d4b93f; transition: all 0.3s ease;'
                                    : 'width: 0.5rem; height: 0.5rem; border-radius: 50%; background: rgba(255,255,255,0.2); transition: all 0.3s ease;'}
                                aria-label={`Go to slide ${index() + 1}`}
                                onMouseEnter={(e) => { if (currentIndex() !== index()) e.currentTarget.style.background = 'rgba(255,255,255,0.4)'; }}
                                onMouseLeave={(e) => { if (currentIndex() !== index()) e.currentTarget.style.background = 'rgba(255,255,255,0.2)'; }}
                            />
                        )}
                    </For>
                </div>
            </div>
        </section>
    );
}
