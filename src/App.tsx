import { useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertTriangle, BarChart3, Bell, BrainCircuit, CalendarDays, Check,
  ChevronDown, ChevronRight, CircleHelp, Clock3, Database, Gauge, Info, Layers3,
  LineChart, ListFilter, Menu, Minus, Plus, Search, Settings2, ShieldCheck, Sparkles,
  Target, TrendingUp, Trophy, Wifi, X, Zap
} from 'lucide-react';
import { allSelections, matches } from './data/demo';
import { matchIntelligence, weightedFormScore } from './data/intelligence';
import { expectedValue, fairOdds, formatPct, impliedProbability, pairCorrelation, simulateCombined } from './lib/model';
import { LiveDashboard } from './LiveDashboard';
import type { LiveDashboardData, Market, Match, Selection } from './types';

type View = 'Panel' | 'Partidos' | 'Rendimiento' | 'Laboratorio';

const nav: {label: View; icon: typeof Activity}[] = [
  {label:'Panel', icon:Activity}, {label:'Partidos', icon:CalendarDays},
  {label:'Rendimiento', icon:LineChart}, {label:'Laboratorio', icon:BrainCircuit},
];
const marketIcons: Record<Market, string> = {Goles:'⚽', Córners:'◩', Tarjetas:'▰', Remates:'◎', Resultado:'✓'};

function TeamBadge({code, color}:{code:string;color:string}) {
  const darkText = ['#f4f5f7','#eeeeee'].includes(color);
  return <span className="team-badge" style={{background:color,color:darkText?'#111820':'#fff'}}>{code.slice(0,2)}</span>;
}

function Sparkline({values, positive=true}:{values:number[];positive?:boolean}) {
  const max = Math.max(...values), min = Math.min(...values), range = Math.max(1,max-min);
  const points = values.map((v,i) => `${i*(84/(values.length-1))},${26-((v-min)/range)*22}`).join(' ');
  return <svg className="sparkline" viewBox="0 0 84 30" role="img" aria-label="Tendencia reciente">
    <polyline fill="none" stroke={positive?'#35d899':'#ff796f'} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={points}/>
  </svg>;
}

function ProbabilityRing({value, size=64}:{value:number;size?:number}) {
  const radius=26, circumference=2*Math.PI*radius, offset=circumference*(1-value);
  return <div className="prob-ring" style={{width:size,height:size}}>
    <svg viewBox="0 0 64 64"><circle className="ring-bg" cx="32" cy="32" r={radius}/><circle className="ring-value" cx="32" cy="32" r={radius} strokeDasharray={circumference} strokeDashoffset={offset}/></svg>
    <strong>{formatPct(value)}</strong>
  </div>;
}

function ModelBadge({confidence}:{confidence:Selection['confidence']}) {
  return <span className={`confidence ${confidence.toLowerCase()}`}>{confidence === 'Alta' && <ShieldCheck size={12}/>} {confidence}</span>;
}

function SelectionRow({selection, selected, onToggle, onExplain}:{selection:Selection;selected:boolean;onToggle:()=>void;onExplain:()=>void}) {
  const ev=expectedValue(selection.probability,selection.odds);
  return <div className={`selection-row ${selected?'selected':''}`}>
    <button className="selection-main" onClick={onExplain} aria-label={`Ver análisis de ${selection.label}`}>
      <span className="market-symbol">{marketIcons[selection.market]}</span>
      <span className="selection-copy"><span>{selection.label}</span><small>{selection.market} · {selection.sampleSize} partidos</small></span>
      <Sparkline values={selection.trend}/>
      <span className="metric-cell"><strong>{formatPct(selection.probability)}</strong><small>prob.</small></span>
      <span className="metric-cell odds"><strong>{selection.odds.toFixed(2)}</strong><small>cuota</small></span>
      <span className="metric-cell edge"><strong>+{formatPct(ev,1)}</strong><small>valor</small></span>
    </button>
    <button className={`add-button ${selected?'added':''}`} onClick={onToggle} aria-label={selected?'Quitar de combinada':'Agregar a combinada'}>{selected?<Check size={17}/>:<Plus size={17}/>}</button>
  </div>;
}

