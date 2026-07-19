import { useEffect, useState } from 'react';
import { Activity, AlertTriangle, CalendarDays, Check, Clock3, CloudOff, Database, MapPin, RefreshCw, ShieldCheck, Users, X } from 'lucide-react';
import { formatPct } from './lib/model';
import type { LiveDashboardData, LiveFixture, LiveFixtureAnalysis, LiveOddsMarket } from './types';

const liveStatuses = new Set(['1H','HT','2H','ET','P','BT','INT','LIVE']);

const formatKickoff = (value:string) => new Intl.DateTimeFormat('es-CR', {
  timeZone:'America/Costa_Rica', hour:'2-digit', minute:'2-digit', hour12:false,
}).format(new Date(value));

const formatObserved = (value:string|null) => value ? new Intl.DateTimeFormat('es-CR', {
  timeZone:'America/Costa_Rica', hour:'2-digit', minute:'2-digit', hour12:false,
}).format(new Date(value)) : 'sin hora';

function OddsMarket({market}:{market:LiveOddsMarket}) {
  const h2h = market.key === 'h2h';
  const outcomes = h2h ? market.outcomes : market.outcomes.filter(outcome => outcome.point === 2.5);
  if (!outcomes.length) return null;
  return <div className="live-market">
    <div className="live-market-head"><span>{h2h?'Resultado 1X2':'Total 2.5 goles'}</span><small>{market.bookmakerCount} casas comparadas</small></div>
    <div className="live-outcomes">{outcomes.map(outcome=><div className="live-outcome" key={`${outcome.label}-${outcome.point ?? ''}`}>
      <span>{outcome.label}</span><strong>{outcome.odds.toFixed(2)}</strong>
      <small>{outcome.bookmaker}</small>
      <em>{outcome.consensusProbability === null ? 'sin consenso' : `${formatPct(outcome.consensusProbability,1)} sin margen`}</em>
    </div>)}</div>
  </div>;
}

function RecentForm({title,games}:{title:string;games:LiveFixtureAnalysis['homeForm']}) {
  return <section className="live-analysis-section"><h3>{title}</h3>{games.length?<div className="live-form-list">{games.map(game=><div key={game.id}>
    <time>{new Intl.DateTimeFormat('es-CR',{timeZone:'America/Costa_Rica',day:'2-digit',month:'short'}).format(new Date(game.date))}</time>
    <span>{game.home} — {game.away}</span><strong>{game.homeGoals ?? '–'} : {game.awayGoals ?? '–'}</strong>
  </div>)}</div>:<p className="live-empty">El proveedor no devolvió forma reciente.</p>}</section>;
}

function LiveAnalysisModal({fixture,onClose}:{fixture:LiveFixture;onClose:()=>void}) {
  const [analysis,setAnalysis]=useState<LiveFixtureAnalysis|null>(null);
  const [error,setError]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    fetch(`/api/live/fixture-analysis?fixture=${fixture.id}&home=${fixture.home.id}&away=${fixture.away.id}`,{signal:controller.signal})
      .then(async response=>{if(!response.ok) throw new Error('analysis'); return response.json()})
      .then(setAnalysis).catch(error=>error.name!=='AbortError'&&setError(true));
    const escape=(event:KeyboardEvent)=>event.key==='Escape'&&onClose();
    document.addEventListener('keydown',escape);
    return ()=>{controller.abort();document.removeEventListener('keydown',escape)};
  },[fixture,onClose]);
  return <div className="modal-backdrop" onMouseDown={event=>event.target===event.currentTarget&&onClose()}>
    <section className="detail-modal live-detail" role="dialog" aria-modal="true" aria-labelledby="live-analysis-title">
      <button className="modal-close" onClick={onClose} aria-label="Cerrar análisis"><X/></button>
      <div className="live-detail-title"><div><span className="eyebrow">DATOS REALES · {fixture.league.name}</span><h2 id="live-analysis-title">{fixture.home.name} vs {fixture.away.name}</h2><p>Información disponible antes del partido; puede cambiar al confirmarse alineaciones.</p></div><ShieldCheck/></div>
      {!analysis&&!error&&<div className="live-loading"><RefreshCw className="spin"/><span>Consultando forma, alineaciones y lesiones…</span></div>}
      {error&&<div className="live-error"><CloudOff/><h3>No se pudo completar el análisis</h3><p>La cuota del proveedor o el límite diario pueden haberse agotado.</p></div>}
      {analysis&&<>
        <div className="coverage-row">{Object.entries(analysis.coverage).map(([key,available])=><span className={available?'available':'missing'} key={key}>{available?<Check size={12}/>:<X size={12}/>} {key}</span>)}</div>
        <div className="live-analysis-grid"><RecentForm title={`Últimos cinco · ${fixture.home.name}`} games={analysis.homeForm}/><RecentForm title={`Últimos cinco · ${fixture.away.name}`} games={analysis.awayForm}/></div>
        <div className="live-analysis-grid">
          <section className="live-analysis-section"><h3><Users size={15}/> Alineaciones</h3>{analysis.lineups.length?analysis.lineups.map(lineup=><div className="lineup-block" key={lineup.team.id}><strong>{lineup.team.name} · {lineup.formation || 'sin formación'}</strong><p>{lineup.starters.map(player=>player.name).join(', ')}</p></div>):<p className="live-empty">Aún no confirmadas. Normalmente aparecen cerca del inicio.</p>}</section>
          <section className="live-analysis-section"><h3><AlertTriangle size={15}/> Bajas reportadas</h3>{analysis.injuries.length?analysis.injuries.map(injury=><div className="injury-row" key={`${injury.team.id}-${injury.player.id}`}><span>{injury.player.name}</span><small>{injury.team.name} · {injury.reason}</small></div>):<p className="live-empty">No hay bajas devueltas para este fixture.</p>}</section>
        </div>
        {analysis.providerPrediction&&<section className="provider-prediction"><div><span className="eyebrow">LECTURA DEL PROVEEDOR</span><h3>{analysis.providerPrediction.advice || 'Sin consejo textual'}</h3></div><div className="prediction-percentages">{Object.entries(analysis.providerPrediction.percentages || {}).map(([key,value])=><span key={key}><small>{key}</small><strong>{value}</strong></span>)}</div><p>{analysis.providerPrediction.notice}</p></section>}
      </>}
    </section>
  </div>;
}

