import { DeviceFrame } from '@/components/DeviceFrame/DeviceFrame';
export default function Unified() {
  return (
    <DeviceFrame className="pg-unified">
      <iframe
        title="共享业务中心"
        src="http://127.0.0.1:5180/center.html?client=app"
        style={{ width: '100%', height: 896, border: 0 }}
      />
    </DeviceFrame>
  );
}