function MatchCard({match, selectedIds, onToggle, onExplain}:{match:Match;selectedIds:Set<string>;onToggle:(s:Selection)=>void;onExplain:(s:Selection)=>void}) {
  const [expanded,setExpanded]=useState(false);
  const displayed=expanded?match.selections:match.selections.slice(0,2);
  return <article className="match-card">
    <div className="match-topline"><span>{match.flag} {match.league}</span><span><Clock3 size={13}/> {match.minuteLabel}, {match.kickoff}</span><span className="quality-dot"><i/> Datos {match.dataQuality}%</span></div>
    <div className="match-summary">
      <div className="teams">
        <div><TeamBadge code={match.homeCode} color={match.homeColor}/><strong>{match.home}</strong></div>
        <span className="versus">VS</span>
        <div><TeamBadge code={match.awayCode} color={match.awayColor}/><strong>{match.away}</strong></div>
      </div>
      <div className="outcome-model" aria-label="Probabilidades de resultado">
        <div><small>1</small><strong>{formatPct(match.modelHome)}</strong></div><div><small>X</small><strong>{formatPct(match.modelDraw)}</strong></div><div><small>2</small><strong>{formatPct(match.modelAway)}</strong></div>
      </div>
      <div className="mini-info"><span>{match.lineupStatus}</span><small>{match.weather}</small></div>
    </div>
    <div className="selection-head"><span>Oportunidades del modelo</span><span>Forma</span><span>Prob.</span><span>Cuota</span><span>Valor</span><i/></div>
    <div>{displayed.map(s=><SelectionRow key={s.id} selection={s} selected={selectedIds.has(s.id)} onToggle={()=>onToggle(s)} onExplain={()=>onExplain(s)}/>)}</div>
    {match.selections.length>2 && <button className="expand-button" onClick={()=>setExpanded(!expanded)}>{expanded?'Mostrar menos':`Ver ${match.selections.length-2} análisis más`} <ChevronDown size={15} className={expanded?'rotated':''}/></button>}
  </article>;
}

function EmptyBuilder() {
  return <div className="empty-builder"><div className="empty-graphic"><Layers3 size={30}/><i/><i/></div><h3>Construye tu análisis</h3><p>Agrega mercados para calcular su probabilidad conjunta y detectar correlaciones.</p><div className="empty-tip"><Sparkles size={16}/><span>El motor simula el partido completo, no multiplica probabilidades ciegamente.</span></div></div>;
}

function Builder({selections,onRemove,onClear}:{selections:Selection[];onRemove:(id:string)=>void;onClear:()=>void}) {
  const simulation=useMemo(()=>simulateCombined(selections),[selections]);
  const [saved,setSaved]=useState(false);
  const saveAnalysis=()=>{
    localStorage.setItem('nexobet:saved-analysis',JSON.stringify({savedAt:new Date().toISOString(),selectionIds:selections.map(s=>s.id),simulation}));
    setSaved(true);
    window.setTimeout(()=>setSaved(false),2400);
  };
  return <aside className="builder-panel">
    <div className="builder-header"><div><span className="eyebrow">SIMULADOR</span><h2>Mi combinada <b>{selections.length}</b></h2></div>{selections.length>0&&<button onClick={onClear}>Limpiar</button>}</div>
    {!selections.length?<EmptyBuilder/>:<>
      <div className="builder-selections">{selections.map((s,index)=><div className="builder-pick" key={s.id}>
        <span className="pick-index">{index+1}</span><div><strong>{s.shortLabel}</strong><small>{matches.find(m=>m.id===s.matchId)?.home} – {matches.find(m=>m.id===s.matchId)?.away}</small></div><span>{s.odds.toFixed(2)}</span><button onClick={()=>onRemove(s.id)}><X size={14}/></button>
      </div>)}</div>
      <div className="simulation-card">
        <div className="sim-head"><span><Zap size={15}/> Monte Carlo</span><small>{simulation.simulations.toLocaleString('es-ES')} escenarios</small></div>
        <div className="sim-primary"><ProbabilityRing value={simulation.probability} size={76}/><div><small>Probabilidad conjunta</small><strong>Cuota justa {simulation.fairOdds.toFixed(2)}</strong><span className={`risk ${simulation.risk.toLowerCase()}`}>Riesgo {simulation.risk.toLowerCase()}</span></div></div>
        <div className="sim-grid"><div><small>Cuota combinada</small><strong>{simulation.offeredOdds.toFixed(2)}</strong></div><div><small>Valor teórico</small><strong className={simulation.expectedValue>=0?'green':'red'}>{simulation.expectedValue>=0?'+':''}{formatPct(simulation.expectedValue,1)}</strong></div></div>
        {selections.length>1&&!simulation.blocked&&<div className="correlation-note"><Info size={15}/><span>Correlación más fuerte: <b>{simulation.strongestCorrelation>=0?'positiva':'negativa'} {Math.abs(simulation.strongestCorrelation).toFixed(2)}</b>. La estimación independiente sería {formatPct(simulation.independentProbability,1)}.</span></div>}
        {simulation.warnings.map(warning=><div className="correlation-note warning" key={warning}><AlertTriangle size={15}/><span>{warning}</span></div>)}
      </div>
      <div className="builder-warning"><AlertTriangle size={15}/><span>Estimación experimental. No garantiza resultados ni beneficios. Verifica siempre la cuota final.</span></div>
      <button className="primary-button" onClick={saveAnalysis} disabled={simulation.blocked}><Target size={17}/> {saved?'Análisis guardado':'Guardar en este dispositivo'}</button>
      <span className="save-status" aria-live="polite">{saved?'Guardado localmente; no se sincroniza con una cuenta.':''}</span>
    </>}
  </aside>;
}

