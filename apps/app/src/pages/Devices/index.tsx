import {useState, type FormEvent} from 'react';
import {useNavigate,useSearchParams} from 'react-router-dom';
import {DeviceFrame} from '@/components/DeviceFrame/DeviceFrame';
import {StatusBar} from '@/components/StatusBar/StatusBar';
import {PATHS, withQuery} from '@/router/paths';
import {sharedAction, sharedRead, sharedWrite} from '@/unified/shared';
import {DeviceData, type Reading} from './DeviceData';
import {demoDeviceReadings, reportDemoDevice} from '../../../mock/data/deviceReports';
import excavator from './excavator.png';
import './Devices.css';

interface Device {
  id: string;
  type: string;
  online: boolean;
  alias?: string;
  plate?: string;
  organization?: string;
  brand?: string;
  hours?: number;
  project?: string;
  status?: string;
  warranty?: string;
  ownership?: string;
  maintained?: boolean;
  updated?: string;
  reportedAt?: string;
  running?: string;
  dailyHours?: number;
  maintenance?: {id: string; date: string; hours: number; person?: string}[];
  readings?: Reading[];
  fuelUsed?: number;
  totalFuelUsed?: number;
  fuelLevelSamples?: {time: string; liters: number}[];
  activity?: {time: string; running: boolean}[];
  address?: string;
  rpm?: number;
  fuel?: number;
  gear?: number;
  coolant?: number;
}

const statuses = ['全部', '在线', '离线', '未审核'] as const;
const dataViews = ['数据报表','数据分析','动态曲线','操作行为分析','油耗分析'];
const shortcuts = ['数据报表', '数据分析', '动态曲线'];
const moreActions = ['服务记录', '零部件图册', '自助服务', '概况', '报告问题', '保养易损件', '轨迹'];

const filterGroups = {
  '设备品牌': ['Sany'],
  '质保状态': ['保内','保外'],
  '设备归属类型': ['外部分包','自有','租赁','分包'],
  '是否保养': ['是'],
  '设备类型': ['平地机','挖掘机','电动自卸车','PC构件','纯电动牵引车','半挂牵引车'],
};
type FilterGroup = keyof typeof filterGroups;
type Filters = Partial<Record<FilterGroup, string[]>>;

function matchesFilters(device: Device, filters: Filters) {
  const values: Record<FilterGroup,string | undefined> = {
    设备品牌: device.brand?.toLowerCase() === 'sany' ? 'Sany' : device.brand,
    质保状态: device.warranty,
    设备归属类型: device.ownership,
    是否保养: (device.maintained ?? Boolean(device.maintenance?.length)) ? '是' : undefined,
    设备类型: device.type,
  };
  return (Object.keys(filters) as FilterGroup[]).every(group => {
    const selected = filters[group];
    return !selected?.length || selected.some(option => option === values[group]);
  });
}

function DeviceThumbnail({device}: {device: Device}) {
  return device.type.includes('挖') ? <img className="device-thumbnail" src={excavator} alt=""/>
    : <div className="device-thumbnail">{device.brand || 'SANY'}</div>;
}

function matchesStatus(device: Device, status: typeof statuses[number]) {
  if (status === '全部') return true;
  if (status === '未审核') return device.status === 'pending';
  return device.status !== 'pending' && device.online === (status === '在线');
}

