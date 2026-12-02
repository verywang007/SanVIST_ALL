import { DeviceFrame } from '@/components/DeviceFrame/DeviceFrame';
import { Login } from './Login';
import './Login.css';

/** 登录页：直接展示登录表单。 */
export default function LoginPage() {
  return (
    <DeviceFrame className="pg-login">
      <Login />
    </DeviceFrame>
  );
}