function DetailModal({selection,onClose,onAdd,selected}:{selection:Selection;onClose:()=>void;onAdd:()=>void;selected:boolean}) {
  const match=matches.find(m=>m.id===selection.matchId)!;
  const intelligence=matchIntelligence[match.id];
  const [tab,setTab]=useState<'Resumen'|'Forma (5)'|'Jugadores'>('Resumen');
  const ev=expectedValue(selection.probability,selection.odds);
  useEffect(()=>{
    const closeOnEscape=(event:KeyboardEvent)=>event.key==='Escape'&&onClose();
    document.addEventListener('keydown',closeOnEscape);
    return ()=>document.removeEventListener('keydown',closeOnEscape);
  },[onClose]);
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}>
    <section className="detail-modal" role="dialog" aria-modal="true" aria-labelledby="analysis-title">
      <button className="modal-close" onClick={onClose} aria-label="Cerrar detalle"><X/></button>
      <div className="detail-title"><div><span className="eyebrow">{match.flag} {match.league} · {match.minuteLabel} {match.kickoff}</span><h2 id="analysis-title">{selection.label}</h2><p>{match.home} vs {match.away}</p></div><ProbabilityRing value={selection.probability} size={90}/></div>
      <div className="detail-tabs">{(['Resumen','Forma (5)','Jugadores'] as const).map(item=><button key={item} className={tab===item?'active':''} onClick={()=>setTab(item)}>{item}{item==='Jugadores'&&<b>{intelligence.players.length}</b>}</button>)}</div>
      {tab==='Resumen'&&<><div className="detail-metrics"><div><small>Cuota justa</small><strong>{fairOdds(selection.probability).toFixed(2)}</strong></div><div><small>Mejor cuota demo</small><strong>{selection.odds.toFixed(2)}</strong></div><div><small>Prob. implícita bruta</small><strong>{formatPct(impliedProbability(selection.odds),1)}</strong></div><div><small>Valor teórico</small><strong className={ev>=0?'green':'red'}>{ev>=0?'+':''}{formatPct(ev,1)}</strong></div></div>
      <p className="margin-note"><Info size={14}/> El dataset demo no incluye el libro completo de cuotas; por eso se muestra probabilidad implícita bruta y no una cifra sin margen inventada.</p>
      <div className="model-explanation">
        <div><h3><TrendingUp size={17}/> Qué favorece la selección</h3>{selection.rationale.map(x=><p key={x}><Check size={14}/>{x}</p>)}</div>
        <div><h3><AlertTriangle size={17}/> Incertidumbres</h3>{selection.cautions.map(x=><p key={x}><Minus size={14}/>{x}</p>)}<p><Minus size={14}/>Volatilidad del mercado: {selection.volatility}/100</p></div>
      </div></>}
      {tab==='Forma (5)'&&<div className="form-analysis">
        <div className="tactical-note"><BrainCircuit size={17}/><div><strong>Lectura táctica</strong><p>{intelligence.tacticalNote}</p></div></div>
        {([[match.home,intelligence.homeForm],[match.away,intelligence.awayForm]] as const).map(([team,recent])=><div className="team-form" key={team}><div className="team-form-head"><div><strong>{team}</strong><small>Rendimiento ponderado por actualidad y fuerza del rival</small></div><span>{weightedFormScore([...recent])}/100</span></div><div className="recent-grid">{recent.map((game,index)=><div className="recent-game" key={index}><span className={`result ${game.result.toLowerCase()}`}>{game.result}</span><div><strong>{game.score}</strong><small>{game.venue} · {game.opponent}</small></div><div><small>xG</small><strong>{game.xg[0]}–{game.xg[1]}</strong></div><div><small>Rem.</small><strong>{game.shots}</strong></div><div><small>Cór.</small><strong>{game.corners}</strong></div></div>)}</div></div>)}
      </div>}
      {tab==='Jugadores'&&<div className="players-analysis"><div className="players-intro"><Info size={15}/><span>El impacto combina los últimos cinco partidos, rendimiento por 90 minutos, rival, posición, probabilidad de titularidad y minutos esperados.</span></div><div className="player-grid">{intelligence.players.map(player=><article className="player-card" key={player.name}><div className="player-head"><span className="player-avatar">{player.name.split(' ').map(x=>x[0]).join('')}</span><div><strong>{player.name}</strong><small>{player.teamCode} · {player.position}</small></div><b>{player.impact.toFixed(1)}</b></div><span className={`player-status ${player.status==='En duda'?'doubt':''}`}>{player.status} · {formatPct(player.startProbability)}</span><div className="player-stats"><div><small>Rating 5</small><strong>{player.rating5.toFixed(1)}</strong></div><div><small>G+A</small><strong>{player.goals5+player.assists5}</strong></div><div><small>A puerta/90</small><strong>{player.shotsOnTarget90.toFixed(1)}</strong></div><div><small>Min. esp.</small><strong>{player.expectedMinutes}</strong></div></div><p>{player.note}</p></article>)}</div></div>}
      <div className="projection-strip"><div><span>Goles esperados</span><strong>{match.expectedGoals[0].toFixed(1)} — {match.expectedGoals[1].toFixed(1)}</strong></div><div><span>Córners esperados</span><strong>{match.expectedCorners[0].toFixed(1)} — {match.expectedCorners[1].toFixed(1)}</strong></div><div><span>Tarjetas esperadas</span><strong>{match.expectedCards[0].toFixed(1)} — {match.expectedCards[1].toFixed(1)}</strong></div></div>
      <div className="model-provenance"><Database size={14}/><span>{match.modelVersion} · datos actualizados <time dateTime={match.dataUpdatedAt}>hace pocos minutos</time> · calidad {match.dataQuality}%</span></div>
      <div className="modal-actions"><ModelBadge confidence={selection.confidence}/><span>Basado en {selection.sampleSize} partidos comparables</span><button className="primary-button" onClick={onAdd}>{selected?<><Check size={17}/> Agregada</>:<><Plus size={17}/> Agregar a combinada</>}</button></div>
    </section>
  </div>;
}

