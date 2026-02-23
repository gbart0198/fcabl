export default function Hero() {
    return (
        <section
            style="background: linear-gradient(160deg, #060e1a 0%, #1e3a5f 60%, #0d1b2e 100%); border-bottom: 1px solid rgba(255,255,255,0.06);"
            class="text-white py-14 md:py-20 px-4"
        >
            <div class="max-w-4xl mx-auto text-center">
                <div
                    style="width: 2.5rem; height: 3px; background: linear-gradient(90deg, #d4b93f, #b4992f); margin: 0 auto 1.25rem; border-radius: 2px;"
                />
                <h1
                    style="font-family: 'Barlow Condensed', sans-serif; font-size: clamp(2rem, 6vw, 3.5rem); font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; line-height: 1.1; color: #ffffff;"
                    class="mb-3"
                >
                    Fairfield County Adult Basketball League
                </h1>
            </div>
        </section>
    );
}