function LiveFixtureCard({fixture}:{fixture:LiveFixture}) {
  const [detail,setDetail]=useState(false);
  const isLive=liveStatuses.has(fixture.status.short);
  return <article className="live-fixture-card">
    <div className="live-fixture-top"><span>{fixture.league.flag&&<img src={fixture.league.flag} alt=""/>}{fixture.league.country} · {fixture.league.name}</span><span className={isLive?'live-now':''}><i/>{isLive?`${fixture.status.elapsed ?? ''}' EN VIVO`:fixture.status.long}</span><span><Clock3 size={13}/>{formatKickoff(fixture.kickoff)} CR</span></div>
    <div className="live-teams-row">
      <div className="live-team"><img src={fixture.home.logo || ''} alt=""/><strong>{fixture.home.name}</strong><b>{fixture.home.goals ?? '–'}</b></div>
      <span>VS</span>
      <div className="live-team away"><b>{fixture.away.goals ?? '–'}</b><strong>{fixture.away.name}</strong><img src={fixture.away.logo || ''} alt=""/></div>
    </div>
    <div className="live-context"><span><MapPin size={13}/>{[fixture.venue.name,fixture.venue.city].filter(Boolean).join(' · ') || 'Sede pendiente'}</span><span><Activity size={13}/>{fixture.referee || 'Árbitro pendiente'}</span><span><Database size={13}/>API-Football · fixture {fixture.id}</span></div>
    {fixture.odds?<div className="live-markets">{fixture.odds.markets.map(market=><OddsMarket market={market} key={market.key}/>)}</div>:<div className="odds-empty"><AlertTriangle size={15}/><span>Sin cuotas enlazadas para este partido. No se muestra una recomendación inventada.</span></div>}
    <div className="live-card-footer"><span>Cuotas observadas {formatObserved(fixture.odds?.lastUpdate || null)} · verifica vigencia en la casa</span><button onClick={()=>setDetail(true)}>Ver datos del partido</button></div>
    {detail&&<LiveAnalysisModal fixture={fixture} onClose={()=>setDetail(false)}/>}
  </article>;
}

export function LiveDashboard({data,loading,error,onRefresh}:{data:LiveDashboardData|null;loading:boolean;error:string|null;onRefresh:()=>void}) {
  return <div className="live-dashboard">
    <div className="page-heading dashboard"><div><span className="eyebrow"><span className="live-pulse"/> DATOS REALES</span><h1>Partidos del día</h1><p>Calendario, estado y cuotas obtenidos de proveedores externos con hora de observación.</p></div><button className="outline-button" onClick={onRefresh} disabled={loading}><RefreshCw size={17} className={loading?'spin':''}/> Actualizar</button></div>
    {data&&<div className="live-source-strip"><span><Database/> {data.sources.fixtures.provider}: {data.fixtures.length} partidos</span><span className={data.sources.odds.available?'ok':'warn'}><Activity/> Cuotas enlazadas: {data.sources.odds.matched}</span><span><Clock3/> Actualizado {formatObserved(data.fetchedAt)}</span></div>}
    {data?.warnings.map(warning=><div className="live-warning" key={warning}><AlertTriangle/><span>{warning}</span></div>)}
    {loading&&!data&&<div className="live-loading panel"><RefreshCw className="spin"/><span>Actualizando partidos y cuotas…</span></div>}
    {error&&<div className="live-error"><CloudOff/><h3>No se pudieron cargar los datos reales</h3><p>{error}</p><button className="outline-button" onClick={onRefresh}>Reintentar</button></div>}
    {data&&!data.fixtures.length&&<div className="live-error"><CalendarDays/><h3>No hay partidos cubiertos para esta fecha</h3><p>La fuente respondió correctamente, pero no encontró fixtures en su cobertura.</p></div>}
    <div className="live-fixture-list">{data?.fixtures.map(fixture=><LiveFixtureCard fixture={fixture} key={fixture.id}/>)}</div>
  </div>;
}