function PerformanceView() {
  const bars=[54,62,59,71,67,74,69,78,73,81,79,84];
  return <div className="standalone-view">
    <div className="page-heading"><div><span className="eyebrow">AUDITORÍA DEL MODELO</span><h1>Rendimiento verificable</h1><p>Resultados simulados sobre el conjunto de demostración. En producción, cada predicción se congela antes del inicio.</p></div><button className="outline-button"><BarChart3 size={17}/> Exportar histórico</button></div>
    <div className="metric-grid performance"><div className="kpi"><span>CALIBRACIÓN</span><strong>0.041</strong><small>Error medio · mejor ↓</small></div><div className="kpi"><span>BRIER SCORE</span><strong>0.182</strong><small>Últimas 500 predicciones</small></div><div className="kpi"><span>CLV MEDIO</span><strong className="green">+2.8%</strong><small>Contra cuota de cierre</small></div><div className="kpi"><span>COBERTURA</span><strong>92.4%</strong><small>Datos completos</small></div></div>
    <section className="analytics-card"><div className="card-heading"><div><h2>Calidad acumulada del modelo</h2><p>Índice compuesto de calibración, cobertura y estabilidad</p></div><span className="status-chip"><i/> Dentro del objetivo</span></div><div className="bar-chart">{bars.map((h,i)=><div key={i}><span style={{height:`${h}%`}}/><small>{['A','S','O','N','D','E','F','M','A','M','J','J'][i]}</small></div>)}</div></section>
    <div className="two-column"><section className="analytics-card"><div className="card-heading"><h2>Por mercado</h2></div>{[['Goles','68.4%',.82],['Córners','64.9%',.71],['Tarjetas','61.2%',.58],['Remates','66.7%',.66]].map(([name,value,width])=><div className="market-performance" key={String(name)}><span>{name}</span><div><i style={{width:`${Number(width)*100}%`}}/></div><strong>{value}</strong></div>)}</section><section className="analytics-card audit"><ShieldCheck/><h2>Registro inmutable</h2><p>Las predicciones publicadas conservan hora, cuota, probabilidad y versión del modelo. Las correcciones nunca reemplazan el dato original.</p><button className="text-button">Ver metodología <ChevronRight size={15}/></button></section></div>
  </div>;
}

