import { useState } from 'react';
import { Button, DatePicker, Empty, Radio, Select, Table, Tag } from 'antd';
import {
  AreaChartOutlined,
  BellFilled,
  ControlOutlined,
  DashboardOutlined,
  FireFilled,
  InfoCircleFilled,
  PlayCircleFilled,
  RightOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import type { ReactNode } from 'react';
import report from './DeviceReports.module.css';
import dayjs from 'dayjs';
import { exportCsv, type Device } from '@/services/device/devices';
import DeviceMap from './DeviceMap';
import styles from '../index.module.css';

export function DeviceHistory({ device: d }: { device: Device }) {
  const [trajectory, setTrajectory] = useState('轨迹点');
  const today = dayjs().startOf('day');
  const [trackRange, setTrackRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([
    today,
    today.endOf('day'),
  ]);
  const [queriedRange, setQueriedRange] = useState(trackRange);
  const hasTrack =
    d.id === '12SY0216K3018' &&
    !today.isBefore(queriedRange[0], 'day') &&
    !today.isAfter(queriedRange[1], 'day');
  const shiftTrack = (days: number) => {
    const range: typeof trackRange = [
      trackRange[0].add(days, 'day'),
      trackRange[1].add(days, 'day'),
    ];
    setTrackRange(range);
    setQueriedRange(range);
  };
  const history = (
    <section className={styles.recordPane}>
      <div className={styles.recordFilters}>
        <DatePicker.RangePicker
          showTime
          value={trackRange}
          allowClear={false}
          onChange={(values) => values?.[0] && values[1] && setTrackRange([values[0], values[1]])}
        />
        <Button onClick={() => shiftTrack(-1)}>上一天</Button>
        <Button onClick={() => shiftTrack(1)}>下一天</Button>
        <Button type="primary" onClick={() => setQueriedRange(trackRange)}>
          查询
        </Button>
        <Button
          onClick={() =>
            exportCsv(
              '设备轨迹',
              ['时间', '经度', '纬度'],
              hasTrack
                ? [
                    [today.hour(8).format('YYYY-MM-DD HH:mm:ss'), 122.155, -2.851],
                    [today.hour(9).format('YYYY-MM-DD HH:mm:ss'), 122.159, -2.85],
                  ]
                : [],
            )
          }
        >
          导出
        </Button>
        <Radio.Group
          className={styles.tracks}
          optionType="button"
          value={trajectory}
          onChange={(e) => setTrajectory(e.target.value)}
          options={['轨迹点', '轨迹线', '热力图']}
        />
      </div>
      <div className={styles.historyMap}>
        <DeviceMap label={d.asset || d.id} mode={trajectory} points={hasTrack} />
        {!hasTrack && <div className={styles.noTrack}>所选时间范围内暂无轨迹数据</div>}
      </div>
    </section>
  );
  return history;
}
type Point = [number, number];
const temperature: Point[] = [
  [0, 0],
  [7.5, 0],
  [8, 55],
  [8.5, 78],
  [9, 78],
  [9.5, 82],
  [9.83, 92],
  [10, 80],
  [10.5, 81],
];
const fuel: Point[] = [
  [1.2, 0],
  [7.6, 0],
  ...[60, 58, 45, 44, 37, 46, 35, 42, 34, 32, 35, 30, 36, 31, 36, 28, 34, 22, 24, 20].map(
    (value, index): Point => [7.65 + index * 0.155, value],
  ),
  [10.6, 0],
];
const pressure: Point[] = [
  [1.2, 0],
  [7.9, 0],
  ...[
    190, 86, 158, 168, 152, 61, 151, 0, 91, 72, 86, 127, 181, 56, 89, 59, 143, 132, 110, 35, 0, 182,
    160, 0, 0, 35, 148, 76, 199, 99, 145, 138,
  ].map((value, index): Point => [8.08 + index * 0.09, value]),
];
const gear: Point[] = [
  [1.2, 0],
  [7.65, 0],
  [7.65, 1],
  [8, 1],
  [8, 11],
  [10.9, 11],
];
const parameters = [
  { value: '发动机水温', unit: '℃', points: temperature, ticks: [0, 20, 40, 60, 80, 95] },
  { value: '油位', unit: '%', points: fuel, ticks: [0, 20, 40, 60, 80, 100] },
  {
    value: '发动机转速',
    unit: 'RPM',
    points: temperature.map(([x, y]): Point => [x, Math.round(y * 22)]),
    ticks: [0, 500, 1000, 1500, 2000, 2500],
  },
];

function Panel({
  name,
  title,
  icon,
  tone,
  children,
  action,
}: {
  name: string;
  title: string;
  icon: ReactNode;
  tone: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className={`${report.panel} ${report[name]}`}>
      <header>
        <h3>
          <span className={report[tone]}>{icon}</span>
          {title}
        </h3>
        {action}
      </header>
      {children}
    </section>
  );
}

function Trend({
  title,
  unit,
  ticks,
  points,
  area = false,
  secondary,
  marks = false,
  labels,
}: {
  title: string;
  unit: string;
  ticks: number[];
  points: Point[];
  area?: boolean;
  secondary?: Point[];
  marks?: boolean;
  labels: string[];
}) {
  const max = ticks[ticks.length - 1];
  const plot = 135;
  const path = (values: Point[], maximum: number) =>
    values
      .map(
        ([time, value], index) =>
          `${index ? 'L' : 'M'}${(time / 24) * 1000} ${plot - (value / maximum) * plot}`,
      )
      .join(' ');
  return (
    <div className={report.trend} role="img" aria-label={title}>
      <div className={report.units}>
        <span>{unit}</span>
        {secondary && <span>档位</span>}
      </div>
      <div className={report.plot}>
        {ticks.map((tick, index) => (
          <div className={report.rule} key={tick} style={{ bottom: `${(tick / max) * 100}%` }}>
            <span>{tick}</span>
            {secondary && <span>{index * 3}</span>}
          </div>
        ))}
        <svg viewBox="0 0 1000 135" preserveAspectRatio="none" aria-hidden="true">
          {area ? (
            <path
              className={report.area}
              d={`${path(points, max)} L${(points[points.length - 1][0] / 24) * 1000} 135 Z`}
            />
          ) : (
            <path d={path(points, max)} />
          )}
          {secondary && <path className={report.secondary} d={path(secondary, 15)} />}
        </svg>
        {marks &&
          [temperature[0], temperature[7]].map(([x, y]) => (
            <i
              key={x}
              className={report.mark}
              style={{ left: `${(x / 24) * 100}%`, bottom: `${(y / max) * 100}%` }}
            />
          ))}
        <div className={report.timeAxis}>
          {labels.map((label, index) => (
            <span key={label} style={{ left: `${(index / labels.length) * 100}%` }}>
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function DeviceReports({ device, onWarnings }: { device: Device; onWarnings: () => void }) {
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('day');
  const [chart, setChart] = useState(true);
  const [parameter, setParameter] = useState(parameters[0]);
  const sample = dayjs('2026-12-22');
  const [date, setDate] = useState(sample);
  const hasData = device.id === '12SY0216K3018' && date.isSame(sample, period);
  const labels =
    period === 'day'
      ? ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00']
      : Array.from({ length: 6 }, (_, index) =>
          date
            .startOf(period)
            .add(index * (period === 'month' ? 5 : 1), 'day')
            .format('MM/DD'),
        );
  const empty = <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无数据" />;
  return (
    <section className={report.root} aria-label="设备统计报表">
      <div className={report.toolbar}>
        <Radio.Group
          optionType="button"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          options={[
            { label: '日视图', value: 'day' },
            { label: '周视图', value: 'week' },
            { label: '月视图', value: 'month' },
          ]}
        />
        <DatePicker
          allowClear={false}
          value={date}
          onChange={(value) => value && setDate(value)}
          picker={period === 'day' ? 'date' : period}
          format={period === 'day' ? 'YYYY/MM/DD' : undefined}
        />
        <Radio.Group
          className={report.toggle}
          optionType="button"
          value={chart}
          onChange={(e) => setChart(e.target.value)}
          options={[
            {
              label: (
                <>
                  <AreaChartOutlined /> 图表
                </>
              ),
              value: true,
            },
            {
              label: (
                <>
                  <UnorderedListOutlined /> 列表
                </>
              ),
              value: false,
            },
          ]}
        />
      </div>
      {!chart ? (
        <Table
          rowKey="date"
          pagination={false}
          dataSource={
            hasData
              ? [{ date: sample.format('YYYY/MM/DD'), hours: '2.95 h', fuel: '45.43 L', alerts: 0 }]
              : []
          }
          columns={[
            { title: '日期', dataIndex: 'date' },
            { title: '总工时', dataIndex: 'hours' },
            { title: '油耗', dataIndex: 'fuel' },
            { title: '预警次数', dataIndex: 'alerts' },
          ]}
        />
      ) : (
        <div className={report.grid}>
          <Panel name="shift" title="开工时段分布" tone="pink" icon={<PlayCircleFilled />}>
            {hasData ? (
              <div className={report.shiftPlot}>
                <div>
                  {Array.from({ length: 13 }, (_, index) => (
                    <span key={index}>{index === 12 ? '24(h)' : index * 2}</span>
                  ))}
                </div>
                <div className={report.shiftTrack}>
                  <i title="实际操作 2.95 h" />
                </div>
                <p>
                  <i /> 实际操作
                </p>
              </div>
            ) : (
              empty
            )}
          </Panel>
          <Panel name="hours" title="工时统计" tone="orange" icon={<DashboardOutlined />}>
            {hasData ? (
              <div className={report.hoursPlot}>
                {['实际操作时长', '发动机运行时长'].map((label) => (
                  <div key={label} className={report.hourRow}>
                    <span>{label}</span>
                    <div>
                      <strong title={`${label} 2.95h`}>2.95</strong>
                    </div>
                  </div>
                ))}
                <div className={report.hourAxis}>
                  {['0', '0.5', '1', '1.5', '2', '2.5', '3h'].map((tick) => (
                    <span key={tick}>{tick}</span>
                  ))}
                </div>
              </div>
            ) : (
              empty
            )}
          </Panel>
          <Panel name="gear" title="档位用时分布" tone="green" icon={<RightOutlined />}>
            {hasData ? (
              <>
                <div className={report.gearPlot}>
                  <div
                    className={report.gearRing}
                    role="img"
                    aria-label="11档占 90.03%，1档占 9.97%"
                  />
                  <div className={report.low}>
                    1档<strong>0.3h/9.97%</strong>
                  </div>
                  <div className={report.high}>
                    11档<strong>2.71h/90.03%</strong>
                  </div>
                </div>
                <div className={report.legend}>
                  <span>11档 2.71h (90.03%)</span>
                  <span>1档 0.3h (9.97%)</span>
                </div>
                <div className={report.tip}>
                  <InfoCircleFilled /> 当天高档位用时占比高达 90.03%，请注意经济作业
                </div>
              </>
            ) : (
              empty
            )}
          </Panel>
          <Panel
            name="warnings"
            title="预警统计"
            tone="blue"
            icon={<BellFilled />}
            action={
              <Button type="text" onClick={onWarnings}>
                详情 <RightOutlined />
              </Button>
            }
          >
            {hasData ? (
              <div className={report.warningRing} role="img" aria-label="预警次数 0" />
            ) : (
              empty
            )}
          </Panel>
          <Panel name="fuel" title="油耗分析" tone="orange" icon={<FireFilled />}>
            {hasData ? (
              <>
                <div className={report.fuelMetrics}>
                  {[
                    ['45.43', 'L', '油耗'],
                    ['15.4', 'L/h', '每小时油耗'],
                  ].map(([value, unit, label]) => (
                    <div key={label}>
                      <strong>
                        {value}
                        <small>{unit}</small>
                      </strong>{' '}
                      <Tag color="error">估算</Tag>
                      <div>{label}</div>
                    </div>
                  ))}
                </div>
                <Trend
                  title="油位趋势"
                  unit="油位(%)"
                  ticks={[0, 20, 40, 60, 80, 100]}
                  points={fuel}
                  area
                  labels={labels}
                />
              </>
            ) : (
              empty
            )}
          </Panel>
          <Panel name="core" title="核心参数动态曲线" tone="pink" icon={<ControlOutlined />}>
            <div className={report.coreToolbar}>
              <Select
                aria-label="核心参数"
                value={parameter.value}
                options={parameters}
                onChange={(value) =>
                  setParameter(parameters.find((item) => item.value === value) ?? parameters[0])
                }
              />
              {hasData && (
                <div className={report.extrema}>
                  <span aria-label="最高值">
                    ⬆ {Math.max(...parameter.points.map((point) => point[1]))}
                  </span>
                  <span aria-label="最低值">
                    ⬇ {Math.min(...parameter.points.map((point) => point[1]))}
                  </span>
                </div>
              )}
            </div>
            {hasData ? (
              <Trend
                title={parameter.value}
                unit={parameter.unit}
                ticks={parameter.ticks}
                points={parameter.points}
                labels={labels}
                marks={parameter === parameters[0]}
              />
            ) : (
              empty
            )}
          </Panel>
          <Panel name="pump" title="泵压力分析" tone="orange" icon={<DashboardOutlined />}>
            {hasData ? (
              <>
                <Trend
                  title="泵压力及档位趋势"
                  unit="泵压力(bar)"
                  ticks={[0, 100, 200, 300, 400, 500]}
                  points={pressure}
                  secondary={gear}
                  labels={labels}
                />
                <div className={`${report.legend} ${report.pumpLegend}`}>
                  <span>泵压力</span>
                  <span>档位</span>
                </div>
              </>
            ) : (
              empty
            )}
          </Panel>
        </div>
      )}
    </section>
  );
}
