import { useEffect, useState, type ReactNode } from 'react';
import {
  BarChartOutlined,
  BellFilled,
  CalendarOutlined,
  ClockCircleFilled,
  DashboardOutlined,
  FireFilled,
  ReloadOutlined,
  RightOutlined,
} from '@ant-design/icons';
import { Button, Empty, Switch, Tag } from 'antd';
import dayjs from 'dayjs';
import type { Device } from '@/services/device/devices';
import DeviceMap from './DeviceMap';
import styles from './DeviceTelemetry.module.css';

const hours = Array.from({ length: 13 }, (_, index) => index * 2);
const fuelLevels = [60, 58, 46, 44, 38, 49, 34, 45, 33, 36, 31, 34, 29, 36, 28, 35, 27, 28, 38];

function Card({
  title,
  icon,
  tone,
  action,
  children,
}: {
  title: string;
  icon: ReactNode;
  tone: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={styles.card}>
      <header>
        <h3>
          <span className={styles[tone]}>{icon}</span>
          {title}
        </h3>
        {action}
      </header>
      {children}
    </section>
  );
}

function Metric({
  value,
  unit,
  label,
  estimate,
}: {
  value: string | number;
  unit?: string;
  label: string;
  estimate?: boolean;
}) {
  return (
    <div className={styles.metric}>
      <strong>
        {value}
        <small>{unit}</small>
      </strong>
      {estimate && <Tag color="error">估算</Tag>}
      <div>{label}</div>
    </div>
  );
}

function FuelChart({ showData }: { showData: boolean }) {
  const curve = fuelLevels
    .map((level, index) => `${135 + index * 2},${90 - level * 0.72}`)
    .join(' ');
  return (
    <div className={styles.fuelChart}>
      <span>油位(%)</span>
      <svg viewBox="0 0 380 115" role="img" aria-label="当日油位百分比趋势">
        {[100, 80, 60, 40, 20, 0].map((level, i) => (
          <g key={level}>
            <text x="17" y={21 + i * 14} textAnchor="end">
              {level}
            </text>
            <line x1="24" x2="379" y1={18 + i * 14} y2={18 + i * 14} />
          </g>
        ))}
        {showData && <polygon points={`24,88 135,88 ${curve} 171,88 379,88`} />}
        {['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'].map((label, i) => (
          <text key={label} x={24 + i * 58} y="105" textAnchor="middle">
            {label}
          </text>
        ))}
      </svg>
    </div>
  );
}

export default function DeviceRealtime({
  device,
  active,
  onWarnings,
}: {
  device: Device;
  active: boolean;
  onWarnings: () => void;
}) {
  const [auto, setAuto] = useState(true);
  const [updated, setUpdated] = useState(device.updated);
  const demo = device.id === '12SY0216K3018';
  const online = device.online;
  const refresh = () => setUpdated(dayjs().format('YYYY-MM-DD HH:mm:ss'));
  useEffect(() => {
    if (!active || !auto || !online) return;
    const timer = window.setInterval(refresh, 12_000);
    return () => window.clearInterval(timer);
  }, [active, auto, online]);
  return (
    <>
      <div className={styles.refresh}>
        <span>
          {online ? '数据更新时间' : '设备离线，最后一次数据更新时间'}: {updated} (UTC+8)
        </span>
        <div>
          <Switch size="small" checked={auto} onChange={setAuto} aria-label="自动刷新" />{' '}
          自动刷新(12s)
          <Button
            type="text"
            aria-label="手动刷新"
            icon={<ReloadOutlined />}
            onClick={() => online && refresh()}
          />
        </div>
      </div>
      <div className={styles.dashboard}>
        <div className={styles.column}>
          <Card
            title="最新工况"
            tone="pink"
            icon={<DashboardOutlined />}
            action={online ? <Tag color="blue">live</Tag> : undefined}
          >
            <div className={styles.four}>
              <Metric value={demo ? 1937 : '-'} unit="RPM" label="发动机转速" />
              <Metric value={demo ? 26.07 : '-'} unit="%" label="油位" />
              <Metric value={demo ? 11 : '-'} label="档位" />
              <Metric value={demo ? 81 : '-'} unit="℃" label="发动机水温" />
            </div>
          </Card>
          <div className={styles.pair}>
            <Card title="今日工时" tone="purple" icon={<ClockCircleFilled />}>
              <div className={styles.ends}>
                <Metric value={demo ? 2.36 : 0} unit="h" label="总工作时间" />
                <Metric value={0} unit="h" label="无动作工时" />
              </div>
              <div className={styles.timeline} role="img" aria-label="24 小时实际操作时段">
                <div>
                  {hours.map((hour) => (
                    <span key={hour}>
                      {hour}
                      {hour === 24 ? '(h)' : ''}
                    </span>
                  ))}
                </div>
                <div className={styles.hourBar}>{demo && <i />}</div>
                <p>
                  <i /> 实际操作
                </p>
              </div>
            </Card>
            <Card title="今日油耗" tone="orange" icon={<FireFilled />}>
              <div className={styles.ends}>
                <Metric value={demo ? 36.34 : '-'} label="油耗 (L)" estimate={demo} />
                <Metric value={demo ? 15.4 : '-'} label="每小时油耗 (L/h)" estimate={demo} />
              </div>
              <FuelChart showData={demo} />
            </Card>
          </div>
          <Card title="历史累计数据" tone="orange" icon={<CalendarOutlined />}>
            <div className={styles.two}>
              <Metric value={device.hours} unit="h" label="累计工时" />
              <div className={styles.unsupported}>
                不支持上报<div>累计油耗</div>
              </div>
            </div>
          </Card>
        </div>
        <div className={styles.column}>
          <div className={styles.card}>
            <DeviceMap label={device.asset || device.id} points={demo} />
          </div>
          <div className={styles.pair}>
            <Card
              title="今日预警"
              tone="blue"
              icon={<BellFilled />}
              action={
                <Button type="text" onClick={onWarnings}>
                  更多 <RightOutlined />
                </Button>
              }
            >
              <Empty className={styles.alertEmpty} description="暂无数据上报" />
            </Card>
            <Card title="设备动态" tone="coral" icon={<BarChartOutlined />}>
              {demo ? (
                <ul className={styles.events}>
                  {[
                    ['开机', '07:43:51'],
                    ['加油', '07:39:34'],
                    ['关机', '07:37:14'],
                  ].map(([label, time]) => (
                    <li key={label}>
                      <span>{label}</span>
                      <time>{time} (UTC+8)</time>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无数据上报" />
              )}
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
