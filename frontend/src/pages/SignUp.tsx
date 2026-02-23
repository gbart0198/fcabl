import { Component } from 'solid-js';
import { SignUp } from 'clerk-solidjs';

const SignUpPage: Component = () => {
  return (
    <div class="flex justify-center items-center py-16 px-4">
      <SignUp />
    </div>
  );
};

export default SignUpPage;
