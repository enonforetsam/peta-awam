let current=null;
let preference='3d';
const words=[
  {all:'Dua bandar',flat:'Peta 2D',world:'Peta 3D',help:'Seret untuk memutar · Cubit atau skrol untuk zum',in:'Zum masuk',out:'Zum keluar',left:'Putar ke kiri',right:'Putar ke kanan',loading:'Memuatkan landskap 3D…',error:'Paparan 2D tersedia. Peta 3D gagal dimuatkan.'},
  {all:'Both cities',flat:'2D map',world:'3D map',help:'Drag to rotate · Pinch or scroll to zoom',in:'Zoom in',out:'Zoom out',left:'Rotate left',right:'Rotate right',loading:'Loading 3D landscape…',error:'The 2D map is available. The 3D view could not load.'}
];
function node(type,cls){const e=document.createElement(type);e.className=cls;return e;}
function button(parent,action,onClick){
  const b=node('button','world-button');b.type='button';b.dataset.action=action;b.onclick=onClick;parent.append(b);return b;
}
export function closeWorld(){
  if(current){current.closed=true;current.scene?.dispose();current=null;}
}
export function attachWorld(host,options){
  if(!current){
    const root=node('section','world-widget'),bar=node('div','world-bar'),choices=node('div','world-choices'),tools=node('div','world-tools');
    const frame=node('div','world-frame'),status=node('p','world-status'),help=node('p','world-help');
    status.setAttribute('role','status');bar.append(choices,tools);root.append(bar,frame,status,help);
    const state={root,frame,help,choices,tools,status,buttons:{},mode:preference,scene:null,pending:false,closed:false,failed:false,options};
    current=state;
    function refresh(){
      const {lang,results,requestedCity,onMode}=state.options,c=words[lang],flat=state.mode==='2d';
      const towns=new Set(results.map(item=>item.hq.city));
      const selected=towns.size===1?[...towns][0]:(requestedCity||'all');
      state.root.dataset.mode=state.mode;
      state.buttons.switch.textContent=flat?c.world:c.flat;state.buttons.switch.title=flat?c.world:c.flat;
      for(const [key,text] of [['all',c.all],['kl','Kuala Lumpur'],['putrajaya','Putrajaya']]){
        const b=state.buttons[key];b.textContent=text;b.disabled=key!=='all'&&!towns.has(key);b.setAttribute('aria-pressed',String(key===selected));
      }
      for(const [key,glyph] of [['left','↶'],['right','↷'],['out','−'],['in','+']]){
        const b=state.buttons[key];b.textContent=glyph;b.title=c[key];b.setAttribute('aria-label',c[key]);
      }
      state.frame.hidden=flat;state.choices.hidden=flat;
      state.help.textContent=c.help;state.help.hidden=flat;
      state.status.textContent=state.failed?c.error:state.pending?c.loading:'';
      state.status.hidden=!state.status.textContent;
      for(const key of ['left','right','in','out'])state.buttons[key].hidden=flat;
      onMode(!flat);
    }
    function fail(){
      if(state.closed)return;
      state.scene?.dispose();state.scene=null;
      state.failed=true;state.pending=false;state.mode='2d';refresh();
    }
    async function launch(){
      if(state.pending||state.scene||state.mode==='2d')return;
      state.pending=true;state.failed=false;refresh();
      try{
        const {createScene}=await import('./scene.js');
        if(state.closed)return;
        if(state.mode==='2d'){state.pending=false;refresh();return;}
        state.scene=createScene(frame,state.options.allSites,state.options.portfolioLabel,fail);
        state.scene.update(state.options.results.map(i=>i.id),state.options.lang,state.options.requestedCity);
        await state.scene.ready;
        if(!state.closed){state.pending=false;refresh();}
      }catch{fail();}
    }
    for(const key of ['all','kl','putrajaya'])state.buttons[key]=button(choices,key,()=>{
      const city=key==='all'?null:key;state.options.requestedCity=city;state.options.choose(city);
      state.scene?.center(key);refresh();
    });
    for(const key of ['left','right','out','in'])state.buttons[key]=button(tools,key,()=>state.scene?.transform(key));
    state.buttons.switch=button(tools,'switch',()=>{
      state.mode=state.mode==='2d'?'3d':'2d';preference=state.mode;state.failed=false;
      refresh();state.scene?.setActive(state.mode==='3d');launch();
    });
    state.refresh=refresh;state.launch=launch;
  }
  const state=current;state.options=options;host.prepend(state.root);state.refresh();
  state.scene?.update(options.results.map(i=>i.id),options.lang,options.requestedCity);state.launch();
}