function Devices(){
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const id = params.get('device');
  const view = params.get('view') || (id ? '详情' : '');
  const [devices,setDevices] = useState(() => sharedRead<Device[]>('ms_devices', []));
  const [query,setQuery] = useState('');
  const [status,setStatus] = useState<typeof statuses[number]>('全部');
  const [filters,setFilters] = useState<Filters>({});
  const [draftFilters,setDraftFilters] = useState<Filters>({});
  const [sheet,setSheet] = useState('');
  const [value,setValue] = useState('');
  const [feedback,setFeedback] = useState('');
  const [batch,setBatch] = useState(false);
  const [menu,setMenu] = useState(() => sharedRead('ms_device_menu', [...shortcuts,...moreActions]));
  const [draftMenu,setDraftMenu] = useState(menu);
  const [cardMenu,setCardMenu] = useState('');
  const [activityExpanded,setActivityExpanded] = useState(false);
  const [fuelSampleIndex,setFuelSampleIndex] = useState<number>();
  const selected = devices.find(device => device.id === id);
  const [reportDate] = useState(() => new Date());
  const records = selected?.readings || (selected?.id === reportDemoDevice ? demoDeviceReadings(reportDate)
    : selected?.updated ? [{date:selected.updated.slice(0,10),
      hours:selected.dailyHours,fuel:selected.fuelUsed,levels:selected.fuelLevelSamples}] : []);
  const list = devices.filter(device => matchesStatus(device,status)
    && matchesFilters(device,filters)
    && [device.id,device.alias,device.type].some(text => text?.toLowerCase().includes(query.trim().toLowerCase())));

  function open(next: string, device = id) {
    setSheet('');
    setActivityExpanded(false);
    setFuelSampleIndex(undefined);
    setFeedback('');
    setValue('');
    navigate(withQuery(PATHS.devices, {...(device ? {device} : {}), ...(next ? {view: next} : {})}));
  }

  function edit(field: string) {
    setValue((field === '设备昵称' ? selected?.alias : selected?.plate) || '');
    setFeedback('');
    setSheet(field);
  }

  function saveEdit(event: FormEvent) {
    event.preventDefault();
    const next = devices.map(device => device.id === id
      ? {...device,[sheet === '设备昵称' ? 'alias' : 'plate']:value.trim()}
      : device);
    try {
      sharedWrite('ms_devices',next);
      setDevices(next);
      setSheet('');
    } catch {
      setFeedback('保存失败，请重试');
    }
  }

  function bind(event: FormEvent) {
    event.preventDefault();
    setFeedback('');
    try {
      const result = sharedAction('binding.submit',{device:value.trim()}) as {id?: string};
      if (!result.id) throw new Error('请启动 APP 本地模拟服务');
      setValue('');
      setFeedback('绑定申请已提交');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : '绑定失败');
    }
  }

  function moveMenu(from: number, to: number) {
    if (to < 0 || to >= draftMenu.length || from < 0 || from >= draftMenu.length) return;
    const next = [...draftMenu];
    const [item] = next.splice(from,1);
    next.splice(to,0,item);
    setDraftMenu(next);
  }

  function back() {
    if (view === '操作行为分析' || view === '油耗分析') open('数据分析');
    else if (view === '菜单排序' || (selected && menu.slice(3).includes(view))) open('更多操作');
    else if (selected && view !== '详情') open('详情');
    else open('',null);
  }

  const fuelSamples = selected?.fuelLevelSamples || [];
  const fuelScale = Math.max(100, ...fuelSamples.map(sample => sample.liters));
  const activity = selected?.activity || [];
  const fuelSample = fuelSampleIndex === undefined ? undefined : fuelSamples[fuelSampleIndex];

  const actionGrid = (items: string[]) => <div className="devices-grid">{items.map(item =>
    <button key={item} onClick={() => open(item)}>{item}</button>)}</div>;
  const binding = ['三一设备绑定','第三方设备绑定'].includes(view);

  return <>
    <StatusBar signal="bars" network="wifi" battery={54}><span className="devices-island" aria-hidden="true"/></StatusBar>
    <header className="devices-header" data-subpage={Boolean(view)} data-view={view}>
      {view ? <>
        <button aria-label="返回" onClick={back}>‹</button>
        <h1>{view === '三一设备绑定' ? '设备绑定' : view === '详情' || dataViews.includes(view) ? selected?.id || view : view}</h1>
        {view === '更多操作' && <button aria-label="菜单排序" onClick={() => {
          setDraftMenu(menu);
          open('菜单排序');
        }}>⚙</button>}
        {['数据报表','数据分析'].includes(view) && <button aria-label="说明" onClick={() => setSheet(view+'说明')}>ⓘ</button>}
        {view === '详情' && selected && <button onClick={() => setSheet('地图图层')}>图层</button>}
      </> : <>
        <button onClick={() => setSheet('设备绑定')}>＋ 绑定设备</button>
        <h1 className="devices-sr">设备</h1>
        <button className="devices-icon" aria-label="设备地图" onClick={() => open('设备地图',null)}>▣</button>
      </>}
    </header>

    <main className="devices-content" data-view={view}>
      {!view && <>
        <div className="devices-chips" aria-label="设备状态">{statuses.map(item =>
          <button key={item} aria-pressed={item === status} onClick={() => setStatus(item)}>
            {item} ({devices.filter(device => matchesStatus(device,item)).length})
          </button>)}</div>
        <div className="devices-search">
          <span className="devices-search-icon" aria-hidden="true">⌕</span>
          <input aria-label="搜索设备" placeholder="搜索" value={query} onChange={event => setQuery(event.target.value)}/>
          {query && <button onClick={() => setQuery('')}>清除</button>}
          <button aria-label="筛选" aria-pressed={Object.values(filters).some(options => options.length > 0)}
            onClick={() => {setDraftFilters(filters);setSheet('筛选');}}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path fill="currentColor" d="M1 2h14L10 8v5l-4 2V8z"/></svg>
          </button>
        </div>
        {list.map(device => <article className="device-card devices-row" key={device.id}>
          <button className="device-link" onClick={() => open('详情',device.id)}>
            <DeviceThumbnail device={device}/>
            <div><h2>{device.alias || device.type}</h2><p>{device.id}</p>
              <small className="devices-state" data-online={device.online}>{device.status === 'pending' ? '未审核' : device.running || (device.online ? '在线' : '离线')}</small>
            </div>
          </button>
          <button aria-label={cardMenu === device.id ? '收起设备操作' : '展开设备操作'} aria-expanded={cardMenu === device.id}
            onClick={() => setCardMenu(cardMenu === device.id ? '' : device.id)}>‹</button>
          {cardMenu === device.id && <button onClick={() => open('更多操作',device.id)}>更多操作</button>}
        </article>)}
        {!list.length && <p className="devices-empty">{devices.length ? '未找到匹配的设备' : '暂无绑定设备'}</p>}
      </>}
      {view === '设备地图' && <>
        <div className="devices-map">设备地图</div>
        {list.map(device => <button className="devices-list-item" key={device.id} onClick={() => open('详情',device.id)}>
          {device.alias || device.type} · {device.id}
        </button>)}
      </>}
      {id && !selected && <p className="devices-empty">设备不存在或当前账号无权访问</p>}
      {view === '详情' && selected && <>
        <div className="devices-map"><button onClick={() => setSheet('设备位置')}>{selected.id}</button></div>
        <article className="device-card devices-identity">
          <DeviceThumbnail device={selected}/>
          <h2>{selected.id} <small>{selected.online ? '在线' : '离线'}</small>
            <button aria-label="刷新设备" onClick={() => {
              setDevices(sharedRead('ms_devices',devices));
              setFeedback('已读取设备状态');
            }}>⟳</button>
          </h2>
          <button className="devices-list-item" onClick={() => edit('设备昵称')}>设备昵称 {selected.alias} ✎</button>
          <button className="devices-list-item" onClick={() => edit('车牌号')}>车牌号 {selected.plate} ✎</button>
          <p className="devices-report-time">◷ {selected.reportedAt || selected.updated || '暂无上报时间'}</p>
          <button className="devices-list-item devices-address" onClick={() => setSheet('设备位置')}>⌖ {selected.address || '设备位置'} <span>➤</span></button>
        </article>
        {actionGrid([...menu.slice(0,3),'更多操作'])}
        <article className="device-card devices-conditions"><h2>实时工况</h2>
          <p>{selected.reportedAt || selected.updated || '暂无上报时间'}</p>
          <dl>{[
            ['发动机转速',selected.rpm,'rpm'], ['油位',selected.fuel,'%'],
            ['档位',selected.gear,''], ['冷却水温',selected.coolant,'℃'],
          ].map(([label,reading,unit]) => <div key={label}><dt>{reading == null ? '—' : reading}<small>{unit}</small></dt><dd>{label}</dd></div>)}</dl>
        </article>
        <article className="device-card"><h2>工时数据 <button onClick={() => setSheet('工时说明')}>ⓘ</button></h2>
          <div className="devices-hours"><strong>{selected.dailyHours ?? '—'} h<small>当日总工时</small></strong></div>
          <div className="devices-hours-axis" aria-hidden="true">{Array.from({length:12},(_,index) => <span key={index}>{index*2}</span>)}</div>
        </article>
        <article className="device-card devices-detail-section">
          <h2>油耗数据</h2>
          {selected.fuelUsed == null ? <span className="devices-unsupported">不支持上报</span>
            : <strong>{selected.fuelUsed} L</strong>}
        </article>
        <article className="device-card devices-detail-section">
          <h2>油位曲线</h2>
          <div className="devices-fuel-chart">
            <p>油位/L</p>
            <div className="devices-fuel-plot">
              <div className="devices-fuel-scale" aria-hidden="true">
                {Array.from({length:6},(_,index) => <span key={index}>{Math.round(fuelScale*(5-index)/5)}</span>)}
              </div>
              <div className="devices-fuel-bars">
                {fuelSamples.map((sample,index) => <button key={index} aria-pressed={fuelSampleIndex === index}
                  aria-label={sample.time+' 油位 '+sample.liters+' 升'}
                  style={{height:Math.max(0,sample.liters/fuelScale*100)+'%'}}
                  onClick={() => setFuelSampleIndex(fuelSampleIndex === index ? undefined : index)}/>)}
                {!fuelSamples.length && <span>暂无油位数据</span>}
              </div>
            </div>
            <div className="devices-hours-axis" aria-hidden="true">
              {Array.from({length:7},(_,index) => <span key={index}>{String(index*4).padStart(2,'0')}:00</span>)}
            </div>
            {fuelSample && <p role="status">{fuelSample.time} · {fuelSample.liters} L</p>}
          </div>
        </article>
        <article className="device-card devices-detail-section">
          <h2>累计数据</h2>
          <div className="devices-total-reading">
            <div><strong>{selected.hours ?? '—'} <small>h</small></strong><p>累计工时</p></div>
            <div><strong>{selected.totalFuelUsed == null ? '不支持上报' : selected.totalFuelUsed + ' L'}</strong><p>累计油耗</p></div>
          </div>
        </article>
        <article className="device-card devices-detail-section">
          <h2>设备动态</h2>
          <ol className="devices-activity">
            {activity.slice(0,activityExpanded ? undefined : 4).map((event,index) =>
              <li key={index}><span className="devices-state" data-online={event.running}>{event.running ? '设备开机' : '设备关机'}</span><time>{event.time}</time></li>)}
          </ol>
          {!activity.length && <p>暂无设备动态</p>}
          {activity.length > 4 && <button className="devices-expand" aria-expanded={activityExpanded}
            onClick={() => setActivityExpanded(!activityExpanded)}>{activityExpanded ? '收起 ⌃' : '展开 ⌄'}</button>}
        </article>
        <article className="device-card devices-detail-section">
          <header><h2>设备保养</h2><button onClick={() => open('保养详情')}>保养详情 ›</button></header>
          <p>{selected.maintenance?.length ? '最近保养 '+selected.maintenance[0].date : '暂未获取工况数据'}</p>
        </article>
      </>}
      {view === '更多操作' && selected && actionGrid(menu.slice(3))}
      {view === '菜单排序' && selected && <>
        <p>拖拽以重新对按钮排序</p>
        {draftMenu.map((item,index) => <div className="devices-sort" key={item} draggable
          onDragStart={event => event.dataTransfer.setData('text/plain',String(index))}
          onDragOver={event => event.preventDefault()}
          onDrop={event => {event.preventDefault();const from=event.dataTransfer.getData('text/plain');if (/^\d+$/.test(from)) moveMenu(Number(from),index);}}>
          {index === 0 && <h2>显示在设备详情页中</h2>}
          {index === 3 && <h2>在更多操作中</h2>}
          <span>{item}</span>
          <button aria-label={item+'上移'} disabled={index === 0} onClick={() => moveMenu(index,index-1)}>↑</button>
          <button aria-label={item+'下移'} disabled={index === draftMenu.length-1} onClick={() => moveMenu(index,index+1)}>↓</button>
        </div>)}
        <div className="devices-buttons">
          <button onClick={() => open('更多操作')}>取消</button>
          <button onClick={() => {
            try {sharedWrite('ms_device_menu',draftMenu);setMenu(draftMenu);open('更多操作');}
            catch {setFeedback('菜单保存失败，请重试');}
          }}>保存</button>
        </div>
      </>}
      {view === '保养详情' && selected && <>
        {selected.maintenance?.map(record => <article className="device-card" key={record.id}>
          <h2>{record.date}</h2><p>保养工时 {record.hours} h</p>{record.person && <p>保养人 {record.person}</p>}
        </article>)}
        {!selected.maintenance?.length && <p className="devices-empty">暂无保养记录</p>}
      </>}
      {selected && dataViews.includes(view) && <DeviceData key={selected.id+view} view={view}
        initialDate={reportDate}
        records={records}
        onOpen={open}/>}
      {selected && moreActions.includes(view) &&
        <article className="device-card"><h2>{selected.id}</h2>
          {view === '概况' ? <dl><dt>设备类型</dt><dd>{selected.type}</dd><dt>品牌</dt><dd>{selected.brand || '—'}</dd>
            <dt>所属组织</dt><dd>{selected.organization || '未分配'}</dd><dt>关联项目</dt><dd>{selected.project || '未分配'}</dd></dl>
            : <p>该设备暂无{view}数据</p>}
        </article>}
      {binding && <>
        {view === '三一设备绑定' && <div className="devices-chips">
          <button aria-pressed={!batch} onClick={() => {setBatch(false);setFeedback('');}}>单台绑定</button>
          <button aria-pressed={batch} onClick={() => {setBatch(true);setFeedback('');}}>批量绑定</button>
        </div>}
        {view === '三一设备绑定' && batch ? <p className="devices-empty">批量绑定需要已认证的客户编码</p> :
          <form onSubmit={bind}>
            <div className="devices-search">
              <input aria-label="设备编号" placeholder="请填写编码或扫码绑定" required maxLength={100} value={value} onChange={event => setValue(event.target.value)}/>
              <button type="button" onClick={() => setSheet('扫码绑定')}>扫码</button>
            </div>
            <button className="devices-primary">绑定设备</button>
            <article className="device-card devices-binding-help"><h2>ⓘ 如何获取设备编号？</h2>
              <p>设备编号位于设备铭牌上。铭牌一般位于驾驶室内部、整车后部、驾驶室的车门或覆盖件顶板上。</p>
              <p>不同主机铭牌的具体位置有所不同。如您无法找到铭牌，请参考操作手册或咨询专业人员。</p>
            </article>
          </form>}
      </>}
      {!sheet && feedback && <p role="status">{feedback}</p>}
    </main>

    {sheet && <div className="devices-overlay" onClick={() => setSheet('')}>
      <section role="dialog" aria-modal="true" aria-label={sheet} className="devices-sheet" data-sheet={sheet} onClick={event => event.stopPropagation()}>
        <header><h2>{sheet}</h2><button aria-label="关闭" onClick={() => setSheet('')}>×</button></header>
        {sheet === '设备绑定' && ['三一设备绑定','第三方设备绑定'].map(item =>
          <button className="devices-list-item" key={item} onClick={() => {setBatch(false);open(item,null);}}>{item}</button>)}
        {sheet === '筛选' && <>
          {(Object.keys(filterGroups) as FilterGroup[]).map(group => <fieldset key={group}>
            <legend>{group}</legend>
            <div className="devices-filter-options">{filterGroups[group].map(option => {
              const current = draftFilters[group] || [];
              const active = current.includes(option);
              return <button key={option} aria-pressed={active} onClick={() => setDraftFilters({
                ...draftFilters,[group]:active ? current.filter(value => value !== option) : [...current,option],
              })}>{option}</button>;
            })}</div>
          </fieldset>)}
          <div className="devices-buttons"><button onClick={() => setDraftFilters({})}>重置</button>
            <button onClick={() => {setFilters(draftFilters);setSheet('');}}>保存</button></div>
        </>}
        {['设备昵称','车牌号'].includes(sheet) && <form onSubmit={saveEdit}>
          <input aria-label={sheet} value={value} maxLength={50} onChange={event => setValue(event.target.value)}/>
          <button className="devices-primary">保存</button>
        </form>}
        {sheet === '扫码绑定' && <p>原型中可手动输入设备编号。</p>}
        {sheet === '设备位置' && <p>{selected?.address || '暂无位置数据'}</p>}
        {sheet === '地图图层' && <p>地图图层需要地图服务。</p>}
        {sheet === '数据报表说明' && <p>日报、周报和月报按设备所在地的上报日期统计。</p>}
        {sheet === '数据分析说明' && <p>操作行为和油耗分析使用近7日已上报的数据。</p>}
        {sheet === '工时说明' && <p>累计工时为设备已上报的运行时长。</p>}
        {feedback && <p role="status">{feedback}</p>}
      </section>
    </div>}
  </>;
}

export default function DevicesPage(){
  return <DeviceFrame className="pg-devices kit"><Devices/></DeviceFrame>;
}
