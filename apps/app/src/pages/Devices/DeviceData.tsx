import {useState} from 'react';
import curveEmpty from './curve-empty.png';

export type Reading = {
  date: string;
  hours?: number;
  idle?: number;
  swing?: number;
  travel?: number;
  fuel?: number;
  levels?: {time: string; liters: number}[];
  gears?: {gear: string; hours: number}[];
  periods?: {start: number; end: number; idle?: boolean}[];
  curves?: Record<string, number[]>;
};

const reportTabs = ['日报','周报','月报'] as const;
const weekdays = ['周日','周一','周二','周三','周四','周五','周六'];
const clockHours = Array.from({length:12},(_,index) => index*2);
const metricNames = ['发动机水温','发动机转速','油位','档位'];
const chartColors = ['#193a50','#487d91','#f15829','#9ad5ef','#8ed4c3'];

function dateKey(date: Date) {
  return [date.getFullYear(),date.getMonth()+1,date.getDate()].map(value => String(value).padStart(2,'0')).join('-');
}

function shift(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate()+days);
  return next;
}

function daysFrom(date: Date, length: number) {
  return Array.from({length},(_,index) => shift(date,index));
}

function display(value: number | undefined) {
  return value == null ? '—' : Number(value.toFixed(2));
}

function TimeBands({days,find}: {days: Date[];find: (date: Date) => Reading | undefined}) {
  return <>
    <div className="device-data-axis">{clockHours.map(hour => <span key={hour}>{hour}</span>)}</div>
    {days.map(date => <div key={dateKey(date)} className="device-data-band-row">
      {days.length > 1 && <span>{date.getDate()}</span>}
      <div className="device-data-band">
        {find(date)?.periods?.map((period,index) => <i key={index} data-idle={Boolean(period.idle)}
          style={{left:period.start/24*100+'%',width:(period.end-period.start)/24*100+'%'}}/>)}
      </div>
    </div>)}
    <ul className="device-data-legend"><li>实际操作时长</li><li>无动作时长</li><li>关机时长</li></ul>
  </>;
}

function FuelPlot({reading}: {reading?: Reading}) {
  const [index,setIndex] = useState<number>();
  const samples = reading?.levels || [];
  const scale = Math.max(100,...samples.map(sample => sample.liters));
  const active = index === undefined ? undefined : samples[index];
  return <div className="devices-fuel-chart">
    <p>油位/L</p>
    <div className="devices-fuel-plot">
      <div className="devices-fuel-scale">{Array.from({length:6},(_,i) => <span key={i}>{Math.round(scale*(5-i)/5)}</span>)}</div>
      <div className="devices-fuel-bars">
        {samples.map((sample,i) => <button key={i} aria-label={sample.time+' 油位 '+sample.liters+' 升'} aria-pressed={index === i}
          style={{height:sample.liters/scale*100+'%',flex:'0 0 '+100/Math.max(34,samples.length)+'%'}} onClick={() => setIndex(index === i ? undefined : i)}/>)}
        {!samples.length && <span>暂无油位数据</span>}
      </div>
    </div>
    <div className="devices-hours-axis">{[0,4,8,12,16,20,24].map(hour => <span key={hour}>{String(hour).padStart(2,'0')}:00</span>)}</div>
    {active && <p role="status">{active.time} · {active.liters} L</p>}
  </div>;
}

function Gears({reading}: {reading?: Reading}) {
  const gears = reading?.gears || [];
  const total = gears.reduce((sum,gear) => sum+gear.hours,0);
  let start = 0;
  const gradient = gears.map((gear,index) => {
    const end = start + gear.hours/total*100;
    const segment = `${['#1594e8','#68c5f1','#f5b800','#ef744a'][index%4]} ${start}% ${end}%`;
    start = end;
    return segment;
  }).join(',');
  return <article className="device-card device-data-card"><h2>档位用时分布</h2>
    <div className="device-data-gears">{total > 0 ? <>
      <ul>{gears.map(gear => <li key={gear.gear}>{gear.gear}档 <strong>{display(gear.hours)} ({display(gear.hours/total*100)}%)</strong></li>)}</ul>
      <div className="device-data-ring" style={{background:'conic-gradient('+gradient+')'}}/>
    </> : <p>暂无档位数据</p>}</div>
  </article>;
}

