import { LoginForm } from './LoginForm';

export function LoginUser() {
  return (
    <LoginForm
      title="User login"
      subtitle="For Project Managers and Team Members."
      expectedRoleHint="NormalUser"
    />
  );
}
