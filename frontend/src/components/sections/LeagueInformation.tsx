import { A } from '@solidjs/router';

export default function LeagueInformation() {
    return (
        <section
            style="background: rgba(255,255,255,0.015); border-bottom: 1px solid rgba(255,255,255,0.05);"
            class="py-16 px-4"
        >
            <div class="max-w-4xl mx-auto">
                <div class="text-center">
                    <h2
                        style="font-family: 'Barlow Condensed', sans-serif; font-size: 2rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #ffffff;"
                        class="mb-2"
                    >
                        League Information
                    </h2>
                    <div
                        style="width: 2rem; height: 2px; background: linear-gradient(90deg, #d4b93f, #b4992f); margin: 0 auto 1.5rem; border-radius: 2px;"
                    />
                </div>

                <div class="grid gap-4 md:grid-cols-2">
                    <div
                        style="border: 1px solid rgba(255,255,255,0.08); background: rgba(255,255,255,0.04); border-radius: 14px;"
                        class="p-5"
                    >
                        <p
                            style="font-family: 'Barlow Condensed', sans-serif; color: #d4b93f; font-size: 0.9rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase;"
                            class="mb-2"
                        >
                            Weekly Schedule
                        </p>
                        <p style="color: rgba(255,255,255,0.82); font-size: 1rem; line-height: 1.7; margin: 0;">
                            Games will be played between 6-8pm on Wednesdays.
                        </p>
                    </div>

                    <div
                        style="border: 1px solid rgba(255,255,255,0.08); background: rgba(255,255,255,0.04); border-radius: 14px;"
                        class="p-5"
                    >
                        <p
                            style="font-family: 'Barlow Condensed', sans-serif; color: #d4b93f; font-size: 0.9rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase;"
                            class="mb-2"
                        >
                            Season Start
                        </p>
                        <p style="color: rgba(255,255,255,0.82); font-size: 1rem; line-height: 1.7; margin: 0;">
                            The season starts on August 5th.
                        </p>
                    </div>
                </div>

                <p
                    style="color: rgba(255,255,255,0.68); font-size: 1rem; line-height: 1.75;"
                    class="text-center mt-6"
                >
                    For more information, please review our{' '}
                    <A href="/bylaws" style="color: #fef08a; font-weight: 700; text-decoration: underline;">
                        bylaws
                    </A>
                    .
                </p>
            </div>
        </section>
    );
}
