import { LoginForm } from './LoginForm';

export function LoginAdmin() {
  return (
    <LoginForm
      title="Admin login"
      subtitle="Access your company workspace."
      expectedRoleHint="Admin"
    />
  );
}
