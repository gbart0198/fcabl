import { createSignal, onMount, onCleanup, For } from 'solid-js';
import { carouselImages } from '../../utils/constants';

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
    <section class="py-16 px-4">
      <div class="max-w-4xl mx-auto">
        <h2 class="text-3xl font-bold text-primary text-center mb-8">
          Last Season Highlights
        </h2>

        <div class="relative">
          {/* Carousel Container */}
          <div class="overflow-hidden rounded-lg">
            <div
              class="flex transition-transform duration-500 ease-in-out"
              style={{ transform: `translateX(-${currentIndex() * 100}%)` }}
            >
              <For each={carouselImages}>
                {(image) => (
                  <div class="w-full flex-shrink-0">
                    {/* Styled Placeholder Image */}
                    <div class="aspect-video bg-gray-200 flex flex-col items-center justify-center rounded-lg">
                      <svg
                        class="w-16 h-16 text-gray-400 mb-2"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" />
                        <circle cx="12" cy="12" r="3" />
                        <path d="M7 12c0-1.1.45-2.1 1.17-2.83L7 8a5.96 5.96 0 000 8l1.17-1.17A3.95 3.95 0 017 12zm10 0c0 1.1-.45 2.1-1.17 2.83L17 16a5.96 5.96 0 000-8l-1.17 1.17c.72.73 1.17 1.73 1.17 2.83z" />
                      </svg>
                      <span class="text-gray-500 text-lg font-medium">{image.alt}</span>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </div>

          {/* Navigation Arrows */}
          <button
            onClick={prevSlide}
            class="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white p-2 rounded-full shadow-md transition-colors"
            aria-label="Previous slide"
          >
            <svg class="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <button
            onClick={nextSlide}
            class="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white p-2 rounded-full shadow-md transition-colors"
            aria-label="Next slide"
          >
            <svg class="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                class={`w-3 h-3 rounded-full transition-colors ${
                  currentIndex() === index() ? 'bg-primary' : 'bg-gray-300 hover:bg-gray-400'
                }`}
                aria-label={`Go to slide ${index() + 1}`}
              />
            )}
          </For>
        </div>
      </div>
    </section>
  );
}
