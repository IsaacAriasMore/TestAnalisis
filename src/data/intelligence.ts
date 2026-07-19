export interface RecentMatch {
  opponent: string;
  venue: 'L' | 'V';
  result: 'G' | 'E' | 'P';
  score: string;
  xg: [number, number];
  shots: number;
  corners: number;
  opponentStrength: number;
}

export interface PlayerInsight {
  name: string;
  teamCode: string;
  position: string;
  status: 'Titular probable' | 'En duda' | 'Rotación';
  startProbability: number;
  expectedMinutes: number;
  rating5: number;
  goals5: number;
  assists5: number;
  shotsOnTarget90: number;
  impact: number;
  note: string;
}

export interface MatchIntelligence {
  homeForm: RecentMatch[];
  awayForm: RecentMatch[];
  players: PlayerInsight[];
  tacticalNote: string;
}

const form = (prefix: string, results: RecentMatch['result'][], baseXg: number): RecentMatch[] =>
  results.map((result, index) => ({
    opponent: `${prefix} ${index + 1}`,
    venue: index % 2 ? 'V' : 'L',
    result,
    score: result === 'G' ? (index % 2 ? '1–2' : '3–1') : result === 'E' ? '1–1' : '0–1',
    xg: [Number((baseXg - index * .08).toFixed(2)), Number((.82 + index * .09).toFixed(2))],
    shots: Math.max(7, Math.round(baseXg * 7.2 - index)),
    corners: Math.max(2, Math.round(baseXg * 3.1 - index * .35)),
    opponentStrength: Number((.92 - index * .06).toFixed(2)),
  }));

