// Contenidos de muestra para el piloto. Se validarán con la Corporación Cultural
// y personas que conocen la historia local antes de publicarlos oficialmente.
export const HITOS = [
  {
    id: 'monte-verde', n: '01', name: 'Monte Verde', tag: 'Los orígenes de nuestra historia', short: 'Orígenes',
    color: '#E07A3F', map: { x: 18, y: 30 },
    text: 'Uno de los sitios arqueológicos más importantes para comprender el poblamiento temprano de América. Sus primeros habitantes vivieron junto a un estero hace unos 14.500 años.',
    facts: [['Época', 'Hace unos 14.500 años'], ['En RA', 'Vivienda de madera y pieles, fogón y bosque'], ['Para descubrir', 'Cómo vivían los primeros habitantes']],
    guide: 'Hola, soy Aukan. Aquí vivieron grupos humanos hace miles de años. Rodea la vivienda: estaba hecha de madera y cubierta con pieles.',
    parts: ['Vivienda', 'Fogón', 'Bosque'],
    quiz: [
      { q: '¿Con qué materiales se cree que construían sus viviendas?', o: ['Piedra volcánica', 'Madera y pieles de animales', 'Ladrillos de adobe'], a: 1 },
      { q: '¿Por qué Monte Verde es importante para el continente?', o: ['Por su volcán', 'Ayuda a entender el poblamiento temprano de América', 'Fue la primera ciudad de Chile'], a: 1 }
    ]
  },
  {
    id: 'hito-cero', n: '02', name: 'Hito Cero', tag: 'El comienzo de la Carretera Austral', short: 'Ruta',
    color: '#3E9C93', map: { x: 84, y: 44 },
    text: 'Puerto Montt es el punto de partida de la Carretera Austral (Ruta 7), el camino que conecta e integra a la Patagonia chilena con el resto del país.',
    facts: [['Ruta', 'Ruta 7, Carretera Austral'], ['En RA', 'El hito y el camino que se pierde hacia el sur'], ['Para descubrir', 'Conectividad e integración territorial']],
    guide: 'Desde este punto comienza un camino muy largo hacia el sur. Mira cómo la ruta se pierde entre los cerros.',
    parts: ['Hito', 'Camino', 'Cerros'],
    quiz: [
      { q: '¿Qué región conecta la Carretera Austral?', o: ['El Norte Grande', 'La Patagonia', 'Isla de Pascua'], a: 1 },
      { q: '¿Qué número tiene la ruta de la Carretera Austral?', o: ['Ruta 5', 'Ruta 7', 'Ruta 68'], a: 1 }
    ]
  },
  {
    id: 'isla-tenglo', n: '03', name: 'Isla Tenglo', tag: 'Identidad, territorio y cultura', short: 'Isla',
    color: '#7FB685', map: { x: 52, y: 72 },
    text: 'Frente a la ciudad, al otro lado del canal Tenglo, la isla guarda historias de sus comunidades, tradiciones y paisajes, y una relación histórica con Puerto Montt.',
    facts: [['Ubicación', 'Frente a la costanera'], ['En RA', 'La isla, el canal, los botes y la cruz'], ['Para descubrir', 'Comunidades y tradiciones']],
    guide: 'Esta es la isla que ves desde la costanera. Acércate: en su cima está la cruz y en el canal navegan los botes.',
    parts: ['Isla', 'Botes', 'Cruz'],
    quiz: [
      { q: '¿Qué separa a la Isla Tenglo de la ciudad?', o: ['Un río', 'Un canal', 'Una carretera'], a: 1 },
      { q: '¿Qué se ve en lo alto de la isla?', o: ['Una cruz', 'Un faro', 'Un volcán'], a: 0 }
    ]
  },
  {
    id: 'casco-historico', n: '04', name: 'Casco histórico', tag: 'La ciudad y sus transformaciones', short: 'Casco',
    color: '#C9A227', map: { x: 44, y: 46 },
    text: 'Espacios emblemáticos, arquitectura en madera y fotografías que muestran cómo eran los lugares en el pasado. La catedral, frente a la Plaza de Armas, es uno de sus edificios más antiguos.',
    facts: [['Destacado', 'Catedral, Plaza de Armas'], ['En RA', 'Fachada del templo con sus columnas'], ['Para descubrir', 'Cómo cambió la ciudad']],
    guide: 'La catedral frente a la plaza es uno de los edificios más antiguos de la ciudad. Fíjate en sus columnas de madera.',
    parts: ['Catedral', 'Plaza', 'Árboles'],
    quiz: [
      { q: '¿Con qué material está construida la catedral de Puerto Montt?', o: ['Madera', 'Hormigón', 'Vidrio'], a: 0 },
      { q: '¿Frente a qué espacio está la catedral?', o: ['El terminal de buses', 'La Plaza de Armas', 'El puerto pesquero'], a: 1 }
    ]
  },
  {
    id: 'historia', n: '05', name: 'Una historia que nos conecta', tag: 'Relato general de la ciudad', short: 'Ciudad',
    color: '#5B8DB8', map: { x: 28, y: 54 },
    text: 'Fundación en 1853, llegada de colonos alemanes, desarrollo portuario, migraciones e identidad cultural: la historia de una ciudad que nació mirando al mar.',
    facts: [['Fundación', '12 de febrero de 1853'], ['En RA', 'Lancha, muelle y casas de colonos'], ['Para descubrir', 'Puerto, migraciones e identidad']],
    guide: 'Puerto Montt nació mirando al mar. Llegaron colonos, se construyó el muelle y la ciudad creció alrededor del puerto.',
    parts: ['Lancha', 'Muelle', 'Casas'],
    quiz: [
      { q: '¿En qué año se fundó Puerto Montt?', o: ['1810', '1853', '1910'], a: 1 },
      { q: '¿Hacia dónde creció la ciudad desde su origen?', o: ['Alrededor del puerto', 'Hacia el desierto', 'Sobre un volcán'], a: 0 }
    ]
  }
];
