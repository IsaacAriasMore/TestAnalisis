import type { Match } from '../types';

export const matches: Match[] = [
  {
    id: 'rm-sev', league: 'LaLiga', country: 'España', flag: '🇪🇸', kickoff: '19:00', minuteLabel: 'Hoy',
    home: 'Real Madrid', away: 'Sevilla', homeCode: 'RMA', awayCode: 'SEV', homeColor: '#f4f5f7', awayColor: '#d84b48',
    modelHome: 0.69, modelDraw: 0.19, modelAway: 0.12, expectedGoals: [2.08, 0.91], expectedCorners: [6.4, 3.5], expectedCards: [1.9, 2.8],
    dataQuality: 94, lineupStatus: 'Proyectada', weather: '18° · seco',
    modelVersion:'Nexo Core 0.9-demo', dataUpdatedAt:'2026-07-18T18:56:00-06:00',
    selections: [
      { id:'rm-corners', matchId:'rm-sev', market:'Córners', label:'Real Madrid más de 5.5 córners', shortLabel:'RMA +5.5 córners', probability:.68, odds:1.72, bookmaker:'Mejor cuota', confidence:'Alta', modelScore:88, volatility:18, sampleSize:42, trend:[6,8,5,9,7,8,4,7], factors:{'rm-sev:home-attack':.64,'rm-sev:tempo':.28}, rationale:['6.8 córners de media como local','Sevilla concede 5.9 ante equipos del top 6','Volumen alto de centros y tiros bloqueados'], cautions:['La alineación aún no está confirmada'] },
      { id:'rm-goals', matchId:'rm-sev', market:'Goles', label:'Más de 2.5 goles', shortLabel:'+2.5 goles', probability:.64, odds:1.78, bookmaker:'Mejor cuota', confidence:'Alta', modelScore:84, volatility:22, sampleSize:55, trend:[3,2,4,5,2,3,4,3], factors:{'rm-sev:tempo':.58,'rm-sev:home-attack':.42,'rm-sev:away-attack':.18}, rationale:['xG combinado proyectado de 2.99','El local supera 1.8 xG en 7 de sus últimos 10','Ambos equipos permiten ocasiones en transición'], cautions:['Un gol temprano puede cambiar el ritmo favorablemente'] },
      { id:'rm-win', matchId:'rm-sev', market:'Resultado', label:'Real Madrid gana', shortLabel:'Gana RMA', probability:.69, odds:1.54, bookmaker:'Mejor cuota', confidence:'Alta', modelScore:86, volatility:19, sampleSize:61, trend:[1,1,0,1,1,1,0,1], factors:{'rm-sev:home-attack':.54,'rm-sev:away-attack':-.25}, rationale:['Ventaja de fuerza ajustada de +0.82 goles','Rendimiento local consistente','Mayor profundidad de plantilla'], cautions:['La cuota ofrece un margen de valor pequeño'] },
      { id:'sev-cards', matchId:'rm-sev', market:'Tarjetas', label:'Sevilla más de 2.5 tarjetas', shortLabel:'SEV +2.5 tarjetas', probability:.61, odds:1.93, bookmaker:'Mejor cuota', confidence:'Media', modelScore:77, volatility:31, sampleSize:37, trend:[3,4,2,5,3,2,4,3], factors:{'rm-sev:discipline':.67,'rm-sev:home-attack':.24}, rationale:['3.1 tarjetas de media como visitante','Mayor carga defensiva proyectada','Cruces individuales con alta tasa de faltas'], cautions:['Árbitro definitivo pendiente de validar'] }
    ]
  },
  {
    id: 'ars-bha', league: 'Premier League', country: 'Inglaterra', flag: '🏴', kickoff: '20:15', minuteLabel: 'Hoy',
    home: 'Arsenal', away: 'Brighton', homeCode: 'ARS', awayCode: 'BHA', homeColor: '#de3342', awayColor: '#2879d0',
    modelHome: .63, modelDraw:.22, modelAway:.15, expectedGoals:[1.92,1.02], expectedCorners:[6.1,4.2], expectedCards:[1.6,2.2], dataQuality:91, lineupStatus:'Proyectada', weather:'13° · viento leve',
    modelVersion:'Nexo Core 0.9-demo', dataUpdatedAt:'2026-07-18T18:54:00-06:00',
    selections:[
      { id:'ars-shots', matchId:'ars-bha', market:'Remates', label:'Arsenal más de 5.5 remates al arco', shortLabel:'ARS +5.5 a puerta', probability:.66, odds:1.82, bookmaker:'Mejor cuota', confidence:'Alta', modelScore:85, volatility:24, sampleSize:40, trend:[7,5,8,6,7,9,5,6], factors:{'ars-bha:home-attack':.68,'ars-bha:tempo':.25}, rationale:['6.7 remates al arco de media local','Brighton permite posesiones de alta calidad','Once ofensivo proyectado'], cautions:['El viento podría reducir precisión exterior'] },
      { id:'ars-btts', matchId:'ars-bha', market:'Goles', label:'Ambos equipos marcan', shortLabel:'Ambos marcan', probability:.59, odds:1.96, bookmaker:'Mejor cuota', confidence:'Media', modelScore:76, volatility:32, sampleSize:48, trend:[1,0,1,1,0,1,1,1], factors:{'ars-bha:home-attack':.38,'ars-bha:away-attack':.48,'ars-bha:tempo':.34}, rationale:['Brighton genera 1.21 xG fuera','Arsenal concede ocasiones en transición','Perfil de partido abierto'], cautions:['La portería a cero local sigue siendo un escenario fuerte'] },
      { id:'ars-corners', matchId:'ars-bha', market:'Córners', label:'Más de 9.5 córners totales', shortLabel:'+9.5 córners', probability:.58, odds:2.02, bookmaker:'Mejor cuota', confidence:'Media', modelScore:74, volatility:34, sampleSize:43, trend:[11,9,13,8,10,12,9,11], factors:{'ars-bha:home-attack':.41,'ars-bha:away-attack':.32,'ars-bha:tempo':.49}, rationale:['Proyección central de 10.3 córners','Ambos equipos atacan por bandas','Ritmo alto ajustado por rival'], cautions:['Línea sensible al estado temprano del marcador'] }
    ]
  },
  {
    id: 'int-ata', league: 'Serie A', country: 'Italia', flag: '🇮🇹', kickoff: '21:00', minuteLabel: 'Hoy',
    home:'Inter', away:'Atalanta', homeCode:'INT', awayCode:'ATA', homeColor:'#2a5ca8', awayColor:'#181b21', modelHome:.55, modelDraw:.25, modelAway:.20,
    expectedGoals:[1.71,1.18], expectedCorners:[5.7,4.6], expectedCards:[2.0,2.4], dataQuality:89, lineupStatus:'Pendiente', weather:'15° · lluvia 22%',
    modelVersion:'Nexo Core 0.9-demo', dataUpdatedAt:'2026-07-18T18:52:00-06:00',
    selections:[
      { id:'int-goals', matchId:'int-ata', market:'Goles', label:'Más de 1.5 goles', shortLabel:'+1.5 goles', probability:.79, odds:1.36, bookmaker:'Mejor cuota', confidence:'Alta', modelScore:89, volatility:15, sampleSize:58, trend:[2,3,4,1,3,2,2,4], factors:{'int-ata:tempo':.55,'int-ata:home-attack':.28,'int-ata:away-attack':.25}, rationale:['2.89 xG combinados en la simulación','Alta tasa de partidos con dos o más goles','Dos ataques eficientes dentro del área'], cautions:['Cuota corta: el valor neto es limitado'] },
      { id:'int-cards', matchId:'int-ata', market:'Tarjetas', label:'Más de 3.5 tarjetas', shortLabel:'+3.5 tarjetas', probability:.62, odds:1.84, bookmaker:'Mejor cuota', confidence:'Media', modelScore:78, volatility:29, sampleSize:45, trend:[5,4,3,6,4,5,2,4], factors:{'int-ata:discipline':.72,'int-ata:tempo':.16}, rationale:['Proyección central de 4.4 tarjetas','Duelo de alta intensidad táctica','Medias disciplinarias estables'], cautions:['La designación arbitral puede mover la estimación 4–7 puntos'] },
      { id:'int-corners', matchId:'int-ata', market:'Córners', label:'Atalanta más de 3.5 córners', shortLabel:'ATA +3.5 córners', probability:.65, odds:1.74, bookmaker:'Mejor cuota', confidence:'Media', modelScore:80, volatility:26, sampleSize:39, trend:[4,6,3,5,7,4,5,4], factors:{'int-ata:away-attack':.61,'int-ata:tempo':.28}, rationale:['4.8 córners esperados para Atalanta','Alta ocupación de carriles exteriores','Inter concede volumen cuando protege ventaja'], cautions:['Once visitante pendiente'] }
    ]
  },
  {
    id:'b04-rbl', league:'Bundesliga', country:'Alemania', flag:'🇩🇪', kickoff:'15:30', minuteLabel:'Mañana',
    home:'Leverkusen', away:'RB Leipzig', homeCode:'B04', awayCode:'RBL', homeColor:'#d73538', awayColor:'#eeeeee', modelHome:.49, modelDraw:.25, modelAway:.26,
    expectedGoals:[1.73,1.42], expectedCorners:[5.4,4.8], expectedCards:[1.8,2.1], dataQuality:87, lineupStatus:'Pendiente', weather:'11° · nublado',
    modelVersion:'Nexo Core 0.9-demo', dataUpdatedAt:'2026-07-18T18:50:00-06:00',
    selections:[
      { id:'b04-goals', matchId:'b04-rbl', market:'Goles', label:'Más de 2.5 goles', shortLabel:'+2.5 goles', probability:.67, odds:1.67, bookmaker:'Mejor cuota', confidence:'Alta', modelScore:83, volatility:23, sampleSize:51, trend:[4,3,2,5,4,3,1,4], factors:{'b04-rbl:tempo':.63,'b04-rbl:home-attack':.31,'b04-rbl:away-attack':.34}, rationale:['3.15 xG combinados proyectados','Ambos superan la media de transiciones peligrosas','Defensas expuestas ante presión superada'], cautions:['Partido tácticamente sensible a la primera ventaja'] },
      { id:'b04-btts', matchId:'b04-rbl', market:'Goles', label:'Ambos equipos marcan', shortLabel:'Ambos marcan', probability:.65, odds:1.72, bookmaker:'Mejor cuota', confidence:'Alta', modelScore:82, volatility:25, sampleSize:49, trend:[1,1,0,1,1,1,0,1], factors:{'b04-rbl:home-attack':.45,'b04-rbl:away-attack':.49,'b04-rbl:tempo':.37}, rationale:['Probabilidades de gol: local 82%, visitante 71%','Volumen ofensivo estable en ambos lados','Porterías a cero por debajo de la media'], cautions:['Correlación alta con el mercado de más de 2.5 goles'] }
    ]
  }
];

export const allSelections = matches.flatMap((match) => match.selections);
