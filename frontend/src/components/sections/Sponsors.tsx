import { A } from '@solidjs/router';

export default function Sponsors() {
    return (
        <section
            style="background: rgba(255,255,255,0.015); border-bottom: 1px solid rgba(255,255,255,0.05);"
            class="py-16 px-4"
        >
            <div class="max-w-4xl mx-auto text-center">
                <h2
                    style="font-family: 'Barlow Condensed', sans-serif; font-size: 2rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #ffffff;"
                    class="mb-8"
                >
                    Our Sponsors
                </h2>

                <p style="color: rgba(255,255,255,0.78); font-size: 1.05rem; line-height: 1.8;">
                    We are currently accepting sponsors! Details{' '}
                    <A href="/sponsors" style="color: #fef08a; font-weight: 700; text-decoration: underline;">
                        here
                    </A>
                </p>
            </div>
        </section>
    );
}
