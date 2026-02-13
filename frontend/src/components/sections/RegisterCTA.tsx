import { createSignal } from 'solid-js';
import Button from '../ui/Button';
import Modal from '../ui/Modal';

export default function RegisterCTA() {
  const [isModalOpen, setIsModalOpen] = createSignal(false);

  return (
    <section class="py-20 px-4 bg-primary text-white">
      <div class="max-w-3xl mx-auto text-center">
        <h2 class="text-3xl font-bold mb-4">Ready to Play?</h2>
        <p class="text-gray-200 text-lg mb-8">
          Join the Fairfield County Adult Basketball League for the 2026 season!
        </p>
        <Button variant="secondary" onClick={() => setIsModalOpen(true)}>
          Register Now for 2026!
        </Button>
      </div>

      <Modal
        isOpen={isModalOpen()}
        onClose={() => setIsModalOpen(false)}
        title="Registration Coming Soon"
      >
        <p class="text-gray-600 mb-6">
          Registration for the 2026 FCABL season will open soon. Check back later
          or follow us on social media for updates!
        </p>
        <div class="flex justify-end">
          <Button variant="primary" onClick={() => setIsModalOpen(false)}>
            Got it!
          </Button>
        </div>
      </Modal>
    </section>
  );
}