function LabView() {
  return <div className="standalone-view"><div className="page-heading"><div><span className="eyebrow">MODEL LAB v0.9</span><h1>Arquitectura de inteligencia</h1><p>Componentes independientes por mercado, calibrados y combinados mediante simulación conjunta.</p></div><span className="status-chip"><i/> Motor operativo</span></div>
    <div className="model-flow"><div><Database/><strong>Datos</strong><small>Partidos, eventos, cuotas</small></div><ChevronRight/><div><BrainCircuit/><strong>Modelos</strong><small>Poisson, boosting, bayesiano</small></div><ChevronRight/><div><Gauge/><strong>Calibración</strong><small>Isotónica por liga</small></div><ChevronRight/><div><Zap/><strong>Simulación</strong><small>30k escenarios conjuntos</small></div></div>
    <div className="two-column"><section className="analytics-card"><div className="card-heading"><div><h2>Modelos activos</h2><p>El sistema elige el especialista según el mercado</p></div></div>{[['Goles','Dixon–Coles + GBM','v2.4',94],['Córners','Binomial negativa','v1.8',89],['Tarjetas','Bayesiano jerárquico','v1.5',86],['Combinadas','Monte Carlo correlacionado','v0.9',91]].map(row=><div className="model-row" key={String(row[0])}><span className="model-icon"><BrainCircuit size={17}/></span><div><strong>{row[0]}</strong><small>{row[1]}</small></div><span>{row[2]}</span><b>{row[3]}/100</b></div>)}</section><section className="analytics-card guardrails"><div className="card-heading"><h2>Controles de publicación</h2></div>{['Datos completos y vigentes','Ventaja mayor a incertidumbre','Alineación y árbitro validados','Cuota con marca de tiempo','Modelo aprobado para la liga'].map((x,i)=><p key={x}><span className={i<3?'ok':'pending'}>{i<3?<Check size={13}/>:<Clock3 size={13}/>}</span>{x}</p>)}</section></div>
  </div>;
}

