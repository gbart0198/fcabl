import { Component } from 'solid-js';
import { SignIn } from 'clerk-solidjs';

const SignInPage: Component = () => {
  return (
    <div class="flex justify-center items-center py-16 px-4">
      <SignIn />
    </div>
  );
};

export default SignInPage;
