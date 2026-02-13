import { Component } from 'solid-js';
import Button from '../components/ui/Button';

const Admin: Component = () => {
  return (
    <div class="min-h-screen bg-gray-50 py-16">
      <div class="container mx-auto px-4">
        <h1 class="text-4xl font-bold text-navy mb-8 text-center">
          Admin Portal
        </h1>
        <div class="max-w-md mx-auto bg-white rounded-lg shadow-md p-8">
          <div class="text-6xl mb-4 text-center">🔒</div>
          <h2 class="text-2xl font-semibold text-gray-700 mb-6 text-center">
            Administrator Login
          </h2>
          <form class="space-y-4" onSubmit={(e) => e.preventDefault()}>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                class="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-navy focus:border-transparent"
                placeholder="admin@fcabl.com"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <input
                type="password"
                class="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-navy focus:border-transparent"
                placeholder="••••••••"
              />
            </div>
            <Button variant="primary" class="w-full">
              Sign In
            </Button>
          </form>
          <p class="text-sm text-gray-500 text-center mt-4">
            Admin functionality coming soon
          </p>
        </div>
      </div>
    </div>
  );
};

export default Admin;