function App() {
  const [view,setView]=useState<View>('Panel');
  const [selected,setSelected]=useState<Selection[]>([]);
  const [market,setMarket]=useState<'Todos'|Market>('Todos');
  const [confidence,setConfidence]=useState<'Todas'|'Alta'|'Media'>('Todas');
  const [query,setQuery]=useState('');
  const [detail,setDetail]=useState<Selection|null>(null);
  const [sidebar,setSidebar]=useState(false);
  const [notice,setNotice]=useState(true);
  const [providers,setProviders]=useState<{demo:boolean;liveReady:boolean;oddsReady:boolean;storageReady:boolean;configured:string[]}>({demo:true,liveReady:false,oddsReady:false,storageReady:false,configured:[]});
  const [dataMode,setDataMode]=useState<'live'|'demo'>('demo');
  const [liveData,setLiveData]=useState<LiveDashboardData|null>(null);
  const [liveLoading,setLiveLoading]=useState(false);
  const [liveError,setLiveError]=useState<string|null>(null);
  const [liveRefresh,setLiveRefresh]=useState(0);
  const liveDate=useMemo(()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Costa_Rica',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),[]);

  useEffect(()=>{fetch('/api/providers').then(r=>r.json()).then(value=>{setProviders(value);if(value.liveReady)setDataMode('live')}).catch(()=>undefined)},[]);
  useEffect(()=>{
    if(dataMode!=='live'||!providers.liveReady)return;
    const controller=new AbortController();
    setLiveLoading(true);setLiveError(null);
    fetch(`/api/live/dashboard?date=${liveDate}&timezone=America%2FCosta_Rica`,{signal:controller.signal})
      .then(async response=>{const payload=await response.json();if(!response.ok)throw new Error(payload.message||'No se pudieron cargar los datos reales.');return payload})
      .then(setLiveData).catch(error=>error.name!=='AbortError'&&setLiveError(error.message)).finally(()=>setLiveLoading(false));
    return ()=>controller.abort();
  },[dataMode,providers.liveReady,liveDate,liveRefresh]);
  useEffect(()=>{
    if(dataMode!=='live'||!providers.liveReady)return;
    const interval=window.setInterval(()=>{if(document.visibilityState==='visible')setLiveRefresh(value=>value+1)},60_000);
    return ()=>window.clearInterval(interval);
  },[dataMode,providers.liveReady]);
  const selectedIds=useMemo(()=>new Set(selected.map(s=>s.id)),[selected]);
  const toggle=(selection:Selection)=>setSelected(current=>current.some(s=>s.id===selection.id)?current.filter(s=>s.id!==selection.id):current.length>=5?current:[...current,selection]);
  const filtered=useMemo(()=>matches.map(match=>({...match,selections:match.selections.filter(s=>(market==='Todos'||s.market===market)&&(confidence==='Todas'||s.confidence===confidence)&&(query===''||`${match.home} ${match.away} ${s.label}`.toLowerCase().includes(query.toLowerCase())))})).filter(m=>m.selections.length),[market,confidence,query]);
  const topPicks=useMemo(()=>[...allSelections].sort((a,b)=>expectedValue(b.probability,b.odds)-expectedValue(a.probability,a.odds)).slice(0,3),[]);
  const avgEdge=allSelections.reduce((n,s)=>n+expectedValue(s.probability,s.odds),0)/allSelections.length;

  return <div className="app-shell">
    <aside className={`sidebar ${sidebar?'open':''}`}>
      <div className="brand"><span className="brand-mark"><Activity/></span><div>NEXO<span>BET</span><small>INTELLIGENCE</small></div><button className="sidebar-close" onClick={()=>setSidebar(false)}><X/></button></div>
      <nav aria-label="Navegación principal">{nav.map(item=><button key={item.label} aria-current={view===item.label?'page':undefined} className={view===item.label?'active':''} onClick={()=>{setView(item.label);setSidebar(false)}}><item.icon size={19}/><span>{item.label}</span>{item.label==='Panel'&&<i/>}</button>)}</nav>
      <div className="nav-section"><span>HERRAMIENTAS</span><button onClick={()=>setView('Laboratorio')}><Layers3 size={19}/><span>Constructor</span>{selected.length>0&&<b>{selected.length}</b>}</button><button><Bell size={19}/><span>Alertas</span></button></div>
      <div className="sidebar-bottom"><div className="model-status"><span><i/> {dataMode==='live'?'FUENTES EN LÍNEA':'MODELO DEMO'}</span><strong>{dataMode==='live'?'Partidos en tiempo real':'Nexo Core v0.9'}</strong><small>{providers.demo?'Modo demostración':`${providers.configured.length} fuentes conectadas`}</small></div><button><CircleHelp size={18}/> Centro de ayuda</button><button><Settings2 size={18}/> Configuración</button></div>
    </aside>
    <div className="main-frame">
      <header className="topbar"><button className="menu-button" aria-label="Abrir navegación" onClick={()=>setSidebar(true)}><Menu/></button><div className="search"><Search size={18}/><input aria-label="Buscar equipo, liga o mercado" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar equipo, liga o mercado..."/><kbd>⌘ K</kbd></div><div className="top-actions"><button className={`data-mode ${dataMode}`} disabled={!providers.liveReady} onClick={()=>providers.liveReady&&setDataMode(mode=>mode==='live'?'demo':'live')}><Wifi size={14}/>{dataMode==='live'?'Datos reales':'Datos demo'}</button><button className="icon-button" aria-label="Alertas"><Bell size={19}/><i/></button><button className="avatar" aria-label="Abrir perfil">NC</button></div></header>
      <main className={(view==='Panel'||view==='Partidos')&&dataMode==='demo'?'with-builder':''}>
        <div className="content-area">
          {notice&&dataMode==='demo'&&(view==='Panel'||view==='Partidos')&&<div className="demo-notice"><Info size={16}/><span><b>Entorno demostrativo:</b> partidos, probabilidades y cuotas son datos sintéticos para validar el producto. Conecta una fuente antes de usarlos en decisiones reales.</span><button onClick={()=>setNotice(false)}><X size={15}/></button></div>}
          {(view==='Panel'||view==='Partidos')&&dataMode==='live'&&<LiveDashboard data={liveData} loading={liveLoading} error={liveError} onRefresh={()=>setLiveRefresh(value=>value+1)}/>}
          {(view==='Panel'||view==='Partidos')&&dataMode==='demo'&&<>
            <div className="page-heading dashboard"><div><span className="eyebrow">SÁBADO 18 DE JULIO</span><h1>{view==='Panel'?'Centro de inteligencia':'Todos los partidos'}</h1><p>{view==='Panel'?'El modelo ha detectado oportunidades con ventaja probabilística.':'Explora cada encuentro y compara sus mercados disponibles.'}</p></div><button className="outline-button"><Settings2 size={17}/> Personalizar</button></div>
            {view==='Panel'&&<><div className="metric-grid"><div className="kpi accent"><span>OPORTUNIDADES</span><strong>{allSelections.length}</strong><small><i/> 6 con confianza alta</small><Target/></div><div className="kpi"><span>VALOR MEDIO</span><strong>+{formatPct(avgEdge,1)}</strong><small>Sobre cuota disponible</small><TrendingUp/></div><div className="kpi"><span>CALIDAD DE DATOS</span><strong>90.3%</strong><small>4 ligas analizadas</small><Database/></div><div className="kpi"><span>MODELO</span><strong>0.041</strong><small>Error de calibración</small><BrainCircuit/></div></div>
              <section className="top-opportunities"><div className="section-heading"><div><span className="eyebrow"><Sparkles size={13}/> SELECCIÓN DEL MODELO</span><h2>Mejor valor ahora</h2></div><span>Actualizado hace 4 min</span></div><div className="top-grid">{topPicks.map((s,i)=>{const m=matches.find(x=>x.id===s.matchId)!;return <button className="top-pick" key={s.id} onClick={()=>setDetail(s)}><span className="rank">0{i+1}</span><div className="top-match"><span>{m.flag} {m.league}</span><strong>{m.home} — {m.away}</strong></div><div className="top-label"><span>{marketIcons[s.market]} {s.market}</span><strong>{s.label}</strong></div><div className="top-numbers"><div><small>PROB.</small><strong>{formatPct(s.probability)}</strong></div><div><small>CUOTA</small><strong>{s.odds.toFixed(2)}</strong></div><div><small>VALOR</small><strong className="green">+{formatPct(expectedValue(s.probability,s.odds),1)}</strong></div></div><ChevronRight/></button>})}</div></section></>}
            <div className="filters"><div className="filter-tabs" aria-label="Filtrar por mercado">{(['Todos','Goles','Córners','Tarjetas','Remates','Resultado'] as const).map(x=><button aria-pressed={market===x} className={market===x?'active':''} onClick={()=>setMarket(x)} key={x}>{x}</button>)}</div><button className="select-filter" aria-label="Cambiar filtro de confianza" onClick={()=>setConfidence(confidence==='Todas'?'Alta':confidence==='Alta'?'Media':'Todas')}><ListFilter size={15}/>{confidence==='Todas'?'Toda confianza':`Confianza ${confidence.toLowerCase()}`}<ChevronDown size={14}/></button></div>
            <div className="match-list">{filtered.map(match=><MatchCard key={match.id} match={match} selectedIds={selectedIds} onToggle={toggle} onExplain={setDetail}/>)}{!filtered.length&&<div className="no-results"><Search/><h3>No encontramos análisis</h3><p>Prueba otro equipo, mercado o nivel de confianza.</p></div>}</div>
          </>}
          {view==='Rendimiento'&&<PerformanceView/>}{view==='Laboratorio'&&<LabView/>}
        </div>
        {(view==='Panel'||view==='Partidos')&&dataMode==='demo'&&<Builder selections={selected} onRemove={id=>setSelected(x=>x.filter(s=>s.id!==id))} onClear={()=>setSelected([])}/>}
      </main>
    </div>
    {sidebar&&<div className="mobile-overlay" onClick={()=>setSidebar(false)}/>}
    {detail&&<DetailModal selection={detail} selected={selectedIds.has(detail.id)} onClose={()=>setDetail(null)} onAdd={()=>toggle(detail)}/>}
  </div>;
}

export default App;
