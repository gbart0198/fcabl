export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer class="bg-primary text-white py-8 mt-auto">
      <div class="max-w-6xl mx-auto px-4 text-center">
        <p class="text-lg font-semibold mb-2">
          Fairfield County Adult Basketball League
        </p>
        <p class="text-gray-300 text-sm">
          {currentYear} FCABL. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
