import { createSignal, onMount, onCleanup, For } from "solid-js";
import { ChevronLeft, ChevronRight } from "@/icons";
import highlight1 from "/assets/1_highlight2025.jpg";
import highlight2 from "/assets/2_highlight2025.jpg";
import highlight3 from "/assets/3_highlight2025.jpg";
import highlight4 from "/assets/4_highlight2025.jpg";
import highlight5 from "/assets/5_highlight2025.jpg";
import highlight6 from "/assets/6_highlight2025.jpg";
import highlight7 from "/assets/7_highlight2025.jpg";

export interface CarouselImage {
    id: number;
    alt: string;
    src: string;
}

const carouselImages: CarouselImage[] = [
    { id: 1, src: highlight1, alt: "Game action from 2025 season" },
    { id: 2, src: highlight2, alt: "Championship celebration" },
    { id: 3, src: highlight3, alt: "Team huddle before tip-off" },
    { id: 4, src: highlight4, alt: "Exciting playoff moment" },
    { id: 5, src: highlight5, alt: "Community basketball event" },
    { id: 6, src: highlight6, alt: "Season highlight photo 6" },
    { id: 7, src: highlight7, alt: "Season highlight photo 7" },
];

export default function ImageCarousel() {
    const [currentIndex, setCurrentIndex] = createSignal(0);
    let intervalId: number;

    const nextSlide = () => {
        setCurrentIndex((prev) => (prev + 1) % carouselImages.length);
    };

    const prevSlide = () => {
        setCurrentIndex(
            (prev) => (prev - 1 + carouselImages.length) % carouselImages.length,
        );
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
                <div style="width: 2rem; height: 2px; background: linear-gradient(90deg, #d4b93f, #b4992f); margin: 0 auto 2rem; border-radius: 2px;" />

                <div class="relative">
                    {/* Carousel Container */}
                    <div style="border-radius: 12px; overflow: hidden; border: 1px solid rgba(255,255,255,0.08);">
                        <div
                            class="flex transition-transform duration-500 ease-in-out"
                            style={{ transform: `translateX(-${currentIndex() * 100}%)` }}
                        >
                            <For each={carouselImages}>
                                {(image) => (
                                    <div class="w-full flex-shrink-0">
                                        <img
                                            src={image.src}
                                            alt={image.alt}
                                            style="aspect-ratio: 16/9; width: 100%; object-fit: cover; display: block;"
                                        />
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
                        onMouseEnter={(e) =>
                            (e.currentTarget.style.background = "rgba(212,185,63,0.15)")
                        }
                        onMouseLeave={(e) =>
                            (e.currentTarget.style.background = "rgba(255,255,255,0.08)")
                        }
                    >
                        <ChevronLeft class="w-6 h-6" />
                    </button>

                    <button
                        onClick={nextSlide}
                        style="position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%); background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.12); backdrop-filter: blur(8px); border-radius: 50%; padding: 0.5rem; color: #d4b93f; transition: all 0.2s ease;"
                        aria-label="Next slide"
                        onMouseEnter={(e) =>
                            (e.currentTarget.style.background = "rgba(212,185,63,0.15)")
                        }
                        onMouseLeave={(e) =>
                            (e.currentTarget.style.background = "rgba(255,255,255,0.08)")
                        }
                    >
                        <ChevronRight class="w-6 h-6" />
                    </button>
                </div>

                {/* Dots Indicator */}
                <div class="flex justify-center gap-2 mt-4">
                    <For each={carouselImages}>
                        {(_, index) => (
                            <button
                                onClick={() => goToSlide(index())}
                                style={
                                    currentIndex() === index()
                                        ? "width: 1.5rem; height: 0.5rem; border-radius: 4px; background: #d4b93f; transition: all 0.3s ease;"
                                        : "width: 0.5rem; height: 0.5rem; border-radius: 50%; background: rgba(255,255,255,0.2); transition: all 0.3s ease;"
                                }
                                aria-label={`Go to slide ${index() + 1}`}
                                onMouseEnter={(e) => {
                                    if (currentIndex() !== index())
                                        e.currentTarget.style.background = "rgba(255,255,255,0.4)";
                                }}
                                onMouseLeave={(e) => {
                                    if (currentIndex() !== index())
                                        e.currentTarget.style.background = "rgba(255,255,255,0.2)";
                                }}
                            />
                        )}
                    </For>
                </div>
            </div>
        </section>
    );
}