function Hours({rows,period}: {rows: Reading[];period: number}) {
  const fields = [
    ['发动机运行时长','hours'], ['实际操作时长','active'], ['无动作时长','idle'], ['回转时长','swing'], ['行走时长','travel'],
  ] as const;
  const totals = fields.map(([,field]) => {
    const values = rows.flatMap(row => {
      const value = field === 'active'
        ? row.hours != null && row.idle != null ? Math.max(0,row.hours-row.idle) : undefined
        : row[field];
      return value == null ? [] : [value];
    });
    return values.length ? values.reduce((sum,value) => sum+value,0) : undefined;
  });
  const axis = period ? 8 : 1;
  const step = Math.max(3, Math.ceil(Math.max(...totals.map(value => value ?? 0))/(axis*3))*3);
  return <article className="device-card device-data-card">
    <h2>{['工时数据','本周工时分析','本月工时分析'][period]}</h2>
    <div className="device-data-axis">{Array.from({length:axis+1},(_,i) => <span key={i}>{i*step}</span>)}</div>
    {fields.map(([label],index) => (period || index !== 1) ?
      <div className="device-data-hour" key={label}>
        <div><i style={{width:100*(totals[index] ?? 0)/(axis*step)+'%',background:chartColors[index]}}/><strong>{display(totals[index])}</strong></div>
        <p>{label}</p>
      </div> : null)}
  </article>;
}

function Trend({series}: {series: {values: (number | undefined)[];color: string}[]}) {
  const max = Math.max(1,...series.flatMap(item => item.values.map(value => value ?? 0)));
  const count = Math.max(2,...series.map(item => item.values.length));
  return <div className="device-data-trend">
    <svg viewBox="0 0 320 180" aria-label="趋势图" role="img">
      {series.map((item,index) => item.values.map((value,i) => {
        const prior = item.values[i-1];
        if (value == null) return null;
        const x = i/(count-1)*320;
        const y = 175-value/max*165;
        return <g key={index+'-'+i}>
          {prior != null && <line x1={(i-1)/(count-1)*320} x2={x} y1={175-prior/max*165} y2={y} stroke={item.color}/>}
          <circle cx={x} cy={y} r="2" fill="white" stroke={item.color}/>
        </g>;
      }))}
    </svg>
  </div>;
}

