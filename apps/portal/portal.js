const apps={app:{label:'APP 端',port:5181,directory:'/'},pc:{label:'PC 端',port:5182,directory:'/scenes'},admin:{label:'后管端',port:5183,directory:'/directory'}};
const frames=new Map();
let view='all';
for(const [key,app] of Object.entries(apps)){
 const section=document.createElement('section');section.className='frame '+key;section.dataset.app=key;
 const toolbar=document.createElement('div');toolbar.className='frame-toolbar';
 const title=document.createElement('h2');title.textContent=app.label;
 const directory=document.createElement('button');directory.textContent='场景目录';
 const frame=document.createElement('iframe');frame.title=app.label+'原型';frame.src=`http://127.0.0.1:${app.port}/`;frame.dataset.currentUrl=frame.src;
 directory.onclick=()=>{frame.src=`http://127.0.0.1:${app.port}/#${app.directory}`;frame.dataset.currentUrl=frame.src;};
 toolbar.append(title,directory);section.append(toolbar,frame);document.querySelector('#frames').append(section);frames.set(key,{section,frame});
}
function syncAppDisplay(){const {frame}=frames.get('app');frame.contentWindow?.postMessage({type:'sanvist:prototype-ui',hidden:view!=='app'},'http://127.0.0.1:5181');}
frames.get('app').frame.addEventListener('load',syncAppDisplay);
window.addEventListener('message',event=>{if(event.origin==='http://127.0.0.1:5181'&&event.source===frames.get('app').frame.contentWindow&&event.data?.type==='sanvist:prototype-ui-request')syncAppDisplay();});
function show(next){view=apps[next]?next:'all';document.querySelector('#frames').className=view==='all'?'all':`single-view ${view}`;for(const [key,{section}]of frames)section.hidden=view!=='all'&&view!==key;for(const button of document.querySelectorAll('[data-view]'))button.classList.toggle('active',button.dataset.view===view);syncAppDisplay();}
for(const button of document.querySelectorAll('[data-view]'))button.onclick=()=>show(button.dataset.view);
window.addEventListener('message',event=>{for(const [key,{frame}]of frames){const origin=`http://127.0.0.1:${apps[key].port}`;if(event.source!==frame.contentWindow||event.origin!==origin||event.data?.type!=='sanvist:location')continue;try{if(new URL(event.data.url).origin===origin)frame.dataset.currentUrl=event.data.url;}catch{}}});
document.querySelector('#independent').onclick=()=>{for(const [key,{frame}]of frames)if(view==='all'||view===key)window.open(frame.dataset.currentUrl,'_blank','noopener');};
show(new URLSearchParams(location.search).get('view')||'all');