export const matchIntelligence: Record<string, MatchIntelligence> = {
  'rm-sev': {
    homeForm: form('Rival', ['G','G','E','G','G'], 2.14), awayForm: form('Rival', ['P','E','G','P','E'], 1.13),
    tacticalNote: 'El local conserva amplitud alta y genera segundas jugadas; el visitante baja su bloque cuando pierde la primera presión.',
    players: [
      {name:'D. Vega',teamCode:'RMA',position:'Extremo',status:'Titular probable',startProbability:.91,expectedMinutes:79,rating5:8.1,goals5:3,assists5:2,shotsOnTarget90:1.9,impact:8.8,note:'Principal generador de centros y remates desde izquierda.'},
      {name:'M. Torres',teamCode:'RMA',position:'Delantero',status:'Titular probable',startProbability:.87,expectedMinutes:76,rating5:7.8,goals5:4,assists5:0,shotsOnTarget90:2.2,impact:8.6,note:'Aumenta 9% la proyección de remates en el área.'},
      {name:'L. Acuña',teamCode:'SEV',position:'Lateral',status:'En duda',startProbability:.58,expectedMinutes:54,rating5:6.7,goals5:0,assists5:1,shotsOnTarget90:.3,impact:6.2,note:'Su ausencia elevaría el volumen proyectado de ataques por su costado.'},
      {name:'R. Santos',teamCode:'SEV',position:'Mediocentro',status:'Titular probable',startProbability:.83,expectedMinutes:82,rating5:7.0,goals5:0,assists5:1,shotsOnTarget90:.4,impact:6.9,note:'Acumula 2.4 faltas por 90 ante rivales de posesión alta.'},
    ]
  },
  'ars-bha': {
    homeForm: form('Rival', ['G','G','G','E','G'], 1.98), awayForm: form('Rival', ['E','G','P','E','G'], 1.34),
    tacticalNote: 'Ambos construyen desde atrás. La presión local puede convertir pérdidas visitantes en remates cortos y córners consecutivos.',
    players: [
      {name:'A. Saka',teamCode:'ARS',position:'Extremo',status:'Titular probable',startProbability:.94,expectedMinutes:84,rating5:8.3,goals5:2,assists5:3,shotsOnTarget90:1.7,impact:9.0,note:'Participa en 31% de las posesiones que terminan en remate.'},
      {name:'M. Øde',teamCode:'ARS',position:'Mediapunta',status:'Titular probable',startProbability:.90,expectedMinutes:83,rating5:8.0,goals5:1,assists5:3,shotsOnTarget90:1.1,impact:8.5,note:'Eleva la calidad de remate local y ejecuta balón parado.'},
      {name:'K. Mitoma',teamCode:'BHA',position:'Extremo',status:'En duda',startProbability:.62,expectedMinutes:61,rating5:7.2,goals5:1,assists5:1,shotsOnTarget90:1.2,impact:7.4,note:'Su titularidad cambia la probabilidad de ambos marcan en 3.1 puntos.'},
    ]
  },
  'int-ata': {
    homeForm: form('Rival', ['G','E','G','G','P'], 1.76), awayForm: form('Rival', ['G','G','E','P','G'], 1.57),
    tacticalNote: 'El visitante acepta intercambios de alta frecuencia; el local amenaza el espacio entre central y carrilero con dos puntas.',
    players: [
      {name:'L. Martínez',teamCode:'INT',position:'Delantero',status:'Titular probable',startProbability:.92,expectedMinutes:82,rating5:8.2,goals5:4,assists5:1,shotsOnTarget90:2.0,impact:9.1,note:'Máximo impacto en la distribución de goles esperados.'},
      {name:'N. Barella',teamCode:'INT',position:'Interior',status:'Titular probable',startProbability:.88,expectedMinutes:81,rating5:7.7,goals5:1,assists5:2,shotsOnTarget90:.8,impact:8.0,note:'Acelera las transiciones y aumenta faltas recibidas.'},
      {name:'A. Lookman',teamCode:'ATA',position:'Delantero',status:'Rotación',startProbability:.71,expectedMinutes:68,rating5:7.9,goals5:3,assists5:1,shotsOnTarget90:1.8,impact:8.4,note:'La confirmación como titular subiría el xG visitante.'},
    ]
  },
  'b04-rbl': {
    homeForm: form('Rival', ['G','G','E','G','P'], 1.82), awayForm: form('Rival', ['G','P','G','E','G'], 1.61),
    tacticalNote: 'Los dos equipos progresan rápido tras recuperación; el volumen ofensivo es alto, pero depende de que ambos mantengan sus delanteros titulares.',
    players: [
      {name:'F. Wirtz',teamCode:'B04',position:'Mediapunta',status:'Titular probable',startProbability:.89,expectedMinutes:80,rating5:8.4,goals5:2,assists5:4,shotsOnTarget90:1.4,impact:9.2,note:'Conecta 38% de las secuencias ofensivas de alto valor.'},
      {name:'V. Boniface',teamCode:'B04',position:'Delantero',status:'En duda',startProbability:.57,expectedMinutes:56,rating5:7.4,goals5:2,assists5:0,shotsOnTarget90:1.9,impact:7.8,note:'Su ausencia reduce el techo de goles, no tanto el volumen de llegadas.'},
      {name:'X. Simons',teamCode:'RBL',position:'Mediapunta',status:'Titular probable',startProbability:.91,expectedMinutes:83,rating5:8.0,goals5:2,assists5:2,shotsOnTarget90:1.5,impact:8.7,note:'Principal amenaza visitante entre líneas.'},
    ]
  }
};

export const weightedFormScore = (matches: RecentMatch[]) => {
  const recency = [1,.84,.70,.58,.48];
  const points = matches.reduce((sum, match, index) => {
    const result = match.result === 'G' ? 1 : match.result === 'E' ? .45 : 0;
    const performance = Math.max(0, Math.min(1, .5 + (match.xg[0] - match.xg[1]) / 3));
    return sum + (result * .55 + performance * .45) * match.opponentStrength * recency[index];
  }, 0);
  const max = matches.reduce((sum, match, index) => sum + match.opponentStrength * recency[index], 0);
  return Math.round(100 * points / max);
};