export function DeviceData({view,records,initialDate,onOpen}: {
  view: string;records: Reading[];initialDate: Date;onOpen: (view: string) => void;
}) {
  const [period,setPeriod] = useState(0);
  const [date,setDate] = useState(initialDate);
  const [metric,setMetric] = useState(metricNames[0]);
  const report = view === '数据报表';
  const dynamic = view === '动态曲线';
  const behavior = view === '操作行为分析';
  const weekStart = shift(date,-date.getDay());
  const monthStart = new Date(date.getFullYear(),date.getMonth(),1);
  const monthEnd = new Date(date.getFullYear(),date.getMonth()+1,0);
  const days = period === 0 ? [date] : period === 1 ? daysFrom(weekStart,7) : daysFrom(monthStart,monthEnd.getDate());
  const find = (day: Date) => records.find(record => record.date === dateKey(day));
  const rows = days.flatMap(day => find(day) || []);
  const reading = find(date);
  const recent = daysFrom(shift(initialDate,-6),7);
  const changeDate = (direction: number) => setDate(period === 2
    ? new Date(date.getFullYear(),date.getMonth()+direction,1)
    : shift(date,direction*(period === 1 ? 7 : 1)));
  const selectedMonth = dateKey(date).slice(0,7);
  const dateLabel = period === 0 ? dateKey(date) : period === 1
    ? selectedMonth+' 第'+['一','二','三','四','五','六'][Math.floor((date.getDate()+monthStart.getDay()-1)/7)]+'周' : selectedMonth;
  const totalHours = rows.reduce((sum,row) => sum+(row.hours ?? 0),0);
  const worked = rows.filter(row => (row.hours ?? 0) > 0).length;
  const fuelRows = rows.filter(row => row.fuel != null);
  const curve = rows.flatMap(row => row.curves?.[metric] || []);
  const activeHours = days.map(day => {
    const row = find(day);
    return row?.hours != null && row.idle != null ? Math.max(0,row.hours-row.idle) : undefined;
  });
  const idleHours = days.map(day => find(day)?.idle);
  const chooseDate = <label className="device-data-date-picker">{dateLabel} ▾
    <input aria-label="选择日期" type="date" value={dateKey(date)} max={dateKey(initialDate)}
      onChange={event => {if (event.target.value) setDate(new Date(event.target.value+'T00:00:00'));}}/>
  </label>;
  const pickDay = <div className="device-data-days">{recent.map(day => <button key={dateKey(day)}
    aria-pressed={dateKey(day) === dateKey(date)} onClick={() => setDate(day)}>
    <small>{weekdays[day.getDay()]}</small>{day.getDate()}</button>)}</div>;

  if (view === '数据分析') return <div className="device-data-analysis-list">
    {['操作行为分析','油耗分析'].map((label,index) => <article className="device-card device-data-card" key={label}>
      <span aria-hidden="true">{index === 0 ? '◴' : '◉'}</span><div><h2>{label}</h2><p>近7日数据</p>
        <button onClick={() => onOpen(label)}>开始分析</button></div>
    </article>)}
  </div>;

  if (!report && !dynamic) return <>
    {behavior && <article className="device-card device-data-card"><h2>开机时段分析</h2>
      <TimeBands days={recent} find={find}/>
      <h3>建议</h3><p>在等待时间或短暂休息时停止发动机可以降低油耗。</p>
    </article>}
    <article className="device-card device-data-card">
      <h2>{behavior ? '操作行为分析' : '油位变动分析'}</h2>{pickDay}
      {behavior ? <>
        <div className="device-data-chart-units"><span>档位</span><span>泵压力 bar</span></div>
        <Trend series={[{values:reading?.curves?.['档位'] || [],color:'#155bd8'},
          {values:reading?.curves?.['泵压力'] || [],color:'#fe762c'}]}/>
        <ul className="device-data-legend"><li>档位</li><li>泵压力（泵1、泵2平均值）</li><li>日平均泵压力</li></ul>
        {!reading?.curves && <p>暂无操作行为数据</p>}
      </> : <>
        <div className="device-data-summary"><div>{display(reading?.hours)} h<small>当日总工时</small></div>
          <div>{display(reading?.idle)} h<small>当日无动作工时</small></div></div>
        <TimeBands days={[date]} find={find}/><FuelPlot key={dateKey(date)} reading={reading}/>
      </>}
    </article>
    {!behavior && <Gears reading={reading}/>}
  </>;

  return <>
    <div className="device-data-tabs">{reportTabs.map((label,index) =>
      <button key={label} aria-pressed={index === period} onClick={() => setPeriod(index)}>{label}</button>)}</div>
    {dynamic ? <article className="device-card device-data-card">
      <div className="device-data-controls">{chooseDate}
        <select aria-label="选择曲线指标" value={metric} onChange={event => setMetric(event.target.value)}>
          {metricNames.map(name => <option key={name}>{name}</option>)}
        </select>
      </div>
      {curve.length ? <Trend series={[{values:curve,color:'#1096f2'}]}/> :
        <div className="device-data-empty"><img src={curveEmpty} alt=""/><p>未抓取到有效数据</p></div>}
      <div className="device-data-summary"><div>{display(curve.length ? Math.max(...curve) : undefined)}<small>最高值</small></div>
        <div>{display(curve.length ? Math.min(...curve) : undefined)}<small>最低值</small></div></div>
    </article> : <>
      <div className="device-data-controls"><button aria-label="上一期" onClick={() => changeDate(-1)}>‹</button>
        {chooseDate}<button aria-label="下一期" disabled={dateKey(days[days.length-1]) >= dateKey(initialDate)}
          onClick={() => changeDate(1)}>›</button></div>
      {!period && <p className="device-data-note">以下数据为设备所在地当日数据实时统计</p>}
      {period > 0 && <>
        <article className="device-card device-data-card"><div className="device-data-summary">
          <div>{worked} d<small>开工天数</small></div><div>{Math.round(worked/days.length*100)} %<small>开工率</small></div>
          <div>{display(rows.length ? totalHours : undefined)} h<small>发动机运行时长</small></div>
          <div>{fuelRows.length ? display(fuelRows.reduce((sum,row) => sum+(row.fuel ?? 0),0))+' L' : '不支持上报'}<small>燃油消耗</small></div>
        </div></article>
        <article className="device-card device-data-card"><h2>设备运行日历</h2>
          <div className="device-data-calendar">{weekdays.map(day => <small key={day}>{day}</small>)}
            {period === 2 && Array.from({length:monthStart.getDay()},(_,i) => <span key={'blank'+i}/>)}
            {days.map(day => {
              const row = find(day);
              const hours = row?.hours;
              const level = (hours ?? 0) >= 10 ? 3 : (hours ?? 0) > 6 ? 2 : (hours ?? 0) > 0.5 ? 1 : 0;
              return <div key={dateKey(day)} className="device-data-calendar-day">
                <strong data-current={dateKey(day) === dateKey(initialDate)}>{day.getDate()}</strong>
                <span data-level={level}>{display(hours)}h</span><span data-level={level}>{display(row?.fuel)}L</span>
              </div>;
            })}
          </div>
          <ul className="device-data-calendar-legend">{['每日工作时间 ≥ 10小时','6小时 < 每日工作时间 < 10小时','0.5小时 < 每日工作时间 ≤ 6小时','每日工作时间 ≤ 0.5小时']
            .map((label,index) => <li key={label}><i data-level={3-index}/>{label}</li>)}</ul>
        </article>
      </>}
      {period !== 1 && <Hours rows={rows} period={period}/>}
      {period !== 2 && <article className="device-card device-data-card"><h2>开机时段分析</h2><TimeBands days={days} find={find}/></article>}
      {period === 1 && <Hours rows={rows} period={period}/>}
      {period === 0 ? <>
        <article className="device-card device-data-card"><h2>油耗数据</h2>
          <p>{reading?.fuel == null ? '不支持上报' : reading.fuel+' L'}</p><p>当日油耗</p>
        </article>
        <article className="device-card device-data-card"><h2>油位曲线</h2><FuelPlot key={dateKey(date)} reading={reading}/></article>
        <Gears reading={reading}/>
      </> : <article className="device-card device-data-card"><h2>工时分类</h2>
        {period === 1 ? <div className="device-data-columns">{days.map((day,index) =>
          <div key={dateKey(day)}><div>
            <i style={{height:(idleHours[index] ?? 0)/Math.max(1,...rows.map(row => row.hours ?? 0))*100+'%'}}/>
            <i style={{height:(activeHours[index] ?? 0)/Math.max(1,...rows.map(row => row.hours ?? 0))*100+'%'}}/>
          </div><small>{weekdays[day.getDay()]}</small></div>)}</div>
          : <Trend series={[{values:activeHours,color:'#1765e6'},{values:idleHours,color:'#efb600'}]}/>}
        <ul className="device-data-legend"><li>实际操作时长</li><li>无动作时长</li></ul>
      </article>}
    </>}
  </>;
}
