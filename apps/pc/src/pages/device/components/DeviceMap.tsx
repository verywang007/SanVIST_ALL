import { useState } from 'react';
import { App, Button, Tooltip } from 'antd';
import {
  AimOutlined,
  ApartmentOutlined,
  CopyOutlined,
  EnvironmentOutlined,
  FullscreenOutlined,
  LineOutlined,
  MinusOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import machine from '@/assets/monitor-excavator.png';
import styles from './DeviceTelemetry.module.css';

const LOCATION = 'Morowali Regency, Central Sulawesi, 印度尼西亚';

export default function DeviceMap({
  label,
  mode,
  points = true,
}: {
  label: string;
  mode?: string;
  points?: boolean;
}) {
  const { message } = App.useApp();
  const [zoom, setZoom] = useState(0);
  const [marker, setMarker] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [measure, setMeasure] = useState(false);
  const [distance, setDistance] = useState(false);
  const [layers, setLayers] = useState(true);

  return (
    <div
      className={`${styles.map} ${expanded ? styles.expanded : ''}`}
      role="region"
      aria-label="设备位置示意地图"
    >
      <svg
        className={styles.mapArt}
        viewBox="0 0 800 260"
        preserveAspectRatio="none"
        style={{ transform: `scale(${1 + zoom * 0.15})` }}
        aria-hidden="true"
      >
        <path
          className={styles.water}
          d="M83 -8 L101 8 131 134 145 241 132 270 M366 -10 L402 44 460 85 507 153"
        />
        {layers && (
          <path
            className={styles.roads}
            d="M775 -10 L800 21 M704 105 L743 125 800 133 M574 18 L616 31 655 31"
          />
        )}
        {mode === '轨迹线' && points && (
          <path className={styles.route} d="M295 178 L337 155 383 167 428 128 482 100" />
        )}
        {mode === '轨迹点' &&
          points &&
          [295, 337, 383, 428, 482].map((x, i) => (
            <circle
              key={x}
              className={styles.routePoint}
              cx={x}
              cy={[178, 155, 167, 128, 100][i]}
              r="5"
            />
          ))}
      </svg>
      {layers && (
        <>
          <span className={styles.mapPlace}>◉ GUDANG PT. FMI</span>
          <span className={styles.mapPlaceSouth}>PT. INFINITY ALUMINIUM… ◉</span>
        </>
      )}
      {mode === '热力图' && points && <div className={styles.heat} />}
      {marker && points && (
        <div className={styles.mapMarker}>
          <div className={styles.mapPopup}>
            <strong>{label}</strong>
            <div>
              {LOCATION}{' '}
              <Button
                type="text"
                size="small"
                aria-label="复制位置"
                icon={<CopyOutlined />}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(LOCATION);
                    message.success('已复制位置');
                  } catch {
                    message.error('无法复制位置');
                  }
                }}
              />
            </div>
          </div>
          <img src={machine} alt="挖掘机位置" />
        </div>
      )}
      {measure && (
        <button className={styles.measure} onClick={() => setDistance(!distance)}>
          {distance ? '约 200 m' : '点击查看示意距离'}
        </button>
      )}
      <div className={styles.mapTools}>
        {[
          [expanded ? '退出全屏' : '全屏', <FullscreenOutlined />, () => setExpanded(!expanded)],
          ['放大', <PlusOutlined />, () => setZoom(Math.min(5, zoom + 1))],
          ['缩小', <MinusOutlined />, () => setZoom(Math.max(-2, zoom - 1))],
          [
            '测距',
            <LineOutlined />,
            () => {
              setMeasure(!measure);
              setDistance(false);
            },
          ],
          [
            '定位设备',
            <EnvironmentOutlined />,
            () => {
              setZoom(0);
              setMarker(true);
            },
          ],
          ['地图图层', <ApartmentOutlined />, () => setLayers(!layers)],
        ].map(([name, icon, action]) => (
          <Tooltip key={String(name)} title={String(name)}>
            <Button
              aria-label={String(name)}
              icon={icon as React.ReactNode}
              onClick={action as () => void}
            />
          </Tooltip>
        ))}
        {mode && (
          <Button
            aria-label="切换设备标记"
            icon={<AimOutlined />}
            onClick={() => setMarker(!marker)}
          />
        )}
      </div>
      <span className={styles.scale}>{Math.round(200 / (1 + zoom * 0.15))} m</span>
      <small className={styles.mapSource}>地图示意</small>
    </div>
  );
}
