/* ============================================================
   FULBOLITO — data.js
   Ligas, clubes, copas, naciones, estrellas, nombres.
   c1/c2 = colores de camiseta. prestigio 1–5. rival = clásico.
   ============================================================ */
(function () {
  'use strict';

  // ---------- COMPETENCIAS (todas las copas de todas las divisiones) ----------
  // peso = puntos de leyenda al ganarla
  const COMPETENCIAS = {
    // Argentina
    ligaArg:        { n: 'Liga Profesional Argentina', tipo: 'liga',  peso: 90 },
    copaArgentina:  { n: 'Copa Argentina',             tipo: 'copa',  peso: 55 },
    copaLigaArg:    { n: 'Copa de la Liga',            tipo: 'copa',  peso: 50 },
    trofeoCamp:     { n: 'Trofeo de Campeones',        tipo: 'super', peso: 25 },
    supercopaArg:   { n: 'Supercopa Argentina',        tipo: 'super', peso: 25 },
    primeraNacional:{ n: 'Primera Nacional',           tipo: 'liga',  peso: 45 },
    // Sudamérica clubes
    libertadores:   { n: 'Copa Libertadores',          tipo: 'inter', peso: 160 },
    sudamericana:   { n: 'Copa Sudamericana',          tipo: 'inter', peso: 90 },
    recopa:         { n: 'Recopa Sudamericana',        tipo: 'super', peso: 35 },
    // Europa ligas
    laliga:         { n: 'LaLiga',                     tipo: 'liga',  peso: 120 },
    copaRey:        { n: 'Copa del Rey',               tipo: 'copa',  peso: 60 },
    supercopaEsp:   { n: 'Supercopa de España',        tipo: 'super', peso: 25 },
    premier:        { n: 'Premier League',             tipo: 'liga',  peso: 130 },
    faCup:          { n: 'FA Cup',                     tipo: 'copa',  peso: 60 },
    carabao:        { n: 'Copa de la Liga inglesa',    tipo: 'copa',  peso: 40 },
    communityShield:{ n: 'Community Shield',           tipo: 'super', peso: 20 },
    serieA:         { n: 'Serie A',                    tipo: 'liga',  peso: 115 },
    coppaItalia:    { n: 'Coppa Italia',               tipo: 'copa',  peso: 55 },
    supercoppa:     { n: 'Supercoppa Italiana',        tipo: 'super', peso: 22 },
    bundesliga:     { n: 'Bundesliga',                 tipo: 'liga',  peso: 115 },
    dfbPokal:       { n: 'DFB-Pokal',                  tipo: 'copa',  peso: 55 },
    supercopaAle:   { n: 'Supercopa de Alemania',      tipo: 'super', peso: 20 },
    ligue1:         { n: 'Ligue 1',                    tipo: 'liga',  peso: 105 },
    coupeFrance:    { n: 'Copa de Francia',            tipo: 'copa',  peso: 50 },
    trophee:        { n: 'Trophée des Champions',      tipo: 'super', peso: 18 },
    primeiraLiga:   { n: 'Primeira Liga',              tipo: 'liga',  peso: 80 },
    tacaPortugal:   { n: 'Taça de Portugal',           tipo: 'copa',  peso: 40 },
    eredivisie:     { n: 'Eredivisie',                 tipo: 'liga',  peso: 80 },
    knvb:           { n: 'Copa KNVB',                  tipo: 'copa',  peso: 38 },
    // Europa internacional
    champions:      { n: 'Champions League',           tipo: 'inter', peso: 200 },
    europaLeague:   { n: 'Europa League',              tipo: 'inter', peso: 100 },
    supercopaEur:   { n: 'Supercopa de Europa',        tipo: 'super', peso: 40 },
    // Resto de América
    brasileirao:    { n: 'Brasileirão',                tipo: 'liga',  peso: 95 },
    copaBrasil:     { n: 'Copa de Brasil',             tipo: 'copa',  peso: 55 },
    ligaUru:        { n: 'Campeonato Uruguayo',        tipo: 'liga',  peso: 55 },
    ligaChi:        { n: 'Primera de Chile',           tipo: 'liga',  peso: 50 },
    ligaCol:        { n: 'Liga Colombiana',            tipo: 'liga',  peso: 50 },
    ligaPar:        { n: 'Liga Paraguaya',             tipo: 'liga',  peso: 45 },
    ligaEcu:        { n: 'LigaPro de Ecuador',         tipo: 'liga',  peso: 45 },
    ligaPer:        { n: 'Liga 1 de Perú',             tipo: 'liga',  peso: 45 },
    // Ligas destino
    mls:            { n: 'MLS',                        tipo: 'liga',  peso: 55 },
    usOpenCup:      { n: 'US Open Cup',                tipo: 'copa',  peso: 25 },
    saudiPro:       { n: 'Liga Profesional Saudí',     tipo: 'liga',  peso: 50 },
    kingsCup:       { n: 'Copa del Rey Saudí',         tipo: 'copa',  peso: 22 },
    ligaMx:         { n: 'Liga MX',                    tipo: 'liga',  peso: 60 },
    copaMx:         { n: 'Copa MX',                    tipo: 'copa',  peso: 25 },
    // Global
    mundialClubes:  { n: 'Mundial de Clubes',          tipo: 'inter', peso: 120 },
    mundial:        { n: 'Copa del Mundo',             tipo: 'seleccion', peso: 320 },
    copaAmerica:    { n: 'Copa América',               tipo: 'seleccion', peso: 170 },
    finalissima:    { n: 'Finalissima',                tipo: 'seleccion', peso: 60 },
    balonOro:       { n: 'Balón de Oro',               tipo: 'premio', peso: 250 },
    botinOro:       { n: 'Botín de Oro',               tipo: 'premio', peso: 90 },
    guanteOro:      { n: 'Guante de Oro',              tipo: 'premio', peso: 90 },
    goleadorLiga:   { n: 'Goleador de la Liga',        tipo: 'premio', peso: 45 },
    mvpLiga:        { n: 'Jugador del Año',            tipo: 'premio', peso: 50 }
  };

  // ---------- LIGAS ----------
  // nivel: calidad global 1..10 (afecta dificultad y crecimiento)
  const LIGAS = {
    argB: {
      n: 'Primera Nacional', pais: 'Argentina', bandera: '🇦🇷', nivel: 2,
      copas: ['primeraNacional', 'copaArgentina'],
      clubes: [
        { id: 'ferro',      n: 'Ferro Carril Oeste',    corto: 'FER', c1: '#0B7B3E', c2: '#FFFFFF', prestigio: 2, rival: 'allboys' },
        { id: 'chaca',      n: 'Chacarita Juniors',     corto: 'CHA', c1: '#C8102E', c2: '#111111', prestigio: 2, rival: 'atlanta' },
        { id: 'atlanta',    n: 'Atlanta',               corto: 'ATL', c1: '#005CA9', c2: '#FFD100', prestigio: 2, rival: 'chaca' },
        { id: 'allboys',    n: 'All Boys',              corto: 'ALB', c1: '#FFFFFF', c2: '#111111', prestigio: 2, rival: 'nchicago' },
        { id: 'quilmes',    n: 'Quilmes',               corto: 'QUI', c1: '#FFFFFF', c2: '#003087', prestigio: 2, rival: 'temperley' },
        { id: 'nchicago',   n: 'Nueva Chicago',         corto: 'NCH', c1: '#0B6E4F', c2: '#111111', prestigio: 2, rival: 'allboys' },
        { id: 'moron',      n: 'Deportivo Morón',       corto: 'MOR', c1: '#C8102E', c2: '#FFFFFF', prestigio: 1, rival: 'almbrown' },
        { id: 'almbrown',   n: 'Almirante Brown',       corto: 'ALM', c1: '#FFD100', c2: '#111111', prestigio: 1, rival: 'moron' },
        { id: 'santelmo',   n: 'San Telmo',             corto: 'STE', c1: '#7EC8E3', c2: '#00294B', prestigio: 1, rival: null },
        { id: 'temperley',  n: 'Temperley',             corto: 'TEM', c1: '#7EC8E3', c2: '#FFFFFF', prestigio: 1, rival: 'quilmes' },
        { id: 'losandes',   n: 'Los Andes',             corto: 'LAN', c1: '#8B0000', c2: '#FFFFFF', prestigio: 1, rival: 'temperley' },
        { id: 'estudba',    n: 'Estudiantes (BA)',      corto: 'EBA', c1: '#0F5132', c2: '#FFFFFF', prestigio: 1, rival: null },
        { id: 'gimmza',     n: 'Gimnasia de Mendoza',   corto: 'GYM', c1: '#FFFFFF', c2: '#111111', prestigio: 1, rival: null },
        { id: 'smtuc',      n: 'San Martín de Tucumán', corto: 'SMT', c1: '#C8102E', c2: '#FFFFFF', prestigio: 2, rival: null },
        { id: 'aldosivi',   n: 'Aldosivi',              corto: 'ALD', c1: '#FFD100', c2: '#0B6E4F', prestigio: 1, rival: null },
        { id: 'chacoforever',n:'Chaco For Ever',        corto: 'CFE', c1: '#FFFFFF', c2: '#111111', prestigio: 1, rival: null },
        { id: 'mitre',      n: 'Mitre de Santiago',     corto: 'MIT', c1: '#FFD100', c2: '#111111', prestigio: 1, rival: null },
        { id: 'defbelgrano',n: 'Defensores de Belgrano',corto: 'DEF', c1: '#8B0000', c2: '#111111', prestigio: 1, rival: null },
        { id: 'madryn',     n: 'Deportivo Madryn',      corto: 'MAD', c1: '#FFD100', c2: '#005CA9', prestigio: 1, rival: null },
        { id: 'colon',      n: 'Colón de Santa Fe',     corto: 'COL', c1: '#C8102E', c2: '#111111', prestigio: 3, rival: null },
        { id: 'agropecuario',n:'Agropecuario',          corto: 'AGR', c1: '#0B6E4F', c2: '#FFFFFF', prestigio: 1, rival: null },
        { id: 'tristan',    n: 'Tristán Suárez',        corto: 'TSU', c1: '#FFD100', c2: '#005CA9', prestigio: 1, rival: null }
      ]
    },
    argA: {
      n: 'Liga Profesional Argentina', pais: 'Argentina', bandera: '🇦🇷', nivel: 4,
      copas: ['ligaArg', 'copaArgentina', 'copaLigaArg', 'trofeoCamp', 'supercopaArg', 'libertadores', 'sudamericana', 'recopa'],
      clubes: [
        { id: 'river',      n: 'River Plate',           corto: 'RIV', c1: '#FFFFFF', c2: '#C8102E', prestigio: 5, rival: 'boca' },
        { id: 'boca',       n: 'Boca Juniors',          corto: 'BOC', c1: '#003087', c2: '#FFD100', prestigio: 5, rival: 'river' },
        { id: 'racing',     n: 'Racing Club',           corto: 'RAC', c1: '#7EC8E3', c2: '#FFFFFF', prestigio: 4, rival: 'independiente' },
        { id: 'independiente', n: 'Independiente',      corto: 'IND', c1: '#C8102E', c2: '#C8102E', prestigio: 4, rival: 'racing' },
        { id: 'sanlorenzo', n: 'San Lorenzo',           corto: 'SLO', c1: '#00294B', c2: '#C8102E', prestigio: 4, rival: 'huracan' },
        { id: 'velez',      n: 'Vélez Sarsfield',       corto: 'VEL', c1: '#FFFFFF', c2: '#005CA9', prestigio: 4, rival: 'ferro' },
        { id: 'estudiantes',n: 'Estudiantes de La Plata', corto: 'EDL', c1: '#C8102E', c2: '#FFFFFF', prestigio: 4, rival: 'gimnasia' },
        { id: 'gimnasia',   n: 'Gimnasia La Plata',     corto: 'GIM', c1: '#FFFFFF', c2: '#00294B', prestigio: 3, rival: 'estudiantes' },
        { id: 'newells',    n: "Newell's Old Boys",     corto: 'NOB', c1: '#C8102E', c2: '#111111', prestigio: 3, rival: 'central' },
        { id: 'central',    n: 'Rosario Central',       corto: 'ROS', c1: '#003087', c2: '#FFD100', prestigio: 3, rival: 'newells' },
        { id: 'talleres',   n: 'Talleres de Córdoba',   corto: 'TAL', c1: '#00294B', c2: '#FFFFFF', prestigio: 3, rival: 'belgrano' },
        { id: 'belgrano',   n: 'Belgrano',              corto: 'BEL', c1: '#7EC8E3', c2: '#111111', prestigio: 3, rival: 'talleres' },
        { id: 'instituto',  n: 'Instituto',             corto: 'INS', c1: '#C8102E', c2: '#FFFFFF', prestigio: 2, rival: 'belgrano' },
        { id: 'argentinos', n: 'Argentinos Juniors',    corto: 'ARG', c1: '#C8102E', c2: '#FFFFFF', prestigio: 3, rival: 'platense' },
        { id: 'huracan',    n: 'Huracán',               corto: 'HUR', c1: '#FFFFFF', c2: '#C8102E', prestigio: 3, rival: 'sanlorenzo' },
        { id: 'lanus',      n: 'Lanús',                 corto: 'LAN', c1: '#8B0000', c2: '#FFFFFF', prestigio: 3, rival: 'banfield' },
        { id: 'banfield',   n: 'Banfield',              corto: 'BAN', c1: '#0B6E4F', c2: '#FFFFFF', prestigio: 2, rival: 'lanus' },
        { id: 'tigre',      n: 'Tigre',                 corto: 'TIG', c1: '#005CA9', c2: '#C8102E', prestigio: 2, rival: 'platense' },
        { id: 'platense',   n: 'Platense',              corto: 'PLA', c1: '#6B4226', c2: '#FFFFFF', prestigio: 2, rival: 'tigre' },
        { id: 'godoycruz',  n: 'Godoy Cruz',            corto: 'GOD', c1: '#005CA9', c2: '#FFFFFF', prestigio: 2, rival: 'gimmza' },
        { id: 'ccordoba',   n: 'Central Córdoba (SdE)', corto: 'CCO', c1: '#111111', c2: '#FFFFFF', prestigio: 2, rival: 'mitre' },
        { id: 'union',      n: 'Unión de Santa Fe',     corto: 'UNI', c1: '#C8102E', c2: '#FFFFFF', prestigio: 2, rival: 'colon' },
        { id: 'atltucuman', n: 'Atlético Tucumán',      corto: 'ATU', c1: '#7EC8E3', c2: '#FFFFFF', prestigio: 2, rival: 'smtuc' },
        { id: 'defensa',    n: 'Defensa y Justicia',    corto: 'DYJ', c1: '#0B6E4F', c2: '#FFD100', prestigio: 3, rival: null },
        { id: 'sarmiento',  n: 'Sarmiento de Junín',    corto: 'SAR', c1: '#0B6E4F', c2: '#FFFFFF', prestigio: 1, rival: null },
        { id: 'barracas',   n: 'Barracas Central',      corto: 'BAR', c1: '#C8102E', c2: '#FFFFFF', prestigio: 1, rival: null },
        { id: 'riestra',    n: 'Deportivo Riestra',     corto: 'RIE', c1: '#111111', c2: '#FFFFFF', prestigio: 1, rival: null },
        { id: 'indrivadavia', n: 'Independiente Rivadavia', corto: 'IRV', c1: '#005CA9', c2: '#FFFFFF', prestigio: 2, rival: 'godoycruz' }
      ]
    },
    bra: {
      n: 'Brasileirão', pais: 'Brasil', bandera: '🇧🇷', nivel: 5,
      copas: ['brasileirao', 'copaBrasil', 'libertadores', 'sudamericana', 'recopa'],
      clubes: [
        { id: 'flamengo',   n: 'Flamengo',       corto: 'FLA', c1: '#C8102E', c2: '#111111', prestigio: 5, rival: 'fluminense' },
        { id: 'fluminense', n: 'Fluminense',     corto: 'FLU', c1: '#8B0000', c2: '#0B6E4F', prestigio: 4, rival: 'flamengo' },
        { id: 'palmeiras',  n: 'Palmeiras',      corto: 'PAL', c1: '#0B6E4F', c2: '#FFFFFF', prestigio: 5, rival: 'corinthians' },
        { id: 'corinthians',n: 'Corinthians',    corto: 'COR', c1: '#FFFFFF', c2: '#111111', prestigio: 4, rival: 'palmeiras' },
        { id: 'saopaulo',   n: 'São Paulo',      corto: 'SAO', c1: '#FFFFFF', c2: '#C8102E', prestigio: 4, rival: 'corinthians' },
        { id: 'santos',     n: 'Santos',         corto: 'SAN', c1: '#FFFFFF', c2: '#111111', prestigio: 4, rival: 'saopaulo' },
        { id: 'gremio',     n: 'Grêmio',         corto: 'GRE', c1: '#7EC8E3', c2: '#111111', prestigio: 4, rival: 'inter-poa' },
        { id: 'inter-poa',  n: 'Internacional',  corto: 'INT', c1: '#C8102E', c2: '#FFFFFF', prestigio: 4, rival: 'gremio' },
        { id: 'botafogo',   n: 'Botafogo',       corto: 'BOT', c1: '#111111', c2: '#FFFFFF', prestigio: 4, rival: 'flamengo' },
        { id: 'atlmineiro', n: 'Atlético Mineiro', corto: 'CAM', c1: '#111111', c2: '#FFFFFF', prestigio: 4, rival: 'cruzeiro' },
        { id: 'cruzeiro',   n: 'Cruzeiro',       corto: 'CRU', c1: '#005CA9', c2: '#FFFFFF', prestigio: 3, rival: 'atlmineiro' }
      ]
    },
    sud: {
      n: 'Ligas Sudamericanas', pais: 'Sudamérica', bandera: '🌎', nivel: 3,
      copas: ['ligaUru', 'libertadores', 'sudamericana'],
      clubes: [
        { id: 'penarol',    n: 'Peñarol',            corto: 'PEÑ', c1: '#FFD100', c2: '#111111', prestigio: 4, rival: 'nacional-uy' },
        { id: 'nacional-uy',n: 'Nacional',           corto: 'NAC', c1: '#FFFFFF', c2: '#005CA9', prestigio: 4, rival: 'penarol' },
        { id: 'colocolo',   n: 'Colo-Colo',          corto: 'CCO', c1: '#FFFFFF', c2: '#111111', prestigio: 3, rival: 'udechile' },
        { id: 'udechile',   n: 'U. de Chile',        corto: 'UCH', c1: '#005CA9', c2: '#C8102E', prestigio: 3, rival: 'colocolo' },
        { id: 'atlnacional',n: 'Atlético Nacional',  corto: 'ANA', c1: '#0B6E4F', c2: '#FFFFFF', prestigio: 3, rival: 'millonarios' },
        { id: 'millonarios',n: 'Millonarios',        corto: 'MIL', c1: '#005CA9', c2: '#FFFFFF', prestigio: 3, rival: 'atlnacional' },
        { id: 'olimpia',    n: 'Olimpia',            corto: 'OLI', c1: '#FFFFFF', c2: '#111111', prestigio: 3, rival: 'cerro' },
        { id: 'cerro',      n: 'Cerro Porteño',      corto: 'CER', c1: '#C8102E', c2: '#005CA9', prestigio: 3, rival: 'olimpia' },
        { id: 'ldu',        n: 'LDU de Quito',       corto: 'LDU', c1: '#FFFFFF', c2: '#C8102E', prestigio: 3, rival: 'barcelonasc' },
        { id: 'barcelonasc',n: 'Barcelona SC',       corto: 'BSC', c1: '#FFD100', c2: '#111111', prestigio: 3, rival: 'ldu' },
        { id: 'alianza',    n: 'Alianza Lima',       corto: 'ALI', c1: '#00294B', c2: '#FFFFFF', prestigio: 2, rival: 'universitario' },
        { id: 'universitario', n: 'Universitario',   corto: 'UNI', c1: '#FFF8DC', c2: '#8B0000', prestigio: 2, rival: 'alianza' }
      ]
    },
    esp: {
      n: 'LaLiga', pais: 'España', bandera: '🇪🇸', nivel: 9,
      copas: ['laliga', 'copaRey', 'supercopaEsp', 'champions', 'europaLeague', 'supercopaEur'],
      clubes: [
        { id: 'realmadrid', n: 'Real Madrid',     corto: 'RMA', c1: '#FFFFFF', c2: '#FFD100', prestigio: 5, rival: 'barcelona' },
        { id: 'barcelona',  n: 'FC Barcelona',    corto: 'BAR', c1: '#003087', c2: '#8B0000', prestigio: 5, rival: 'realmadrid' },
        { id: 'atletico',   n: 'Atlético de Madrid', corto: 'ATM', c1: '#C8102E', c2: '#FFFFFF', prestigio: 5, rival: 'realmadrid' },
        { id: 'athletic',   n: 'Athletic Club',   corto: 'ATH', c1: '#C8102E', c2: '#FFFFFF', prestigio: 4, rival: 'realsociedad' },
        { id: 'sevilla',    n: 'Sevilla',         corto: 'SEV', c1: '#FFFFFF', c2: '#C8102E', prestigio: 4, rival: 'betis' },
        { id: 'betis',      n: 'Real Betis',      corto: 'BET', c1: '#0B6E4F', c2: '#FFFFFF', prestigio: 3, rival: 'sevilla' },
        { id: 'realsociedad', n: 'Real Sociedad', corto: 'RSO', c1: '#005CA9', c2: '#FFFFFF', prestigio: 3, rival: 'athletic' },
        { id: 'valencia',   n: 'Valencia',        corto: 'VAL', c1: '#FFFFFF', c2: '#FF7F00', prestigio: 3, rival: 'villarreal' },
        { id: 'villarreal', n: 'Villarreal',      corto: 'VIL', c1: '#FFD100', c2: '#005CA9', prestigio: 3, rival: 'valencia' },
        { id: 'girona',     n: 'Girona',          corto: 'GIR', c1: '#C8102E', c2: '#FFFFFF', prestigio: 2, rival: 'barcelona' }
      ]
    },
    ing: {
      n: 'Premier League', pais: 'Inglaterra', bandera: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', nivel: 10,
      copas: ['premier', 'faCup', 'carabao', 'communityShield', 'champions', 'europaLeague', 'supercopaEur'],
      clubes: [
        { id: 'mancity',    n: 'Manchester City',  corto: 'MCI', c1: '#7EC8E3', c2: '#FFFFFF', prestigio: 5, rival: 'manutd' },
        { id: 'arsenal',    n: 'Arsenal',          corto: 'ARS', c1: '#C8102E', c2: '#FFFFFF', prestigio: 5, rival: 'tottenham' },
        { id: 'liverpool',  n: 'Liverpool',        corto: 'LIV', c1: '#C8102E', c2: '#C8102E', prestigio: 5, rival: 'manutd' },
        { id: 'manutd',     n: 'Manchester United',corto: 'MUN', c1: '#C8102E', c2: '#111111', prestigio: 4, rival: 'mancity' },
        { id: 'chelsea',    n: 'Chelsea',          corto: 'CHE', c1: '#003087', c2: '#FFFFFF', prestigio: 4, rival: 'tottenham' },
        { id: 'tottenham',  n: 'Tottenham',        corto: 'TOT', c1: '#FFFFFF', c2: '#00294B', prestigio: 4, rival: 'arsenal' },
        { id: 'newcastle',  n: 'Newcastle',        corto: 'NEW', c1: '#111111', c2: '#FFFFFF', prestigio: 3, rival: 'manutd' },
        { id: 'astonvilla', n: 'Aston Villa',      corto: 'AVL', c1: '#8B0000', c2: '#7EC8E3', prestigio: 3, rival: 'chelsea' },
        { id: 'westham',    n: 'West Ham',         corto: 'WHU', c1: '#8B0000', c2: '#7EC8E3', prestigio: 3, rival: 'tottenham' },
        { id: 'brighton',   n: 'Brighton',         corto: 'BHA', c1: '#005CA9', c2: '#FFFFFF', prestigio: 2, rival: 'westham' }
      ]
    },
    ita: {
      n: 'Serie A', pais: 'Italia', bandera: '🇮🇹', nivel: 8,
      copas: ['serieA', 'coppaItalia', 'supercoppa', 'champions', 'europaLeague', 'supercopaEur'],
      clubes: [
        { id: 'inter',      n: 'Inter de Milán', corto: 'INT', c1: '#005CA9', c2: '#111111', prestigio: 5, rival: 'milan' },
        { id: 'milan',      n: 'AC Milan',       corto: 'MIL', c1: '#C8102E', c2: '#111111', prestigio: 4, rival: 'inter' },
        { id: 'juventus',   n: 'Juventus',       corto: 'JUV', c1: '#FFFFFF', c2: '#111111', prestigio: 5, rival: 'inter' },
        { id: 'napoli',     n: 'Napoli',         corto: 'NAP', c1: '#7EC8E3', c2: '#FFFFFF', prestigio: 4, rival: 'juventus' },
        { id: 'roma',       n: 'Roma',           corto: 'ROM', c1: '#8B0000', c2: '#FF7F00', prestigio: 4, rival: 'lazio' },
        { id: 'lazio',      n: 'Lazio',          corto: 'LAZ', c1: '#7EC8E3', c2: '#FFFFFF', prestigio: 3, rival: 'roma' },
        { id: 'atalanta',   n: 'Atalanta',       corto: 'ATA', c1: '#005CA9', c2: '#111111', prestigio: 3, rival: 'milan' },
        { id: 'fiorentina', n: 'Fiorentina',     corto: 'FIO', c1: '#5B3E96', c2: '#FFFFFF', prestigio: 3, rival: 'juventus' }
      ]
    },
    ale: {
      n: 'Bundesliga', pais: 'Alemania', bandera: '🇩🇪', nivel: 8,
      copas: ['bundesliga', 'dfbPokal', 'supercopaAle', 'champions', 'europaLeague', 'supercopaEur'],
      clubes: [
        { id: 'bayern',     n: 'Bayern Múnich',    corto: 'BAY', c1: '#C8102E', c2: '#FFFFFF', prestigio: 5, rival: 'dortmund' },
        { id: 'dortmund',   n: 'Borussia Dortmund',corto: 'BVB', c1: '#FFD100', c2: '#111111', prestigio: 4, rival: 'bayern' },
        { id: 'leverkusen', n: 'Bayer Leverkusen', corto: 'B04', c1: '#C8102E', c2: '#111111', prestigio: 4, rival: 'dortmund' },
        { id: 'leipzig',    n: 'RB Leipzig',       corto: 'RBL', c1: '#FFFFFF', c2: '#C8102E', prestigio: 3, rival: 'bayern' },
        { id: 'stuttgart',  n: 'Stuttgart',        corto: 'VFB', c1: '#FFFFFF', c2: '#C8102E', prestigio: 3, rival: 'bayern' },
        { id: 'frankfurt',  n: 'Eintracht Frankfurt', corto: 'SGE', c1: '#111111', c2: '#C8102E', prestigio: 3, rival: 'stuttgart' }
      ]
    },
    fra: {
      n: 'Ligue 1', pais: 'Francia', bandera: '🇫🇷', nivel: 7,
      copas: ['ligue1', 'coupeFrance', 'trophee', 'champions', 'europaLeague', 'supercopaEur'],
      clubes: [
        { id: 'psg',        n: 'PSG',       corto: 'PSG', c1: '#00294B', c2: '#C8102E', prestigio: 5, rival: 'marsella' },
        { id: 'marsella',   n: 'Marsella',  corto: 'OM',  c1: '#FFFFFF', c2: '#7EC8E3', prestigio: 4, rival: 'psg' },
        { id: 'lyon',       n: 'Lyon',      corto: 'OL',  c1: '#FFFFFF', c2: '#005CA9', prestigio: 3, rival: 'marsella' },
        { id: 'monaco',     n: 'Mónaco',    corto: 'ASM', c1: '#C8102E', c2: '#FFFFFF', prestigio: 3, rival: 'psg' },
        { id: 'lille',      n: 'Lille',     corto: 'LIL', c1: '#C8102E', c2: '#00294B', prestigio: 3, rival: 'lyon' },
        { id: 'niza',       n: 'Niza',      corto: 'OGC', c1: '#C8102E', c2: '#111111', prestigio: 2, rival: 'monaco' }
      ]
    },
    eu2: {
      n: 'Ligas de Portugal y Países Bajos', pais: 'Europa', bandera: '🇪🇺', nivel: 6,
      copas: ['primeiraLiga', 'tacaPortugal', 'eredivisie', 'knvb', 'champions', 'europaLeague'],
      clubes: [
        { id: 'benfica',    n: 'Benfica',   corto: 'SLB', c1: '#C8102E', c2: '#FFFFFF', prestigio: 4, rival: 'porto' },
        { id: 'porto',      n: 'Porto',     corto: 'FCP', c1: '#005CA9', c2: '#FFFFFF', prestigio: 4, rival: 'benfica' },
        { id: 'sporting',   n: 'Sporting de Lisboa', corto: 'SCP', c1: '#0B6E4F', c2: '#FFFFFF', prestigio: 4, rival: 'benfica' },
        { id: 'ajax',       n: 'Ajax',      corto: 'AJX', c1: '#FFFFFF', c2: '#C8102E', prestigio: 4, rival: 'feyenoord' },
        { id: 'psv',        n: 'PSV',       corto: 'PSV', c1: '#C8102E', c2: '#FFFFFF', prestigio: 3, rival: 'ajax' },
        { id: 'feyenoord',  n: 'Feyenoord', corto: 'FEY', c1: '#C8102E', c2: '#FFFFFF', prestigio: 3, rival: 'ajax' }
      ]
    },
    exo: {
      n: 'Ligas destino', pais: 'Mundo', bandera: '🌍', nivel: 4,
      copas: ['mls', 'usOpenCup', 'saudiPro', 'kingsCup', 'ligaMx', 'copaMx'],
      clubes: [
        { id: 'intermiami', n: 'Inter Miami',  corto: 'MIA', c1: '#F5B6CD', c2: '#111111', prestigio: 3, rival: 'lagalaxy' },
        { id: 'lagalaxy',   n: 'LA Galaxy',    corto: 'LAG', c1: '#FFFFFF', c2: '#00294B', prestigio: 3, rival: 'intermiami' },
        { id: 'alnassr',    n: 'Al-Nassr',     corto: 'NAS', c1: '#FFD100', c2: '#005CA9', prestigio: 3, rival: 'alhilal' },
        { id: 'alhilal',    n: 'Al-Hilal',     corto: 'HIL', c1: '#005CA9', c2: '#FFFFFF', prestigio: 3, rival: 'alnassr' },
        { id: 'alittihad',  n: 'Al-Ittihad',   corto: 'ITT', c1: '#FFD100', c2: '#111111', prestigio: 3, rival: 'alhilal' },
        { id: 'america',    n: 'América',      corto: 'AME', c1: '#FFF8DC', c2: '#005CA9', prestigio: 4, rival: 'chivas' },
        { id: 'chivas',     n: 'Chivas',       corto: 'CHV', c1: '#C8102E', c2: '#FFFFFF', prestigio: 3, rival: 'america' },
        { id: 'monterrey',  n: 'Monterrey',    corto: 'MTY', c1: '#005CA9', c2: '#FFFFFF', prestigio: 3, rival: 'tigres' },
        { id: 'tigres',     n: 'Tigres',       corto: 'TIG', c1: '#FFD100', c2: '#005CA9', prestigio: 3, rival: 'monterrey' },
        { id: 'cruzazul',   n: 'Cruz Azul',    corto: 'CAZ', c1: '#005CA9', c2: '#FFFFFF', prestigio: 3, rival: 'america' }
      ]
    }
  };

  // orden de progresión de carrera (para ofertas)
  const ESCALERA = ['argB', 'argA', 'sud', 'bra', 'eu2', 'fra', 'ale', 'ita', 'esp', 'ing'];

  // ---------- NACIONES (Copa América + Mundial) ----------
  const NACIONES = [
    { id: 'ARG', n: 'Argentina', bandera: '🇦🇷', fuerza: 9, apodo: 'la Albiceleste' },
    { id: 'BRA', n: 'Brasil',    bandera: '🇧🇷', fuerza: 9, apodo: 'la Verdeamarela' },
    { id: 'URU', n: 'Uruguay',   bandera: '🇺🇾', fuerza: 7, apodo: 'la Celeste' },
    { id: 'COL', n: 'Colombia',  bandera: '🇨🇴', fuerza: 7, apodo: 'los Cafeteros' },
    { id: 'CHI', n: 'Chile',     bandera: '🇨🇱', fuerza: 5, apodo: 'la Roja' },
    { id: 'PAR', n: 'Paraguay',  bandera: '🇵🇾', fuerza: 5, apodo: 'la Albirroja' },
    { id: 'ECU', n: 'Ecuador',   bandera: '🇪🇨', fuerza: 6, apodo: 'la Tri' },
    { id: 'PER', n: 'Perú',      bandera: '🇵🇪', fuerza: 4, apodo: 'la Blanquirroja' },
    { id: 'BOL', n: 'Bolivia',   bandera: '🇧🇴', fuerza: 3, apodo: 'la Verde' },
    { id: 'VEN', n: 'Venezuela', bandera: '🇻🇪', fuerza: 4, apodo: 'la Vinotinto' },
    { id: 'MEX', n: 'México',    bandera: '🇲🇽', fuerza: 6, apodo: 'el Tri' },
    { id: 'USA', n: 'Estados Unidos', bandera: '🇺🇸', fuerza: 6, apodo: 'las Barras y Estrellas' }
  ];

  // potencias del resto del mundo (Mundial)
  const POTENCIAS = [
    { n: 'Francia',    bandera: '🇫🇷', fuerza: 9 },
    { n: 'Inglaterra', bandera: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', fuerza: 8 },
    { n: 'España',     bandera: '🇪🇸', fuerza: 9 },
    { n: 'Alemania',   bandera: '🇩🇪', fuerza: 8 },
    { n: 'Portugal',   bandera: '🇵🇹', fuerza: 8 },
    { n: 'Países Bajos', bandera: '🇳🇱', fuerza: 7 },
    { n: 'Italia',     bandera: '🇮🇹', fuerza: 7 },
    { n: 'Croacia',    bandera: '🇭🇷', fuerza: 6 },
    { n: 'Bélgica',    bandera: '🇧🇪', fuerza: 6 },
    { n: 'Marruecos',  bandera: '🇲🇦', fuerza: 6 },
    { n: 'Japón',      bandera: '🇯🇵', fuerza: 5 },
    { n: 'Senegal',    bandera: '🇸🇳', fuerza: 5 }
  ];

  // ---------- ESTRELLAS MUNDIALES (rivales del Balón de Oro, ficticias) ----------
  const ESTRELLAS = [
    { n: 'Kylian Marchand',  pais: '🇫🇷', pos: 'DEL' },
    { n: 'Erik Haugen',      pais: '🇳🇴', pos: 'DEL' },
    { n: 'Jude Barrington',  pais: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', pos: 'MED' },
    { n: 'Vini Braga',       pais: '🇧🇷', pos: 'EXT' },
    { n: 'Iker Sarmiento',   pais: '🇪🇸', pos: 'MED' },
    { n: 'Matteo Rinaldi',   pais: '🇮🇹', pos: 'DEL' },
    { n: 'Florian Wentz',    pais: '🇩🇪', pos: 'MED' },
    { n: 'Rodrigo Paes',     pais: '🇧🇷', pos: 'EXT' },
    { n: 'Ousmane Keita',    pais: '🇸🇳', pos: 'EXT' },
    { n: 'Lars van Dael',    pais: '🇳🇱', pos: 'DEF' },
    { n: 'Tomasz Lewicki',   pais: '🇵🇱', pos: 'DEL' },
    { n: 'Yannick Sauveterre', pais: '🇫🇷', pos: 'ARQ' }
  ];

  // ---------- NOMBRES (compañeros, DTs, periodistas) ----------
  const NOMBRES = ['Lautaro', 'Nahuel', 'Brian', 'Maxi', 'Tomás', 'Facundo', 'Iván', 'Kevin', 'Agustín', 'Ramiro',
    'Joaquín', 'Thiago', 'Enzo', 'Franco', 'Gonzalo', 'Lucas', 'Matías', 'Nicolás', 'Emiliano', 'Santiago',
    'Valentín', 'Bautista', 'Dylan', 'Ezequiel', 'Leandro', 'Marcos', 'Uriel', 'Axel', 'Gastón', 'Rodrigo'];
  const APELLIDOS = ['Sosa', 'Fernández', 'Godoy', 'Ledesma', 'Cabrera', 'Acuña', 'Villalba', 'Roldán', 'Ferreyra', 'Ojeda',
    'Cáceres', 'Aguirre', 'Benítez', 'Coronel', 'Duarte', 'Escobar', 'Farías', 'Giménez', 'Herrera', 'Ibarra',
    'Juárez', 'Luna', 'Medina', 'Núñez', 'Olivera', 'Paredes', 'Quiroga', 'Ríos', 'Silva', 'Toledo',
    'Vera', 'Zárate', 'Mansilla', 'Barrios', 'Pereyra', 'Maidana', 'Romero', 'Salvatierra', 'Ocampo', 'Bustos'];
  const APODOS_DT = ['el Ruso', 'el Turco', 'el Flaco', 'el Loco', 'el Profe', 'el Vasco', 'el Tano', 'el Gringo', 'el Chueco', 'el Míster'];

  // ---------- POSICIONES ----------
  const POSICIONES = {
    DEL: { n: 'Delantero',      icono: '⚽', desc: 'Vivís del gol. La red es tu idioma.' },
    EXT: { n: 'Extremo',        icono: '🎯', desc: 'Encarás, tirás caños y metés centros con veneno.' },
    MED: { n: 'Mediocampista',  icono: '🧠', desc: 'La pausa, el pase filtrado. El equipo juega a tu ritmo.' },
    DEF: { n: 'Defensor',       icono: '🛡️', desc: 'Acá no pasa nadie. Cruce, anticipo y salida limpia.' },
    ARQ: { n: 'Arquero',        icono: '🧤', desc: 'Del área para atrás, todo tuyo. Volás y salvás puntos.' }
  };

  const ARQUETIPOS = {
    potencia: { n: 'Potencia',  desc: 'Físico y velocidad por encima de todo.', fx: { fis: 6, rit: 5, tir: 1, pas: -2, reg: -2 } },
    tecnico:  { n: 'Técnico',   desc: 'Gambeta, pausa y pegada de potrero.',    fx: { reg: 6, pas: 4, tir: 2, fis: -4, def: -2 } },
    cerebral: { n: 'Cerebral',  desc: 'Lectura de juego. Siempre bien parado.', fx: { pas: 5, def: 4, rit: -2, reg: -1 } },
    completo: { n: 'Completo',  desc: 'Sin picos, sin agujeros. Base pareja.',  fx: { rit: 1, tir: 1, pas: 1, reg: 1, def: 1, fis: 1 } }
  };

  // ---------- LOOK (avatar) ----------
  const PIELES = ['#F5CBA7', '#E0AC69', '#C68642', '#8D5524', '#5C3317'];
  const PELOS = [
    { id: 'corto',   n: 'Corto' },
    { id: 'rapado',  n: 'Rapado' },
    { id: 'rulos',   n: 'Rulos' },
    { id: 'largo',   n: 'Melena' },
    { id: 'colita',  n: 'Colita' }
  ];
  const PELO_COLORES = ['#1A1110', '#4A2F23', '#8B5A2B', '#D9B380', '#3B3B3B'];

  // helpers de búsqueda
  const _clubIndex = {};
  Object.keys(LIGAS).forEach(lid => {
    LIGAS[lid].clubes.forEach(c => { c.liga = lid; _clubIndex[c.id] = c; });
  });

  window.DATA = {
    COMPETENCIAS, LIGAS, ESCALERA, NACIONES, POTENCIAS, ESTRELLAS,
    NOMBRES, APELLIDOS, APODOS_DT, POSICIONES, ARQUETIPOS,
    PIELES, PELOS, PELO_COLORES,
    club(id) { return _clubIndex[id]; },
    liga(id) { return LIGAS[id]; },
    comp(id) { return COMPETENCIAS[id] || { n: id, tipo: 'copa', peso: 20 }; },
    nacion(id) { return NACIONES.find(x => x.id === id); },
    nombreJugador() { return U.pick(NOMBRES) + ' ' + U.pick(APELLIDOS); },
    nombreDT() { return U.pick(APODOS_DT) + ' ' + U.pick(APELLIDOS); }
  };
})();
