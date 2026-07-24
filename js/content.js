/* ============================================================
   FULBOLITO — content.js
   Eventos aleatorios, decisiones doradas, entrevistas,
   tienda (con potenciadores dorados) y cartas coleccionables.

   fx = { moral, forma, fama, dinero, quimica,
          rel:{dt,vestuario,hinchada,prensa,familia},
          attr:{rit,tir,pas,reg,def,fis}, lesion:semanas, flag:'x' }
   ============================================================ */
(function () {
  'use strict';

  // ---------------- EVENTOS ALEATORIOS ----------------
  // cond(p) decide si puede aparecer. peso = probabilidad relativa.
  const EVENTOS = [
    {
      id: 'botines-rotos', icon: '👟', t: 'Botines para el debut',
      d: 'Se te rompieron los botines en la práctica y el club no cubre unos nuevos. El utilero te ofrece unos usados de la reserva.',
      cond: p => p.edad <= 19 && p.dinero < 50000, peso: 3,
      ops: [
        { t: 'Usar los de la reserva', fx: { moral: -4, rel: { vestuario: 6 } }, res: 'Te quedan grandes, pero el utilero te banca desde ese día. En el vestuario cae bien la humildad.' },
        { t: 'Gastar tus ahorros', fx: { dinero: -15000, forma: 4, moral: 3 }, res: 'Duele el bolsillo, pero entrás a la cancha pisando firme.' },
        { t: 'Pedirle plata a tu familia', fx: { rel: { familia: -8 }, forma: 4 }, res: 'Tu vieja hace magia otra vez. Prometés devolverlo con el primer contrato.' }
      ]
    },
    {
      id: 'panaderia', icon: '🥖', t: 'El pibe de la panadería',
      d: 'En el barrio te reconocen: el panadero te fía las facturas y te pide una camiseta para colgar en el local.',
      cond: p => p.fama < 40 && p.nacion === 'ARG', peso: 3,
      ops: [
        { t: 'Regalarle la camiseta firmada', fx: { rel: { hinchada: 8 }, fama: 2 }, res: 'La foto con el panadero se hace viral en el barrio. Sos de acá.' },
        { t: 'Decirle que no tenés', fx: { rel: { hinchada: -5 } }, res: 'Se corre la bola de que te agrandaste. En el barrio la memoria es larga.' }
      ]
    },
    {
      id: 'invitacion-joda', icon: '🎉', t: 'Joda un jueves a la noche',
      d: 'Los referentes del plantel te invitan a un cumpleaños. El sábado jugás de titular.',
      cond: p => p.edad <= 26, peso: 5,
      ops: [
        { t: 'Ir un rato y volver temprano', fx: { rel: { vestuario: 6 }, quimica: 3 }, res: 'Caíste, saludaste, te fuiste a las doce. El grupo te suma y vos dormís ocho horas.' },
        { t: 'Quedarte hasta el final', sub: 'Riesgo alto', fx: { rel: { vestuario: 10 }, quimica: 5 }, riesgo: { p: 0.45, fxMal: { forma: -12, moral: -5, rel: { dt: -10 } }, resMal: 'Te vieron salir a las 6. El DT te espera con la plancha de video: al banco.' }, res: 'Zafaste. Nadie sacó fotos y el sábado la rompiste igual. Leyenda de vestuario.' },
        { t: 'No ir, a dormir', fx: { forma: 5, rel: { vestuario: -6 } }, res: 'Profesional. Aunque en el grupo de WhatsApp quedaste como "el señor".' }
      ]
    },
    {
      id: 'lesion-companero', icon: '🩹', t: 'Se lesionó el titular',
      d: p => 'El titular en tu puesto se rompió los ligamentos. El DT te mira en la práctica: "¿Estás para jugar el finde, pibe?"',
      cond: p => !p.titular, peso: 6,
      ops: [
        { t: '"Estoy para romperla"', fx: { flag: 'titular', moral: 8, rel: { dt: 5 }, forma: 3 }, res: 'Te ganaste el puesto de una. Ahora hay que sostenerlo.' },
        { t: '"Estoy, pero me falta ritmo"', fx: { rel: { dt: 8 }, moral: 2 }, res: 'El DT valora la honestidad. Te da minutos de a poco, sin quemarte.' }
      ]
    },
    {
      id: 'oferta-sponsor', icon: '📸', t: 'Sponsor de botines',
      d: p => 'Una marca deportiva te ofrece ' + U.money(Math.round(50000 + p.fama * 4000)) + ' por temporada para usar sus botines. El tema: son duros como un adoquín.',
      cond: p => p.fama >= 25, peso: 4,
      ops: [
        { t: 'Firmar igual', fx: { moral: 2 }, efecto: 'sponsorBotines', res: 'La plata entra todos los años. Tus gambetas, un poquito menos finas.' },
        { t: 'Rechazar: primero el juego', fx: { fama: 3, rel: { hinchada: 4 } }, res: '"Juego con lo que me hace bien", dijiste. A la gente le encantó.' }
      ]
    },
    {
      id: 'periodista-picante', icon: '🎤', t: 'Operación en la prensa',
      d: 'Un panelista dice que salís de noche y que "no te da el físico". Es mentira, pero el video tiene un millón de vistas.',
      cond: p => p.fama >= 30, peso: 5,
      ops: [
        { t: 'Responder con un gol (silencio)', fx: { moral: 4, rel: { prensa: 2 }, forma: 2 }, res: 'No dijiste nada. El finde festejaste mirando a la cámara del programa. Golazo doble.' },
        { t: 'Contestarle en redes', fx: { fama: 5, rel: { prensa: -12 } }, riesgo: { p: 0.35, fxMal: { moral: -6, rel: { dt: -6, prensa: -15 } }, resMal: 'Tu descargo escaló al prime time. El club te pide "bajar el perfil". Semana larga.' }, res: 'Tu respuesta fue tan filosa que hasta el panelista se rio. Ganaste la batalla.' },
        { t: 'Llamarlo en privado', fx: { rel: { prensa: 8 } }, res: 'Charla de una hora. Ahora el tipo te banca al aire. La política también se juega.' }
      ]
    },
    {
      id: 'clausula-gym', icon: '🏋️', t: 'Doble turno',
      d: 'El preparador físico te propone doble turno de gimnasio durante dos meses. Vas a estar molido, pero el salto físico es real.',
      cond: p => p.edad <= 29, peso: 5,
      ops: [
        { t: 'Meterle doble turno', fx: { attr: { fis: 2, rit: 1 }, forma: -6 }, res: 'Dos meses a pura pesa y bicicleta. Terminás fundido pero con otro cuerpo.' },
        { t: 'Mantener la carga normal', fx: { forma: 2 }, res: 'Preferís llegar fresco a los partidos. Razonable.' }
      ]
    },
    {
      id: 'familiar-entradas', icon: '🎟️', t: 'Todos quieren entradas',
      d: 'Entre primos, tíos y amigos del barrio te piden 25 entradas para el domingo. El club te da 4.',
      cond: p => p.fama >= 15, peso: 4,
      ops: [
        { t: 'Comprar las 21 que faltan', fx: { dinero: -8000, rel: { familia: 8, hinchada: 3 } }, res: 'La tribuna tuvo tu propia hinchada familiar. Se escuchó tu apellido en el gol.' },
        { t: 'Repartir las 4 y pedir perdón', fx: { rel: { familia: -5 } }, res: 'Tu tío no te habla por dos semanas. Después se le pasa. Siempre se le pasa.' }
      ]
    },
    {
      id: 'perro', icon: '🐕', t: 'Un pichicho en la puerta del predio',
      d: 'Hace tres días que un perro te espera en la puerta del entrenamiento. Los utileros ya le pusieron nombre: se llama como vos.',
      cond: () => true, peso: 3,
      ops: [
        { t: 'Adoptarlo', fx: { moral: 8, fama: 3 }, res: 'Ahora tenés un socio que no te critica los partidos. La foto rompió las redes.' },
        { t: 'Dejarlo en el predio', fx: { moral: 2, rel: { vestuario: 3 } }, res: 'Quedó de mascota del plantel. Cada vez que entra a la cancha, es cábala de triunfo.' }
      ]
    },
    {
      id: 'cabala', icon: '🧦', t: 'La cábala',
      d: 'Venís de tres partidos enormes usando las mismas medias sin lavar. El utilero amenaza con quemarlas.',
      cond: p => p.forma >= 70, peso: 3,
      ops: [
        { t: 'Defender la cábala', fx: { moral: 4, rel: { vestuario: 2 } }, res: 'Las medias siguen. El olor también. La racha, veremos.' },
        { t: 'Lavarlas y confiar en el juego', fx: { forma: 1 }, res: 'La cábala era tu zurda, no las medias. Maduraste.' }
      ]
    },
    {
      id: 'contractura', icon: '⚠️', t: 'Molestia en el isquio',
      d: 'Sentiste un tirón en la última práctica. El clásico es en cuatro días.',
      cond: p => true, peso: 5,
      ops: [
        { t: 'Infiltrarte y jugar', sub: 'Riesgo de rotura', fx: { moral: 3, rel: { hinchada: 5, dt: 4 } }, riesgo: { p: 0.4, fxMal: { lesion: 6, moral: -10 }, resMal: 'A los 20 minutos sentiste el pinchazo. Rotura fibrilar: seis semanas afuera.' }, res: 'Jugaste vendado y ni se notó. Guapo se nace.' },
        { t: 'Parar y recuperarte', fx: { forma: 3, rel: { hinchada: -3 } }, res: 'Te perdiste el clásico pero volviste entero. El cuerpo es tu herramienta.' }
      ]
    },
    {
      id: 'juvenil-idolo', icon: '🧒', t: 'El pibe de la pensión',
      d: 'Un juvenil de 15 te confiesa que tiene tu póster en la pensión. Está triste: no le dan minutos y extraña a la familia.',
      cond: p => p.edad >= 22 && p.fama >= 30, peso: 4,
      ops: [
        { t: 'Llevarlo a cenar y aconsejarlo', fx: { rel: { vestuario: 8 }, moral: 5, quimica: 3 }, res: 'Le contaste tus años de pensión. Dos años después te lo cruzás en Primera: "Gracias, capitán".' },
        { t: 'Palmada y a seguir', fx: {}, res: 'No es tu problema, pensás. El fútbol a veces es así de frío.' }
      ]
    },
    {
      id: 'cambio-dt', icon: '📋', t: 'Nuevo DT, borrón y cuenta nueva',
      d: p => 'Echaron al técnico. Llega ' + DATA.nombreDT() + ', que juega con línea de cinco y no te conoce.',
      cond: p => p.temporadaN >= 2, peso: 5,
      ops: [
        { t: 'Reunirte con él el primer día', fx: { rel: { dt: 10 } }, res: '"Me gusta la gente de frente", te dice. Arrancás con un pie adentro.' },
        { t: 'Hablar en la cancha', fx: { forma: 3, rel: { dt: 2 } }, riesgo: { p: 0.3, fxMal: { flag: 'suplente', rel: { dt: -5 }, moral: -6 }, resMal: 'Tu primer amistoso fue flojo y el nuevo DT arrancó con otro equipo. A remarla.' }, res: 'Dos golazos en la pretemporada. No hubo nada que explicar.' }
      ]
    },
    {
      id: 'documental', icon: '🎬', t: 'Documental sobre tu vida',
      d: 'Una productora quiere filmar tu historia: del potrero a Primera. Te siguen con cámaras seis meses.',
      cond: p => p.fama >= 55 && p.edad >= 24, peso: 3,
      ops: [
        { t: 'Aceptar', fx: { fama: 10, dinero: 250000 }, riesgo: { p: 0.3, fxMal: { rel: { vestuario: -8 }, moral: -4 }, resMal: 'Las cámaras en el vestuario cayeron pésimo. "Acá se viene a laburar", dijo el capitán.' }, res: 'El documental fue furor. Hasta tu abuela tiene escenas. La marca personal explota.' },
        { t: 'Rechazar', fx: { rel: { vestuario: 5 }, moral: 2 }, res: '"Mi historia la escribo en la cancha." El plantel valora que no haya circo.' }
      ]
    },
    {
      id: 'penal-discusion', icon: '😤', t: '¿Quién patea?',
      d: 'Penal a favor en el minuto 89. El delantero referente agarra la pelota, pero vos venís enchufado y la gente grita tu nombre.',
      cond: p => p.pos !== 'ARQ' && p.forma >= 65, peso: 4,
      ops: [
        { t: 'Pedirla con autoridad', fx: { moral: 5 }, riesgo: { p: 0.35, fxMal: { rel: { vestuario: -10 }, moral: -5 }, resMal: 'La discusión se vio en toda la tribuna. Pateaste, gol... pero el referente no te habla.' }, res: 'Te la dio. La clavaste al ángulo. Ahora los penales son tuyos.' },
        { t: 'Dejársela al referente', fx: { rel: { vestuario: 8 }, quimica: 4 }, res: 'La metió y te señaló: "Este pibe entiende todo". El grupo por encima del ego.' }
      ]
    },
    {
      id: 'barrio-inundado', icon: '🌧️', t: 'Se inundó el barrio',
      d: 'Temporal en tu barrio de infancia. El club de baby donde arrancaste quedó bajo el agua.',
      cond: p => p.dinero >= 100000, peso: 3,
      ops: [
        { t: 'Donar y organizar la colecta', fx: { dinero: -80000, fama: 8, rel: { hinchada: 10, familia: 6 }, moral: 6 }, res: 'Pusiste plata, camiones y la cara. El club de baby tiene cancha nueva y tu nombre en la pared.' },
        { t: 'Donar en silencio', fx: { dinero: -40000, moral: 6, rel: { familia: 4 } }, res: 'Nadie lo supo, salvo los que importan. Dormís en paz.' },
        { t: 'No involucrarte', fx: { moral: -4, rel: { hinchada: -6 } }, res: 'En el barrio se enteraron igual de que no apareciste. Silencio incómodo.' }
      ]
    },
    {
      id: 'racha-seca', icon: '🥶', t: 'Sequía',
      d: p => (p.pos === 'ARQ' ? 'Tres partidos comiéndote goles evitables. Las redes piden al suplente.' : 'Ocho partidos sin gritar un gol. Las redes están lapidarias y el eco llega al vestuario.'),
      cond: p => p.forma <= 45, peso: 6,
      ops: [
        { t: 'Quedarte a practicar definición', fx: { forma: 8, attr: { tir: 1 }, moral: 3 }, res: 'Cien tiros extra por día durante dos semanas. La sequía se corta con laburo.' },
        { t: 'Desconectarte de las redes', fx: { moral: 8 }, res: 'Borraste las apps. De pronto el fútbol vuelve a ser una pelota y un arco.' },
        { t: 'Hablar con un psicólogo deportivo', fx: { moral: 10, forma: 4, dinero: -10000 }, res: 'Dos sesiones y entendiste: el gol es consecuencia, no obsesión.' }
      ]
    },
    {
      id: 'capitania', icon: '©️', t: 'La cinta',
      d: 'Se va el capitán del equipo. El DT te ofrece la cinta a vos... pero hay un referente de mil batallas que la espera.',
      cond: p => p.edad >= 24 && p.rel.vestuario >= 30 && !p.capitan, peso: 4,
      ops: [
        { t: 'Aceptar la capitanía', fx: { flag: 'capitan', fama: 6, moral: 6 }, riesgo: { p: 0.3, fxMal: { rel: { vestuario: -8 } }, resMal: 'El referente sonrió en la foto y te bajó el pulgar en la interna. Vas a tener que ganarte al grupo.' }, res: 'El referente fue el primero en abrazarte: "Te toca, pibe". Capitán con bendición.' },
        { t: 'Cedérsela al referente', fx: { rel: { vestuario: 12 }, quimica: 5 }, res: 'Gesto enorme. Desde ese día, en el vestuario tu palabra vale doble.' }
      ]
    },
    {
      id: 'hincha-tatuaje', icon: '💉', t: 'Te tatuaron',
      d: 'Un hincha se tatuó tu cara en el brazo. El tatuaje... no salió muy parecido. Es viral.',
      cond: p => p.fama >= 45, peso: 3,
      ops: [
        { t: 'Invitarlo a conocerte', fx: { fama: 6, rel: { hinchada: 8 }, moral: 4 }, res: 'La foto de los dos —vos y tu versión cubista— dio la vuelta al mundo. Ídolo total.' },
        { t: 'Reírte en redes', fx: { fama: 3, rel: { hinchada: 2 } }, res: '"Me hubiera gustado salir con más pelo", tuiteaste. 500 mil likes.' }
      ]
    },
    {
      id: 'oferta-arreglo', icon: '🕶️', t: 'Propuesta oscura',
      d: 'Un tipo trajeado te espera en el estacionamiento: ofrece medio millón por "aflojarle" al descenso rival la última fecha.',
      cond: p => p.ligaId === 'argB' || p.ligaId === 'argA', peso: 2,
      ops: [
        { t: 'Denunciarlo', fx: { fama: 8, rel: { prensa: 8, hinchada: 8 }, moral: 5 }, res: 'Tu denuncia destapó una red de apuestas. Te llamaron "el jugador limpio". Orgullo.' },
        { t: 'Echarlo sin escándalo', fx: { moral: 3 }, res: 'Le dijiste que no sin dar nombres. Preferís no meterte en ese barro.' },
        { t: 'Aceptar', sub: 'Muy peligroso', fx: { dinero: 500000 }, riesgo: { p: 0.6, fxMal: { fama: -30, rel: { hinchada: -40, prensa: -20, dt: -20 }, moral: -15, flag: 'escandalo' }, resMal: 'Se filtró el audio. Escándalo nacional, sanción y tu apellido manchado para siempre.' }, res: 'Nadie se enteró. Pero vos sabés. Y eso también pesa.' }
      ]
    },
    {
      id: 'seleccion-rumor', icon: '📞', t: 'Rumor de convocatoria',
      d: p => 'Un periodista publica que estás en la prelista de ' + (DATA.nacion(p.nacion) || { n: 'tu selección' }).n + '. Tu teléfono explota.',
      cond: p => p.fama >= 50 && !p.seleccionado, peso: 4,
      ops: [
        { t: 'Bajarle el precio: "Estoy enfocado en el club"', fx: { rel: { dt: 5 }, moral: 3 }, res: 'Respuesta de manual, cabeza fría. El llamado, si tiene que llegar, llega.' },
        { t: 'Ilusionarte en público', fx: { fama: 4 }, riesgo: { p: 0.4, fxMal: { moral: -8, rel: { prensa: -4 } }, resMal: 'La lista salió y no estabas. Los memes duraron dos semanas.' }, res: 'Y un día pasó: tu nombre en la lista. La foto de tu vieja llorando es historia familiar.' }
      ]
    },
    {
      id: 'auto-primerizo', icon: '🚗', t: 'El primer auto',
      d: 'Cobraste tu primer contrato serio. En la concesionaria te tientan con un deportivo que cuesta medio año de sueldo.',
      cond: p => p.edad <= 22 && p.dinero >= 60000 && !p.compras.includes('autoDeportivo'), peso: 4,
      ops: [
        { t: 'Comprar el deportivo', fx: { dinero: -50000, fama: 4, moral: 5, rel: { dt: -4 } }, res: 'Entraste al predio a pura música. El DT te miró por encima de los lentes. Mensaje recibido... o no.' },
        { t: 'Un usado confiable', fx: { dinero: -12000, moral: 3, rel: { familia: 4 } }, res: 'Un autito digno. Tu viejo lo revisó entero y aprobó con orgullo de mecánico.' },
        { t: 'Seguir en bondi', fx: { rel: { hinchada: 6 }, moral: 2 }, res: 'La foto tuya en el 60 con el bolso del club es puro barrio. La gente te ama por eso.' }
      ]
    },
    {
      id: 'gol-mano', icon: '🖐️', t: 'Gol con la mano',
      d: 'La metiste con el puño en el minuto 90 y el árbitro no la vio. Los rivales explotan. El VAR no existe en esta categoría.',
      cond: p => p.pos !== 'ARQ' && p.ligaId === 'argB', peso: 3,
      ops: [
        { t: 'Confesarle al árbitro', fx: { fama: 6, rel: { prensa: 10, hinchada: -6 }, moral: 4 }, res: 'Anularon el gol. Perdieron el partido. Pero saliste en todos lados como ejemplo mundial de fair play.' },
        { t: 'Festejar como si nada', fx: { rel: { hinchada: 8, prensa: -5 } }, res: '"La mano de Dios existe y es zurda", tituló un diario. Polémica eterna, gol eterno.' }
      ]
    },
    {
      id: 'intercambio-camiseta', icon: '👕', t: 'La camiseta del ídolo',
      d: p => 'Jugaste contra tu ídolo de la infancia. Al final del partido, te hace señas: quiere cambiar camisetas con VOS.',
      cond: p => p.fama >= 40, peso: 3,
      ops: [
        { t: 'Cambiar y pedirle una foto', fx: { moral: 10, fama: 3 }, res: 'La tenés enmarcada en el living. Hay días que todavía no lo podés creer.' },
        { t: 'Regalarle la tuya firmada', fx: { fama: 5, moral: 6 }, res: '"Guardala, que va a valer", le dijiste. Se rio. La guardó. Años después la mostró en una entrevista.' }
      ]
    },
    {
      id: 'contrato-renovacion-baja', icon: '📄', t: 'Renovación a la baja',
      d: 'El club está en crisis económica y te pide renovar con una rebaja del 20% "por amor a la camiseta".',
      cond: p => p.temporadaN >= 3 && p.rel.hinchada >= 20, peso: 3,
      ops: [
        { t: 'Aceptar la rebaja', fx: { rel: { hinchada: 12, vestuario: 6 }, moral: 3 }, efecto: 'rebajaSueldo', res: 'La bandera con tu cara apareció el domingo: "GRACIAS POR QUEDARTE". No tiene precio. Bueno, sí: -20%.' },
        { t: 'Negociar duro', fx: { dinero: 0, rel: { hinchada: -6 } }, res: 'Mantuviste tu sueldo. Los dirigentes te miran distinto. El fútbol es negocio, dicen.' }
      ]
    },
    {
      id: 'asado-plantel', icon: '🥩', t: 'El asado de la concentración',
      d: 'Hay interna en el vestuario: dos grupos que no se hablan. Sos de los pocos que cae bien en ambos.',
      cond: p => p.rel.vestuario >= 10, peso: 4,
      ops: [
        { t: 'Organizar un asado y sentarlos juntos', fx: { quimica: 10, rel: { vestuario: 10 }, dinero: -3000 }, res: 'Dos horas de vacío y guitarra. Al final cantaban todos juntos. La química se cocina a las brasas.' },
        { t: 'No meterte', fx: { quimica: -5 }, res: 'La interna escaló y el DT tuvo que intervenir. El equipo se resintió en la cancha.' }
      ]
    },
    {
      id: 'botines-nino', icon: '🎁', t: 'Los botines del pibito',
      d: 'Después del partido, un nene de la tribuna te pide los botines. Son tus únicos botines buenos.',
      cond: p => p.fama <= 60, peso: 3,
      ops: [
        { t: 'Dárselos', fx: { rel: { hinchada: 8 }, moral: 5, dinero: -8000 }, res: 'El video del pibe llorando de alegría llegó a la TV. Mañana comprás otros. Esto no se compra.' },
        { t: 'Darle la camiseta', fx: { rel: { hinchada: 4 }, moral: 3 }, res: 'Sonrisa de oreja a oreja igual. Los botines los necesitás para el martes.' }
      ]
    },
    {
      id: 'mercado-agente', icon: '🤵', t: 'El representante estrella',
      d: 'Un agente top te quiere en su cartera: promete Europa en dos años, pero se lleva el 15% y maneja todo él.',
      cond: p => p.fama >= 35 && !p.compras.includes('agenteTop'), peso: 4,
      ops: [
        { t: 'Firmar con él', fx: { flag: 'agenteTop', fama: 4 }, res: 'Bienvenido al mercado grande. Tu nombre empieza a sonar en pasillos que ni conocías.' },
        { t: 'Seguir con tu tío como agente', fx: { rel: { familia: 8 }, moral: 3 }, res: 'Tu tío no sabe inglés pero nunca te va a vender humo. La familia primero.' }
      ]
    },
    {
      id: 'nutricion', icon: '🥗', t: 'La dieta',
      d: 'El nutricionista del club te muestra tus análisis: demasiadas milanesas. Propone un plan estricto.',
      cond: p => p.edad >= 20, peso: 4,
      ops: [
        { t: 'Plan estricto', fx: { attr: { fis: 1, rit: 1 }, forma: 5, moral: -3 }, res: 'Tres meses sin milanesa de la vieja. Sufriste. Pero volás en la cancha.' },
        { t: 'Plan flexible', fx: { forma: 2, moral: 2 }, res: 'Milanesa solo los domingos post-partido. Equilibrio rioplatense.' }
      ]
    },
    {
      id: 'redes-sociales', icon: '📱', t: 'Community manager',
      d: 'Te ofrecen profesionalizar tus redes: contenido diario, sponsors, "marca personal". A cambio de tu tiempo libre.',
      cond: p => p.fama >= 40 && p.edad >= 20, peso: 3,
      ops: [
        { t: 'Armar el equipo de contenido', fx: { fama: 8, dinero: 100000, forma: -3 }, res: 'Tu Instagram triplicó seguidores. A veces extrañás sacar fotos borrosas del mate.' },
        { t: 'Redes caseras como siempre', fx: { rel: { hinchada: 4 }, moral: 3 }, res: 'Tus stories del asado familiar tienen más alma que cualquier campaña. La gente lo nota.' }
      ]
    },
    {
      id: 'frio-europa', icon: '🥶', t: 'El invierno europeo',
      d: 'Menos siete grados, de noche a las cinco de la tarde, y el mate no rinde igual. Extrañás todo.',
      cond: p => ['esp', 'ing', 'ita', 'ale', 'fra', 'eu2'].includes(p.ligaId) && p.temporadaEnClub <= 1, peso: 6,
      ops: [
        { t: 'Traer a la familia', fx: { dinero: -60000, moral: 12, rel: { familia: 10 } }, res: 'Llegó tu vieja con dos valijas: una de ropa y una de yerba. Se acabó la tristeza.' },
        { t: 'Meterte de lleno en el club', fx: { quimica: 8, forma: 4, rel: { familia: -5 } }, res: 'Aprendiste el idioma, cenás con compañeros. El club es tu nueva familia... aunque la de verdad extraña.' },
        { t: 'Aguantar en soledad', fx: { moral: -8 }, riesgo: { p: 0.4, fxMal: { forma: -8, moral: -12 }, resMal: 'La cabeza te jugó en contra. Tres meses grises dentro y fuera de la cancha.' }, res: 'Te hiciste fuerte solo. Lo que no te mata te da temple de acero.' }
      ]
    },
    {
      id: 'idioma', icon: '🗣️', t: 'La conferencia en otro idioma',
      d: 'El club te pide dar tu primera conferencia de prensa en el idioma local. Apenas sabés pedir un café.',
      cond: p => ['ing', 'ita', 'ale', 'fra', 'eu2'].includes(p.ligaId) && p.temporadaEnClub === 0, peso: 5,
      ops: [
        { t: 'Intentarlo igual, con errores', fx: { fama: 5, rel: { prensa: 8, hinchada: 6 } }, res: 'Dijiste "estoy muy feliz de estar acá" mezclando tres idiomas. Los hinchas locales te adoptaron al instante.' },
        { t: 'Hablar con intérprete', fx: { rel: { prensa: 2 } }, res: 'Prolijo y seguro. Aunque el titular fue "el argentino que no habla".' }
      ]
    },
    {
      id: 'volver-idolo', icon: '🏠', t: 'El llamado del club de tus amores',
      d: p => 'Tu primer club está peleando el descenso y te llama el presidente: "Volvé, el barrio te necesita". Ganás 10 veces más donde estás.',
      cond: p => p.edad >= 30 && p.clubOrigen && p.clubId !== p.clubOrigen && p.fama >= 60, peso: 3,
      ops: [
        { t: 'Volver a casa', fx: { flag: 'volverOrigen', moral: 10, fama: 8, rel: { hinchada: 20 } }, res: 'El día de tu vuelta hubo banderas desde la ruta. No fue una transferencia: fue una fiesta popular.' },
        { t: 'Quedarte donde estás', fx: { dinero: 0, moral: -3 }, res: 'Decisión fría, lógica. Pero cada vez que ves los resultados del ascenso, algo te pincha.' }
      ]
    },
    {
      id: 'lesion-larga-apoyo', icon: '🏥', t: 'La rodilla dijo basta',
      d: 'Rotura de meniscos en una jugada tonta de entrenamiento. Cuatro meses afuera, mínimo.',
      cond: p => p.temporadaN >= 4, peso: 2,
      ops: [
        { t: 'Recuperación intensiva premium', fx: { dinero: -120000, lesion: 12, moral: -5 }, res: 'Cuatro meses de doble turno de kinesiología. Volviste antes y mejor de lo esperado.' },
        { t: 'Recuperación estándar', fx: { lesion: 18, moral: -8 }, res: 'El camino largo. Aprendiste a mirar fútbol desde afuera y a valorar cada minuto en cancha.' }
      ]
    },
    {
      id: 'numero-10', icon: '🔟', t: 'La camiseta número 10',
      d: 'Se liberó la 10 del club. El DT dice que es tuya si la querés. Es LA camiseta: la que usaron los ídolos.',
      cond: p => p.pos !== 'ARQ' && p.pos !== 'DEF' && p.fama >= 45 && p.dorsal !== 10 && p.edad >= 21, peso: 3,
      ops: [
        { t: 'Ponerte la 10', fx: { flag: 'dorsal10', fama: 6, moral: 5 }, riesgo: { p: 0.3, fxMal: { forma: -6, rel: { prensa: -5 } }, resMal: 'Los primeros meses la 10 pesó como una mochila de cemento. "No está a la altura", titulan.' }, res: 'La 10 en tu espalda y el estadio coreando tu nombre. Naciste para esto.' },
        { t: 'Seguir con tu número', fx: { moral: 3 }, res: 'Tu número, tu historia. Las camisetas pesadas se ganan, no se piden.' }
      ]
    }
  ];

  // ---------------- EVENTOS POR ETAPA DE CARRERA ----------------
  const ETAPA_EVENTOS = [
    // --- pibe (16-19) ---
    {
      id: 'pension', icon: '🛏️', t: 'La pensión de noche',
      d: 'Las luces se apagan a las once. Escuchás a un compañerito llorar bajito: extraña. Vos también, aunque no lo digas.',
      cond: p => p.edad <= 18, peso: 6,
      ops: [
        { t: 'Hablarle hasta que se duerma', fx: { rel: { vestuario: 8 }, moral: 3, quimica: 3 }, res: 'Le contaste de tu barrio, él del suyo. Diez años después van a ser padrinos de los hijos del otro.' },
        { t: 'Llamar a tu vieja vos también', fx: { rel: { familia: 8 }, moral: 6 }, res: '"¿Comiste bien?" Sí, má. "¿Estás abrigado?" Sí, má. Cortaste con los ojos mojados y el corazón lleno.' },
        { t: 'Taparte la cabeza con la almohada', fx: { forma: 2, moral: -3 }, res: 'Mañana hay que entrenar. El profesionalismo a veces es frío como una pensión en julio.' }
      ]
    },
    {
      id: 'colegio', icon: '📚', t: 'El secundario a medio terminar',
      d: 'Entre dobles turnos y viajes te quedaron materias colgadas. Tu vieja quiere el título. El club quiere goles.',
      cond: p => p.edad <= 18, peso: 5,
      ops: [
        { t: 'Terminar de noche, cueste lo que cueste', fx: { attr: { pas: 1 }, rel: { familia: 10 }, forma: -3 }, res: 'Un año de bostezos dobles. El día que mostraste el título, tu vieja lloró más que en tu debut.' },
        { t: 'Dejarlo para después', fx: { forma: 3, rel: { familia: -8 } }, res: '"Después" en el fútbol es una palabra peligrosa. Tu vieja no dijo nada, que es la peor manera de decir todo.' }
      ]
    },
    {
      id: 'primer-sueldo', icon: '💸', t: 'El primer sueldo de verdad',
      d: p => 'Cobraste tu primer sueldo profesional entero. No es fortuna, pero es TUYO. Lo mirás en la app del banco como si fuera un cuadro.',
      cond: p => p.edad <= 19 && p.temporadaN <= 2, peso: 6,
      ops: [
        { t: 'Dárselo entero a tu vieja', fx: { rel: { familia: 12 }, moral: 8 }, res: 'Se lo dejaste abajo del azucarero, como hacía ella con vos. Te lo quiso devolver. Perdió.' },
        { t: 'Botines nuevos y gimnasio', fx: { attr: { fis: 1 }, dinero: -8000 }, res: 'Invertiste en la herramienta: tu cuerpo. Decisión de profesional.' },
        { t: 'Guardarlo hasta el último peso', fx: { moral: 3 }, res: 'El pibe austero. Los compañeros te cargan; tu contador imaginario te aplaude.' }
      ]
    },
    {
      id: 'pibes-barrio', icon: '🍻', t: 'Los pibes del barrio',
      d: 'Sábado a la noche. El grupo del barrio explota: previa en lo de siempre. Vos jugás el domingo a las 15.',
      cond: p => p.edad <= 20, peso: 5,
      ops: [
        { t: 'Ir un rato, tomar gaseosa', fx: { moral: 6, rel: { hinchada: 3 } }, res: 'Te fuiste a la una, sobrio y feliz. "Este llega", dijo el más grande del grupo cuando saliste.' },
        { t: 'No ir: sos profesional ahora', fx: { forma: 4, moral: -3 }, res: 'Viste las historias desde la cama. Crecer también es esto: elegir lo que duele.' },
        { t: 'Quedarte hasta cualquier hora', sub: 'Riesgo', fx: { moral: 8 }, riesgo: { p: 0.5, fxMal: { forma: -10, rel: { dt: -8 } }, resMal: 'El domingo fuiste un fantasma con camiseta. El DT no dijo nada. Lo dijo el banco de suplentes.' }, res: 'Zafaste de milagro y hasta metiste un gol. Los dioses del potrero te guiñaron el ojo. Una vez.' }
      ]
    },
    // --- veterano (30+) ---
    {
      id: 'mentor-pibe', icon: '🧭', t: 'El pibe que sos vos hace 15 años',
      d: 'El DT te pide que apadrines a un juvenil que acaba de subir: mismo puesto, mismos ojos de miedo que tenías vos.',
      cond: p => p.edad >= 30, peso: 5,
      ops: [
        { t: 'Tomarlo bajo el ala', efecto: 'legadoMentor', fx: { rel: { vestuario: 10, dt: 6 }, quimica: 5 }, res: 'Le enseñaste hasta cómo atarse los botines para que no se aflojen. El día que te retires, va a usar tu número.' },
        { t: 'Que se haga solo, como vos', fx: { forma: 3 }, res: 'La vieja escuela. Aunque a veces te preguntás si alguien te hubiera ahorrado los golpes que te comiste de pibe.' }
      ]
    },
    {
      id: 'cuerpo-duele', icon: '🦴', t: 'El cuerpo pasa factura',
      d: 'Martes a la mañana: las rodillas hacen un ruido nuevo. El profe te ofrece un "plan veterano": menos carga, más recuperación.',
      cond: p => p.edad >= 32, peso: 6,
      ops: [
        { t: 'Aceptar el plan veterano', fx: { forma: 6, moral: 3 }, res: 'Entrenás menos y rendís más. La experiencia también es saber administrarse.' },
        { t: 'Seguir a la par de los pibes', sub: 'Riesgo de lesión', fx: { rel: { vestuario: 6 }, moral: 4 }, riesgo: { p: 0.45, fxMal: { lesion: 5, moral: -8 }, resMal: 'El cuerpo dijo basta un miércoles cualquiera. Cinco semanas mirando fútbol por tele.' }, res: 'Les seguís ganando los piques a los de 20. Sos de otro planeta y el vestuario lo sabe.' }
      ]
    },
    {
      id: 'oferta-tv', icon: '📺', t: 'Silla en el panel',
      d: 'Un canal deportivo te ofrece ser panelista los lunes: "la voz de la experiencia". Pagan bien y es pie para el retiro.',
      cond: p => p.edad >= 33 && p.fama >= 45, peso: 4,
      ops: [
        { t: 'Aceptar: pensar en el después', fx: { dinero: 150000, rel: { prensa: 10 }, forma: -2 }, res: 'Tu primera frase al aire fue viral. Resulta que hablás mejor de lo que creías.' },
        { t: 'Todavía no: sigo siendo jugador', fx: { forma: 4, moral: 3 }, res: '"Cuando cuelgue los botines hablamos." El canal respetó el código. La silla te espera.' }
      ]
    },
    {
      id: 'ultimo-plan', icon: '🌅', t: 'La pregunta del millón',
      d: p => 'Tu representante te sienta con un café: "' + p.apodo + ', ¿cómo querés que termine esto? Tenemos que planear tu final".',
      cond: p => p.edad >= 34, peso: 5,
      ops: [
        { t: '"Jugando hasta que el cuerpo diga basta"', fx: { moral: 8, fama: 2 }, res: 'Romántico y guapo. El fútbol se va a tener que despedir de vos, no al revés.' },
        { t: '"Preparame el retiro como se debe"', efecto: 'legadoMentor', fx: { moral: 4 }, res: 'Curso de DT, la despedida soñada, todo en marcha. Salir bien también es un arte.' }
      ]
    },
    // --- forzado: te bajaron de la selección ---
    {
      id: 'ev-fuera-lista', icon: '📵', t: 'Afuera de la lista',
      d: p => 'La lista de ' + ((DATA.nacion(p.nacion) || {}).n || 'tu selección') + ' salió hoy. La leíste tres veces. Tu nombre no está: sin minutos en tu club, el cuerpo técnico te bajó.',
      cond: () => false, peso: 0,
      ops: [
        { t: 'Usarlo de nafta: doble turno', fx: { forma: 8, moral: -2 }, res: 'Imprimiste la lista y la pegaste en tu vestuario. Cada práctica es una respuesta.' },
        { t: 'Descargarte en redes', sub: 'Puede escalar', fx: { fama: 3 }, riesgo: { p: 0.5, fxMal: { rel: { prensa: -10 }, moral: -6, fama: -2 }, resMal: 'Tu tuit fue tapa de todos los portales. "El despechado", te bautizaron. Semana horrible.' }, res: 'Tu descargo fue elegante y filoso a la vez. Hasta el cuerpo técnico lo leyó. Mensaje entregado.' },
        { t: 'Llamar al DT de la selección', fx: { moral: 4 }, res: '"Necesito que juegues, pibe. Volvé a ser titular y volvés a la lista." Claro como el agua.' }
      ]
    }
  ];
  EVENTOS.push(...ETAPA_EVENTOS);

  // ---------------- DECISIONES DORADAS (raras, alto impacto) ----------------
  const DORADAS = [
    {
      id: 'dorada-pacto', icon: '⭐', t: 'EL PACTO DEL POTRERO', dorada: true,
      d: 'Volvés al potrero donde arrancaste. Un viejo rival de infancia, hoy cuidador de la canchita, te desafía: "Un mano a mano. Si me ganás, te doy la medalla que te gané en la final del \'baby\'... y te llevás la mística del barrio".',
      cond: p => p.temporadaN >= 2, peso: 1,
      ops: [
        { t: 'Jugar el mano a mano', sub: 'Todo o nada', fx: { attr: { reg: 3, tir: 2 }, moral: 12, fama: 5 }, riesgo: { p: 0.25, fxMal: { moral: -8, forma: -5 }, resMal: 'Te tiró un caño el viejo. Te vas del potrero con una lección: nunca subestimes al barrio.' }, res: 'Lo bailaste con la zurda y te devolvió la medalla oxidada. Desde ese día jugás con la mística del potrero encima.' },
        { t: 'Abrazarlo y colgar los recuerdos', fx: { moral: 6 }, res: 'Se quedaron hasta la noche hablando de aquella final. Algunas revanchas se saldan con un abrazo.' }
      ]
    },
    {
      id: 'dorada-clausula', icon: '⭐', t: 'LA CLÁUSULA DEL DESTINO', dorada: true,
      d: p => 'Tu agente consiguió algo insólito: una cláusula que te libera GRATIS si el ' + (DATA.club(p.clubOrigen) || { n: 'club de tu barrio' }).n + ' llega a jugar una final. Los abogados dicen que es una locura firmarla: te baja el sueldo un 10% a cambio de un "por si acaso" romántico.',
      cond: p => p.clubOrigen && p.clubId !== p.clubOrigen && p.temporadaN >= 5, peso: 1,
      ops: [
        { t: 'Firmar la cláusula romántica', fx: { flag: 'clausulaDestino', moral: 8, rel: { hinchada: 10 } }, efecto: 'rebajaSueldo10', res: 'Firmaste. Los abogados no entienden. Los hinchas de tu primer club, sí. El fútbol no es un excel.' },
        { t: 'Firmar el contrato normal', fx: { dinero: 200000 }, res: 'Negocio redondo, corazón en el freezer. Es un trabajo, te repetís.' }
      ]
    },
    {
      id: 'dorada-noche-reyes', icon: '⭐', t: 'LA NOCHE DE LOS REYES', dorada: true,
      d: 'Cena secreta de leyendas: tres campeones del mundo retirados te invitan a su mesa. Al final de la noche, uno te ofrece ser tu mentor personal. Otro te ofrece entrarle a su negocio de representación cuando te retires. No podés elegir a los dos.',
      cond: p => p.fama >= 70, peso: 1,
      ops: [
        { t: 'El mentor deportivo', fx: { attr: { tir: 2, pas: 2, reg: 1 }, moral: 8, flag: 'mentorLeyenda' }, res: 'Una videollamada por semana con una leyenda que te corrige hasta cómo pisás la pelota. Nivel desbloqueado.' },
        { t: 'El socio de negocios', fx: { dinero: 800000, flag: 'socioLeyenda' }, res: 'Tu futuro post-retiro quedó asegurado esa noche. La leyenda paga bien tenerte cerca.' }
      ]
    },
    {
      id: 'dorada-llamado-10', icon: '⭐', t: 'EL LLAMADO DE LA 10', dorada: true,
      d: p => 'Suena el teléfono: es el capitán histórico de ' + (DATA.nacion(p.nacion) || { n: 'tu selección' }).n + ', retirado hace años. "Te vengo mirando, pibe. Tenés algo que no se entrena. Pero te falta hambre. ¿Querés que te diga la verdad de lo que te falta?"',
      cond: p => p.seleccionado && p.fama >= 60, peso: 1,
      ops: [
        { t: '"Decime todo"', fx: { attr: { tir: 1, pas: 1 }, moral: -5, forma: 10, flag: 'verdadCapitan' }, res: 'Te dijo cosas que dolieron una semana entera. Después entrenaste como nunca en tu vida. Tenía razón en todo.' },
        { t: '"Prefiero mi camino"', fx: { moral: 5 }, res: '"Eso también es personalidad", se rio. "Nos vemos en la historia grande, ojalá". Click.' }
      ]
    },
    {
      id: 'dorada-ultimo-baile', icon: '⭐', t: 'EL ÚLTIMO BAILE', dorada: true,
      d: 'Tenés 34. Tu cuerpo pide calma, pero un club histórico venido a menos te ofrece ser la bandera de su reconstrucción: "Un año. Devolvenos a Primera y entrás al mural del estadio".',
      cond: p => p.edad >= 33 && p.fama >= 65, peso: 1,
      ops: [
        { t: 'Aceptar la misión', fx: { flag: 'ultimoBaile', moral: 10, fama: 8 }, res: 'Firmaste por la gloria, no por la plata. El primer entrenamiento fue con 10 mil personas en la tribuna.' },
        { t: 'Cuidar el final de carrera', fx: { moral: 3 }, res: 'A tu edad, cada paso se piensa dos veces. La epopeya quedará para otro.' }
      ]
    }
  ];

  // ---------------- ENTREVISTAS ----------------
  // ctx: clasico | titulo | derrota | mercado | seleccion | general | premio
  const ENTREVISTAS = [
    {
      id: 'ent-clasico-prev', ctx: 'clasico',
      q: p => 'Se viene el clásico. ¿Cómo se vive en la semana previa? ¿Hay palito para el rival?',
      ops: [
        { t: '"Es un partido más, tres puntos."', tono: 'frio', fx: { rel: { dt: 5, prensa: -3 } }, res: 'Declaración de manual. El DT sonríe: cero ruido antes del partido.' },
        { t: '"Que se preparen, vamos a ir a buscarlos."', tono: 'picante', fx: { fama: 5, rel: { hinchada: 8, dt: -4 } }, res: 'Tu frase abre todos los noticieros deportivos. La hinchada la hizo canción. El DT te pide "medir las palabras".' },
        { t: '"Los clásicos se ganan, no se juegan."', tono: 'canchero', fx: { fama: 3, rel: { hinchada: 5 } }, res: 'Frase para remera. Retuiteada hasta por el community rival, con bronca.' }
      ]
    },
    {
      id: 'ent-titulo', ctx: 'titulo',
      q: p => '¡Campeones! ¿Qué sentís en este momento? ¿A quién se lo dedicás?',
      ops: [
        { t: 'Dedicárselo a tu familia, entre lágrimas', tono: 'emotivo', fx: { rel: { familia: 10, hinchada: 6 }, moral: 6, fama: 3 }, res: 'El video tuyo llorando con la copa es lo más compartido del día. Fútbol es familia.' },
        { t: 'Dedicárselo a los que no creyeron', tono: 'picante', fx: { fama: 6, rel: { prensa: -6 }, moral: 5 }, res: '"Que hablen ahora", dijiste mordiendo la medalla. Ya es un meme histórico.' },
        { t: 'Repartir mérito al plantel entero', tono: 'humilde', fx: { rel: { vestuario: 10 }, quimica: 6 }, res: 'Nombraste hasta al utilero. En el vestuario te ganaste algo que no se compra.' }
      ]
    },
    {
      id: 'ent-derrota', ctx: 'derrota',
      q: p => 'Dura derrota. Los hinchas se fueron silbando. ¿Qué les decís?',
      ops: [
        { t: 'Dar la cara: "Tienen razón en enojarse"', tono: 'humilde', fx: { rel: { hinchada: 8, prensa: 5 } }, res: 'Fuiste el único que paró a hablar. La gente valora al que aparece cuando quema.' },
        { t: '"Criticar es fácil desde afuera"', tono: 'picante', fx: { rel: { hinchada: -10, prensa: -5 }, moral: 3 }, riesgo: { p: 0.5, fxMal: { fama: -5, rel: { hinchada: -15 } }, resMal: 'La frase escaló a escándalo. Pasacalles en contra el martes. Semana espesa.' }, res: 'Polémico pero varios colegas te bancaron en privado. Dividiste aguas.' },
        { t: 'Pasar de largo sin declarar', tono: 'frio', fx: { rel: { prensa: -8 } }, res: 'El silencio también es noticia: "La espalda del equipo", tituló el diario, con tu foto.' }
      ]
    },
    {
      id: 'ent-mercado', ctx: 'mercado',
      q: p => 'Suenan ofertas del exterior por vos. ¿Te vas o te quedás?',
      ops: [
        { t: '"Estoy feliz acá, no pienso en otra cosa"', tono: 'frio', fx: { rel: { hinchada: 6, dt: 4 } }, res: 'La hinchada respira. Aunque todos saben que en el fútbol "feliz acá" dura hasta el próximo llamado.' },
        { t: '"Todo jugador sueña con Europa"', tono: 'sincero', fx: { fama: 4, rel: { hinchada: -6 } }, res: 'Honesto y polémico. Los mercados escuchan: tu precio acaba de subir.' },
        { t: '"Hablen con mi representante"', tono: 'canchero', fx: { rel: { prensa: -4 } }, res: 'Respuesta de crack... o de careta, según el diario que leas.' }
      ]
    },
    {
      id: 'ent-seleccion', ctx: 'seleccion',
      q: p => 'Primera convocatoria a la selección mayor. ¿Qué significa para vos?',
      ops: [
        { t: '"Es el sueño del pibe, literal"', tono: 'emotivo', fx: { moral: 8, fama: 4, rel: { familia: 5 } }, res: 'Contaste que de chico dormías con la camiseta de la selección. El país entero se enterneció.' },
        { t: '"Vengo a ganarme un puesto, no a pasear"', tono: 'picante', fx: { fama: 5, moral: 4 }, res: 'Frase de jugador grande. Los históricos del plantel tomaron nota: llegó uno con hambre.' }
      ]
    },
    {
      id: 'ent-general-idolo', ctx: 'general',
      q: p => '¿Qué se siente que los pibes del barrio tengan tu camiseta?',
      ops: [
        { t: '"Es lo más grande que me pasó"', tono: 'emotivo', fx: { rel: { hinchada: 6 }, moral: 4 }, res: 'Respuesta con el pecho. En el barrio ya hay tres murales tuyos.' },
        { t: '"Espero que también estudien, eh"', tono: 'canchero', fx: { fama: 3, rel: { prensa: 4 } }, res: 'Mensaje de crack con cabeza. Los padres del barrio te lo agradecen.' }
      ]
    },
    {
      id: 'ent-general-plata', ctx: 'general',
      q: p => 'Se habla mucho de tu nuevo contrato. ¿Cambia la plata a los jugadores?',
      ops: [
        { t: '"Yo sigo yendo a lo de mi vieja los domingos"', tono: 'humilde', fx: { rel: { hinchada: 6, familia: 5 } }, res: 'La respuesta perfecta. Nadie puede enojarse con un tipo que va a comer a lo de la madre.' },
        { t: '"Me la gané laburando, la disfruto"', tono: 'sincero', fx: { fama: 3, rel: { hinchada: -3 } }, res: 'Sincero. A algunos les gustó, a otros no. Así es la fama.' },
        { t: 'Esquivar la pregunta con un chiste', tono: 'canchero', fx: { rel: { prensa: 3 } }, res: '"¿Plata? Yo juego por el asado del utilero." Risas en la sala. Titular simpático.' }
      ]
    },
    {
      id: 'ent-general-dt', ctx: 'general',
      q: p => 'Dicen que no tenés buena relación con el técnico. ¿Es verdad?',
      ops: [
        { t: '"Relación 10, son inventos"', tono: 'frio', fx: { rel: { dt: 6, prensa: -3 } }, res: 'Apagaste el incendio. El DT te lo agradece en privado con una palmada.' },
        { t: '"Los problemas se hablan adentro"', tono: 'sincero', fx: { rel: { dt: 3, vestuario: 4 } }, res: 'Ni negaste ni alimentaste. Código de vestuario respetado.' },
        { t: '"Pregúntenle a él"', tono: 'picante', fx: { rel: { dt: -8, prensa: 5 }, fama: 3 }, res: 'Uff. La respuesta generó tres días de programas enteros. El DT no te puso en el once siguiente.' }
      ]
    },
    {
      id: 'ent-general-pibe', ctx: 'general', cond: p => p.edad <= 19,
      q: p => 'Sos el más pibe del plantel. ¿No te pesa compartir vestuario con los que tenías en el póster?',
      ops: [
        { t: '"Los miro y aprendo. Soy una esponja."', tono: 'humilde', fx: { rel: { vestuario: 7, dt: 4 } }, res: 'Los referentes leyeron la nota. Al otro día te invitaron a la mesa de los grandes.' },
        { t: '"Póster no: yo vine a sacarles el puesto."', tono: 'picante', fx: { fama: 5, moral: 4, rel: { vestuario: -5 } }, res: 'Frase de crack o de atrevido, según a quién le preguntes en el vestuario.' }
      ]
    },
    {
      id: 'ent-general-veterano', ctx: 'general', cond: p => p.edad >= 33,
      q: p => 'La pregunta que todos evitan: ¿cuánto más te queda en las canchas?',
      ops: [
        { t: '"Me queda lo que me pida la gente."', tono: 'emotivo', fx: { rel: { hinchada: 8 }, moral: 4 }, res: 'La tribuna respondió el domingo con tu nombre durante diez minutos. Ahí tenés tu respuesta.' },
        { t: '"Mientras siga siendo el mejor de la práctica..."', tono: 'canchero', fx: { fama: 4, rel: { vestuario: 3 } }, res: 'Los pibes del plantel confirmaron en redes: "Es verdad, nos baila a todos". Leyenda viva.' },
        { t: 'Esquivarla con elegancia', tono: 'frio', fx: { rel: { prensa: 3 } }, res: '"El fútbol avisa solo", dijiste. Titular de tapa igual. Con vos todo es titular.' }
      ]
    },
    {
      id: 'ent-premio', ctx: 'premio',
      q: p => 'Sos candidato a mejor jugador del año. ¿Te ves ganándolo?',
      ops: [
        { t: '"Los premios individuales son del equipo"', tono: 'humilde', fx: { rel: { vestuario: 6 }, quimica: 4 }, res: 'Respuesta de capitán. El plantel entero te bancó en redes con la misma frase.' },
        { t: '"Trabajé toda mi vida para esto, ojalá"', tono: 'sincero', fx: { fama: 4, moral: 4 }, res: 'Ambición sana, sin caretearla. La gente conecta con los sueños dichos en voz alta.' }
      ]
    },
    {
      id: 'ent-clasico-post-win', ctx: 'clasicoWin',
      q: p => '¡Ganaron el clásico! El estadio deliraba con vos. ¿Un mensaje para el rival?',
      ops: [
        { t: '"Respeto siempre, esto es fútbol"', tono: 'humilde', fx: { rel: { prensa: 6 }, fama: 2 }, res: 'Señor jugador. Hasta los rivales reconocieron la elegancia... apretando los dientes.' },
        { t: 'Silencio y señalar el escudo', tono: 'canchero', fx: { rel: { hinchada: 10 }, fama: 4 }, res: 'La foto tuya besando el escudo con el estadio de fondo ya se vende enmarcada en la puerta de la cancha.' },
        { t: '"Que la giren: somos el papá"', tono: 'picante', fx: { rel: { hinchada: 12, prensa: -8 }, fama: 6 }, riesgo: { p: 0.35, fxMal: { moral: -5, rel: { dt: -6 } }, resMal: 'La frase te la van a recordar EN CADA derrota futura. El DT te multó por "declaraciones innecesarias".' }, res: 'Frase prohibida y gloriosa. La hinchada te hizo un trapo con la frase. Historia pura.' }
      ]
    }
  ];

  // ---------------- TIENDA ----------------
  // cat: rendimiento | estilo | inversion | dorada
  // porTemporada = costo recurrente; efectoTemporada aplicado por el engine
  const TIENDA = [
    // --- Rendimiento ---
    { id: 'entrenadorPersonal', cat: 'rendimiento', icon: '🏃', n: 'Entrenador personal', d: 'Sesiones extra a contraturno. Mejora tu atributo principal cada temporada.', precio: 150000, porTemporada: 80000, unico: true },
    { id: 'nutricionista', cat: 'rendimiento', icon: '🥦', n: 'Nutricionista de élite', d: 'Plan de comidas a medida. Tu forma cae mucho más lento.', precio: 90000, porTemporada: 45000, unico: true },
    { id: 'psicologo', cat: 'rendimiento', icon: '🧘', n: 'Psicólogo deportivo', d: 'La cabeza también entrena. Tu moral nunca baja de 35.', precio: 70000, porTemporada: 40000, unico: true },
    { id: 'kinesiologo', cat: 'rendimiento', icon: '💆', n: 'Equipo de recuperación', d: 'Crioterapia y kinesiología premium. Mitad de riesgo de lesión.', precio: 120000, porTemporada: 60000, unico: true },
    { id: 'analistaVideo', cat: 'rendimiento', icon: '📊', n: 'Analista de video', d: 'Estudia rivales para vos. +1 pase y mejor lectura cada temporada.', precio: 100000, porTemporada: 50000, unico: true },
    { id: 'chefPersonal', cat: 'rendimiento', icon: '👨‍🍳', n: 'Chef personal', d: 'Comés como un atleta de élite sin pensarlo. +2 forma por temporada.', precio: 130000, porTemporada: 70000, unico: true },
    // --- Estilo de vida ---
    { id: 'autoUsado', cat: 'estilo', icon: '🚙', n: 'Auto usado del \'09', d: 'Arranca a la tercera, pero es tuyo. +Moral.', precio: 12000, unico: true, fx: { moral: 4 } },
    { id: 'autoDeportivo', cat: 'estilo', icon: '🏎️', n: 'Deportivo importado', d: 'Cero a cien en 4 segundos. +Fama, +Moral, y alguna mirada del DT.', precio: 250000, unico: true, fx: { moral: 6, fama: 5, rel: { dt: -3 } } },
    { id: 'casaVieja', cat: 'estilo', icon: '🏡', n: 'La casa para tu vieja', d: 'La promesa de todo pibe de potrero, cumplida. +Moral enorme, +Familia.', precio: 350000, unico: true, fx: { moral: 15, rel: { familia: 20 }, fama: 4 } },
    { id: 'deptoBarrio', cat: 'estilo', icon: '🏢', n: 'Depto propio en el barrio', d: 'Dejás la pensión. Dormir bien también es entrenamiento.', precio: 120000, unico: true, fx: { moral: 6, forma: 3 } },
    { id: 'quinta', cat: 'estilo', icon: '🌳', n: 'Quinta con parrilla', d: 'Asados de plantel garantizados. +Química con el grupo.', precio: 500000, unico: true, fx: { quimica: 8, rel: { vestuario: 8 }, moral: 5 } },
    { id: 'estiloLook', cat: 'estilo', icon: '💈', n: 'Estilista personal', d: 'Cortes nuevos cada semana. Tu imagen vale más. +Fama.', precio: 40000, porTemporada: 25000, unico: true, fx: { fama: 4 } },
    // --- Inversiones ---
    { id: 'parrilla', cat: 'inversion', icon: '🔥', n: 'Parrilla "Lo del Crack"', d: 'Tu parrilla en el barrio. Renta modesta pero segura cada temporada.', precio: 200000, unico: true },
    { id: 'escuelita', cat: 'inversion', icon: '⚽', n: 'Escuelita de fútbol', d: 'Formás pibes con tu nombre. Renta chica, legado grande. +Puntos de leyenda.', precio: 300000, unico: true },
    { id: 'marcaRopa', cat: 'inversion', icon: '👕', n: 'Marca de ropa propia', d: 'Tu apodo en cada prenda. Renta alta si tu fama crece... y pérdidas si cae.', precio: 400000, unico: true },
    { id: 'cripto', cat: 'inversion', icon: '🪙', n: 'Inversión de riesgo', d: 'Tu primo dice que "no puede fallar". Puede duplicarse o esfumarse cada temporada.', precio: 150000, unico: false },
    // --- Doradas (aparecen aleatoriamente, raras) ---
    { id: 'botinesOro', cat: 'dorada', icon: '🥇', n: 'BOTINES ÁUREOS', d: 'Forjados a medida por un artesano legendario. +3 Tiro permanente.', precio: 900000, unico: true, fx: { attr: { tir: 3 } } },
    { id: 'amuletoPotrero', cat: 'dorada', icon: '🧿', n: 'AMULETO DEL POTRERO', d: 'Tierra de tu primera canchita en un relicario. Anula la próxima lesión grave.', precio: 600000, unico: true },
    { id: 'contratoGlobal', cat: 'dorada', icon: '🌐', n: 'CONTRATO GLOBAL', d: 'Sponsor mundial exclusivo. +10 fama y renta millonaria por temporada.', precio: 1200000, unico: true, fx: { fama: 10 } },
    { id: 'entrenadorLeyenda', cat: 'dorada', icon: '👑', n: 'MAESTRO LEYENDA', d: 'Un ídolo retirado te entrena en secreto. +1 a TODOS los atributos.', precio: 1500000, unico: true, fx: { attr: { rit: 1, tir: 1, pas: 1, reg: 1, def: 1, fis: 1 } } },
    { id: 'cabalaDorada', cat: 'dorada', icon: '🍀', n: 'CÁBALA DORADA', d: 'Nadie sabe qué es. Vos tampoco. Pero los momentos clave se te hacen más lentos... +Precisión en minijuegos.', precio: 800000, unico: true }
  ];

  // ---------------- CARTAS COLECCIONABLES ----------------
  // cond(p, ctx) evaluada tras cada hito. perk aplicado al obtenerla.
  const CARTAS = [
    { id: 'c-debut', n: 'El Debut', rareza: 'comun', icon: '🌱', d: 'Tu primer partido en el fútbol grande. Temblaban las piernas, no la zurda.', cond: (p) => p.stats.pj >= 1, perk: { d: '+2 moral base', fx: { moral: 2 } } },
    { id: 'c-primer-gol', n: 'Primer Grito', rareza: 'comun', icon: '🎉', d: 'El primero nunca se olvida. Corriste sin saber a dónde.', cond: (p) => p.stats.goles >= 1 && p.pos !== 'ARQ', perk: { d: '+1 tiro', fx: { attr: { tir: 1 } } } },
    { id: 'c-primer-atajada', n: 'Primera Hazaña', rareza: 'comun', icon: '🧤', d: 'Esa volada al ángulo que hizo callar a la tribuna visitante.', cond: (p) => p.pos === 'ARQ' && p.stats.atajadas >= 10, perk: { d: '+1 defensa', fx: { attr: { def: 1 } } } },
    { id: 'c-heroe-clasico', n: 'Héroe del Clásico', rareza: 'rara', icon: '🔥', d: 'Gol en el clásico. Desde hoy no pagás un café en el barrio.', cond: (p) => p.flags.includes('heroeClasico'), perk: { d: '+3 fama', fx: { fama: 3 } } },
    { id: 'c-ascenso', n: 'El Ascenso', rareza: 'rara', icon: '🎈', d: 'De la B a Primera con la gente colgada del alambrado. Eso no se compra.', cond: (p) => p.flags.includes('ascenso'), perk: { d: '+3 moral base', fx: { moral: 3 } } },
    { id: 'c-titular', n: 'Dueño del Puesto', rareza: 'comun', icon: '📌', d: 'Ya no mirás el once con miedo: tu nombre está siempre.', cond: (p) => p.titular && p.stats.pj >= 30, perk: { d: '+2 forma', fx: { forma: 2 } } },
    { id: 'c-50-goles', n: '50 Gritos', rareza: 'comun', icon: '🎯', d: 'Cincuenta veces la red se movió por tu culpa.', cond: (p) => p.stats.goles >= 50, perk: { d: '+1 tiro', fx: { attr: { tir: 1 } } } },
    { id: 'c-100-goles', n: '100 Gritos', rareza: 'rara', icon: '💯', d: 'Club de los tres dígitos. Acá entran pocos.', cond: (p) => p.stats.goles >= 100, perk: { d: '+1 tiro, +2 fama', fx: { attr: { tir: 1 }, fama: 2 } } },
    { id: 'c-200-goles', n: 'Doscientos', rareza: 'dorada', icon: '🏹', d: 'Doscientos goles. Los arqueros te sueñan y no es un lindo sueño.', cond: (p) => p.stats.goles >= 200, perk: { d: '+2 tiro', fx: { attr: { tir: 2 } } } },
    { id: 'c-100-pj', n: 'Cien Batallas', rareza: 'comun', icon: '⚔️', d: 'Cien partidos en el lomo. Cuero curtido.', cond: (p) => p.stats.pj >= 100, perk: { d: '+1 físico', fx: { attr: { fis: 1 } } } },
    { id: 'c-300-pj', n: 'Trescientas Batallas', rareza: 'rara', icon: '🛡️', d: 'Trescientos partidos. Ya sos parte del paisaje del fútbol.', cond: (p) => p.stats.pj >= 300, perk: { d: '+1 físico, +1 defensa', fx: { attr: { fis: 1, def: 1 } } } },
    { id: 'c-500-pj', n: 'El Inoxidable', rareza: 'dorada', icon: '🦾', d: 'Quinientos partidos. Los médicos no lo explican. Vos tampoco.', cond: (p) => p.stats.pj >= 500, perk: { d: '+2 físico', fx: { attr: { fis: 2 } } } },
    { id: 'c-campeon-liga', n: 'Campeón', rareza: 'rara', icon: '🏆', d: 'Tu primera estrella. La vuelta olímpica se camina distinto.', cond: (p) => p.palmares.length >= 1, perk: { d: '+3 moral base', fx: { moral: 3 } } },
    { id: 'c-multicampeon', n: 'Coleccionista', rareza: 'rara', icon: '✨', d: 'Cinco títulos. Tu vitrina pide refuerzos estructurales.', cond: (p) => p.palmares.length >= 5, perk: { d: '+2 química', fx: { quimica: 2 } } },
    { id: 'c-libertadores', n: 'Gloria Eterna', rareza: 'dorada', icon: '🏆', d: 'La Libertadores. La copa que se sueña en toda América.', cond: (p) => p.palmares.some(t => t.comp === 'libertadores'), perk: { d: '+5 fama', fx: { fama: 5 } } },
    { id: 'c-champions', n: 'La Orejona', rareza: 'dorada', icon: '🏆', d: 'Champions League. La música más famosa del fútbol sonó para vos.', cond: (p) => p.palmares.some(t => t.comp === 'champions'), perk: { d: '+5 fama', fx: { fama: 5 } } },
    { id: 'c-america', n: 'Campeón de América', rareza: 'dorada', icon: '🌎', d: 'Copa América con tu selección. El continente a tus pies.', cond: (p) => p.palmares.some(t => t.comp === 'copaAmerica'), perk: { d: '+5 moral base', fx: { moral: 5 } } },
    { id: 'c-mundial', n: 'CAMPEÓN DEL MUNDO', rareza: 'dorada', icon: '⭐', d: 'La tercera estrella no: TU estrella. Campeón del mundo. Se dice fácil.', cond: (p) => p.palmares.some(t => t.comp === 'mundial'), perk: { d: '+10 fama, leyenda', fx: { fama: 10 } } },
    { id: 'c-balon-oro', n: 'Balón de Oro', rareza: 'dorada', icon: '🥇', d: 'El mejor del planeta. Punto. Fin de la discusión (hasta el año que viene).', cond: (p) => p.premios.some(pr => pr.comp === 'balonOro'), perk: { d: '+1 a todo', fx: { attr: { rit: 1, tir: 1, pas: 1, reg: 1, def: 1, fis: 1 } } } },
    { id: 'c-goleador', n: 'Artillero', rareza: 'rara', icon: '🎖️', d: 'Goleador del torneo. La red como segunda casa.', cond: (p) => p.premios.some(pr => pr.comp === 'goleadorLiga'), perk: { d: '+1 tiro', fx: { attr: { tir: 1 } } } },
    { id: 'c-europa', n: 'El Salto', rareza: 'comun', icon: '✈️', d: 'Valija, abrazo a tu vieja y a cruzar el charco. Europa te esperaba.', cond: (p) => p.flags.includes('europa'), perk: { d: '+1 pase', fx: { attr: { pas: 1 } } } },
    { id: 'c-capitan', n: 'La Cinta', rareza: 'rara', icon: '©️', d: 'Capitán. Ahora las broncas del equipo también son tuyas.', cond: (p) => p.capitan, perk: { d: '+3 química', fx: { quimica: 3 } } },
    { id: 'c-idolo', n: 'ÍDOLO', rareza: 'dorada', icon: '🗿', d: 'Hay un mural con tu cara de seis metros. Los pibes se tatúan tu firma. Sos ídolo.', cond: (p) => p.fama >= 90, perk: { d: '+5 moral base', fx: { moral: 5 } } },
    { id: 'c-regreso', n: 'El Regreso', rareza: 'dorada', icon: '🏠', d: 'Volviste al club que te vio nacer cuando ya eras estrella. Romanticismo puro.', cond: (p) => p.flags.includes('volverOrigen'), perk: { d: '+5 hinchada', fx: { rel: { hinchada: 5 } } } },
    { id: 'c-muralla', n: 'La Muralla', rareza: 'rara', icon: '🧱', d: 'Temporada con más vallas invictas que goles recibidos. Arco cerrado con candado.', cond: (p) => p.pos === 'ARQ' && p.stats.vallas >= 40, perk: { d: '+2 defensa', fx: { attr: { def: 2 } } } },
    { id: 'c-asistidor', n: 'El Socio', rareza: 'comun', icon: '🤝', d: 'Cincuenta asistencias. El gol ajeno también se festeja.', cond: (p) => p.stats.asist >= 50, perk: { d: '+1 pase', fx: { attr: { pas: 1 } } } }
  ];

  // ---------------- MEJORAS DEL DADO ----------------
  // La pretemporada tira el dado: aparecen 3 y elegís UNA.
  // tag = marca de agua tipográfica. Doradas: raras y más fuertes.
  const MEJORAS = [
    // — Definición / ataque —
    { id: 'm-voleas', t: 'VOLEAS HASTA QUE OSCUREZCA', d: 'Centro y volea, centro y volea. La pelota no toca el piso.', tag: 'GOL', fx: { attr: { tir: 3 } }, cond: p => p.pos !== 'ARQ' },
    { id: 'm-panaderos', t: 'DEFINIR CON LOS DOS PIES', d: 'Mil remates con la pierna mala hasta que deja de ser mala.', tag: 'GOL', fx: { attr: { tir: 2, reg: 1 } }, cond: p => p.pos !== 'ARQ' },
    { id: 'm-area', t: 'OLFATO DE ÁREA', d: 'Aprendiste a llegar medio segundo antes que el defensor. Medio segundo alcanza.', tag: 'GOL', fx: { attr: { tir: 2, rit: 1 } }, cond: p => p.pos !== 'ARQ' },
    // — Velocidad —
    { id: 'm-arena', t: 'PIQUES EN LA ARENA', d: 'El profe te llevó a la playa. Odiaste cada metro. Ahora volás.', tag: 'VEL', fx: { attr: { rit: 3 } } },
    { id: 'm-cuestas', t: 'CUESTAS AL AMANECER', d: 'La lomada del barrio, ida y vuelta, antes de que salga el sol.', tag: 'VEL', fx: { attr: { rit: 2, fis: 1 } } },
    // — Potencia —
    { id: 'm-toro', t: 'CHOQUES QUE AHORA GANÁS VOS', d: 'Trabajo de carga con el profe encima: no te bajan ni con grúa.', tag: 'POT', fx: { attr: { fis: 3 } } },
    { id: 'm-pesas', t: 'ROMPERTE A PESAS', d: 'Un invierno entero de hierro. Saliste más tanque y un toque menos liviano.', tag: 'POT', fx: { attr: { fis: 4, rit: -1 } } },
    { id: 'm-bolsa', t: 'LA BOLSA DE ARENA', d: 'Entrenar con lastre para jugar flotando.', tag: 'POT', fx: { attr: { fis: 2, def: 1 } } },
    // — Visión —
    { id: 'm-pared', t: 'LA PARED ES TU MAESTRA', d: 'Mil paredes contra el paredón del club. La pared nunca te devuelve mal.', tag: 'VIS', fx: { attr: { pas: 3 } } },
    { id: 'm-video', t: 'VIDEO HASTA LAS DOS DE LA MAÑANA', d: 'Te sabés de memoria hasta el pique del 4 rival.', tag: 'VIS', fx: { attr: { pas: 2, def: 1 } } },
    { id: 'm-memoria', t: 'JUGAR DE MEMORIA', d: 'Levantás la cabeza antes de recibir. El pase ya estaba decidido.', tag: 'VIS', fx: { attr: { pas: 3, reg: -1 } } },
    // — Gambeta —
    { id: 'm-cemento', t: 'CANCHITA DE CEMENTO', d: 'Si la gambeta sobrevive en el cemento, la cancha es un regalo.', tag: 'GAM', fx: { attr: { reg: 3 } }, cond: p => p.pos !== 'ARQ' },
    { id: 'm-rulo', t: 'EL RULO DEL POTRERO', d: 'Caño, bicicleta y salida limpia. El potrero no se olvida.', tag: 'GAM', fx: { attr: { reg: 2, tir: 1 } }, cond: p => p.pos !== 'ARQ' },
    // — Defensa —
    { id: 'm-marca', t: 'MARCARLO AL MEJOR DEL EQUIPO', d: 'Todo enero pegado al crack de la práctica. Sufriste. Aprendiste.', tag: 'MUR', fx: { attr: { def: 3 } }, cond: p => p.pos !== 'ARQ' },
    { id: 'm-anticipo', t: 'EL ARTE DEL ANTICIPO', d: 'Llegar antes es no tener que barrer después.', tag: 'MUR', fx: { attr: { def: 2, pas: 1 } }, cond: p => p.pos !== 'ARQ' },
    // — ARQ —
    { id: 'm-lluvia', t: 'MIL CENTROS BAJO LA LLUVIA', d: 'Salir a cortar con la pelota mojada. Después de esto, todo es fácil.', tag: 'ATA', fx: { attr: { def: 3 } }, cond: p => p.pos === 'ARQ' },
    { id: 'm-barro', t: 'VUELOS AL BARRO', d: 'Palo a palo hasta quedar pintado de marrón.', tag: 'ATA', fx: { attr: { def: 2, fis: 1 } }, cond: p => p.pos === 'ARQ' },
    { id: 'm-saque', t: 'SAQUE DE ENGANCHE', d: 'Tu saque ya no despeja: asiste.', tag: 'ATA', fx: { attr: { pas: 2, tir: 1 } }, cond: p => p.pos === 'ARQ' },
    { id: 'm-achique', t: 'ACHIQUE DE KAMIKAZE', d: 'Salís a los pies sin pensarlo dos veces. El área chica es tuya.', tag: 'ATA', fx: { attr: { def: 2, rit: 1 } }, cond: p => p.pos === 'ARQ' },
    // — Mentales / mixtas —
    { id: 'm-doble', t: 'DOBLE TURNO EN SILENCIO', d: 'Sin redes, sin fotos. Solo vos y el predio vacío.', tag: 'PRO', fx: { attr: { fis: 1, tir: 1 }, forma: 4 } },
    { id: 'm-capitancito', t: 'VOZ DE VESTUARIO', d: 'Empezaste a hablar en la charla técnica. Y te escuchan.', tag: 'CAP', fx: { attr: { pas: 1 }, rel: { vestuario: 8 }, quimica: 3 } },
    { id: 'm-frio', t: 'CABEZA FRÍA', d: 'Trabajo con el psicólogo: la presión ya no te aprieta el pecho.', tag: 'PRO', fx: { moral: 8, forma: 3 } },
    // — DORADAS —
    { id: 'm-cinta', t: 'LA CINTA ES TUYA', d: 'El vestuario responde a vos. Desde hoy, hablás último y todos callan.', tag: 'CAP', dorada: true, fx: { attr: { pas: 2 }, rel: { vestuario: 12, dt: 6 }, moral: 6 } },
    { id: 'm-tocado', t: 'TOCADO POR EL BARRIO', d: 'Volviste al potrero una tarde y volviste distinto. Nadie sabe qué pasó ahí.', tag: 'GAM', dorada: true, fx: { attr: { reg: 3, tir: 2 } }, cond: p => p.pos !== 'ARQ' },
    { id: 'm-motor', t: 'MOTOR DE OTRA CATEGORÍA', d: 'Un invierno de trabajo invisible. Salís del arco... y llegás igual.', tag: 'VEL', dorada: true, fx: { attr: { rit: 3, fis: 2 } } },
    { id: 'm-ojos', t: 'OJOS EN LA NUCA', d: 'Ves la jugada dos pases antes de que exista.', tag: 'VIS', dorada: true, fx: { attr: { pas: 3, def: 2 } } },
    { id: 'm-manos', t: 'MANOS DE PIEDRA SAGRADA', d: 'Después de este verano, lo que tocás no entra.', tag: 'ATA', dorada: true, fx: { attr: { def: 4, fis: 1 } }, cond: p => p.pos === 'ARQ' }
  ];

  // ---------------- ELECCIONES (drafts con efecto visible) ----------------
  // Aparecen durante la temporada: siempre mostrás qué suma cada opción.
  const ELECCIONES = [
    {
      id: 'e-tarde-libre', icon: '🕐', t: 'TARDE LIBRE',
      d: 'El DT cortó la práctica temprano. Tenés cuatro horas que son tuyas.',
      ops: [
        { t: 'Meterte al gimnasio vacío', fx: { attr: { fis: 2 } }, res: 'Cuatro horas de fierros con el predio en silencio. Esto también es talento.' },
        { t: 'Siesta y serie', fx: { moral: 8, forma: 2 }, res: 'A veces el mejor entrenamiento es un sillón. Volviste nuevo.' },
        { t: 'Caer por el barrio', fx: { rel: { hinchada: 7, familia: 4 } }, res: 'Mate en la vereda y fotos con los pibes. El barrio no se olvida de estas cosas.' }
      ]
    },
    {
      id: 'e-post-practica', icon: '⚽', t: 'TERMINÓ LA PRÁCTICA',
      d: 'El plantel se va yendo. Vos todavía tenés nafta.',
      ops: [
        { t: 'Quedarte a patear al arco', fx: { attr: { tir: 2 } }, res: 'Cincuenta remates más. El arquero suplente te odia, tu definición no.' },
        { t: 'Charla táctica con el DT', fx: { attr: { pas: 1 }, rel: { dt: 7 } }, res: 'Media hora de pizarrón. Ahora entendés el equipo como él.' },
        { t: 'Tercer tiempo con los pibes', fx: { rel: { vestuario: 7 }, quimica: 4 }, res: 'Birra sin alcohol y risas. Los equipos también se arman ahí.' }
      ]
    },
    {
      id: 'e-premio-cobrado', icon: '💵', t: 'COBRASTE EL PREMIO',
      d: 'Entró un premio por objetivos. No es fortuna, pero quema en el bolsillo.',
      ops: [
        { t: 'Asado para todo el plantel', fx: { dinero: -3000, rel: { vestuario: 8 }, quimica: 4 }, res: 'Vacío, chori y sobremesa larga. La química se cocina a las brasas.' },
        { t: 'Mandárselo a tu vieja', fx: { dinero: -5000, rel: { familia: 10 }, moral: 6 }, res: 'No dijo nada por teléfono, pero vos sabés que lloró.' },
        { t: 'Botines nuevos de gama alta', fx: { dinero: -8000, attr: { tir: 1 }, forma: 2 }, res: 'Livianos como papel. El primer remate ya se sintió distinto.' }
      ]
    },
    {
      id: 'e-dia-lluvia', icon: '🌧️', t: 'DILUVIA Y NO SE ENTRENA',
      d: 'Cayó el cielo entero. El DT liberó al plantel.',
      ops: [
        { t: 'Entrenar igual, bajo el agua', fx: { attr: { fis: 2 }, moral: -2 }, res: 'Empapado y muerto de frío, pero con una sesión que nadie más hizo.' },
        { t: 'Kinesiología y recuperación', fx: { forma: 6 }, res: 'Camilla, masajes y descarga. El cuerpo te lo agradece el domingo.' },
        { t: 'Día de familia', fx: { rel: { familia: 8 }, moral: 5 }, res: 'Tortas fritas y lluvia en la ventana. Hay tardes que valen una pretemporada.' }
      ]
    },
    {
      id: 'e-nota-tv', icon: '📺', t: 'TE BUSCAN PARA UNA NOTA',
      d: 'Un programa grande quiere media hora con vos. Justo en semana de partido.',
      ops: [
        { t: 'Dar la nota', fx: { fama: 4, rel: { prensa: 6 } }, res: 'Saliste canchero y humilde a la vez. La prensa te empieza a querer.' },
        { t: 'Entrenar en silencio', fx: { forma: 4, rel: { dt: 5 } }, res: '"Así me gusta", dijo el DT sin levantar la vista. Mensaje recibido.' },
        { t: 'Mandar a un compañero suplente', fx: { rel: { vestuario: 8 }, quimica: 3 }, res: 'Le regalaste vidriera al que menos juega. Eso, adentro, vale oro.' }
      ]
    },
    {
      id: 'e-invierno', icon: '❄️', t: 'RECESO DE INVIERNO',
      d: 'Diez días libres en julio. Todos arman planes.',
      ops: [
        { t: 'Playa y descanso total', fx: { moral: 10, forma: -2 }, res: 'Volviste bronceado y feliz. La primera práctica costó el doble.' },
        { t: 'Plan personalizado con el profe', fx: { attr: { rit: 1, fis: 1 } }, res: 'Mientras todos posteaban tragos, vos posteabas cuestas. Se nota a la vuelta.' },
        { t: 'Volver al club de baby', fx: { rel: { hinchada: 8 }, moral: 5 }, res: 'Diste una clínica gratis para los pibitos. El video es lo más lindo del año.' }
      ]
    },
    {
      id: 'e-companero-bajon', icon: '🫂', t: 'UN COMPAÑERO ESTÁ MAL',
      d: 'Tu socio en la cancha viene arrastrando un bajón personal. Se le nota en todo.',
      ops: [
        { t: 'Bancarlo: cenas, charlas, tiempo', fx: { rel: { vestuario: 9 }, quimica: 5 }, res: 'Estuviste ahí sin preguntar de más. Cuando volvió a sonreír, te buscó con la mirada en cada pase.' },
        { t: 'Avisarle al cuerpo técnico', fx: { rel: { dt: 6 }, quimica: -2 }, res: 'El club le puso ayuda profesional. Él nunca supo que fuiste vos... por suerte.' },
        { t: 'Enfocarte en lo tuyo', fx: { forma: 3, moral: -2 }, res: 'Cada uno pelea sus batallas, te dijiste. Aunque algo adentro te pinchó toda la semana.' }
      ]
    },
    {
      id: 'e-viaje-largo', icon: '🚌', t: 'CATORCE HORAS DE MICRO',
      d: 'Viaje eterno a un partido de visitante. Hay que matar el tiempo.',
      ops: [
        { t: 'Video del rival con el analista', fx: { attr: { pas: 1 }, rel: { dt: 4 } }, res: 'Bajaste del micro sabiendo hasta cómo respira el lateral que te toca.' },
        { t: 'Truco con los referentes', fx: { rel: { vestuario: 6 }, quimica: 3 }, res: 'Perdiste tres manos seguidas con el ancho de espadas. Pero ganaste mesa para siempre.' },
        { t: 'Dormir todo el viaje', fx: { forma: 4 }, res: 'Bajaste hecho un signo de pregunta, pero descansado. El profe aprueba.' }
      ]
    },
    {
      id: 'e-sparring', icon: '🥊', t: 'TE OFRECEN DE SPARRING',
      d: 'La selección mayor busca sparrings para una semana de entrenamientos. No jugás, pero entrenás con los monstruos.',
      cond: p => p.edad <= 21 && !p.seleccionado,
      ops: [
        { t: 'Ir aunque sea a cebar mate', fx: { attr: { pas: 1, reg: 1 }, fama: 3 }, res: 'Una semana mirando de cerca a los mejores. Volviste jugando a otra velocidad.' },
        { t: 'Quedarte a pelear el puesto', fx: { forma: 4, rel: { dt: 5 } }, res: 'El DT valoró que priorices al club. El domingo te lo devolvió con titularidad.' }
      ]
    },
    {
      id: 'e-contrato-imagen', icon: '🧢', t: 'MARCA DEL BARRIO',
      d: 'Una marca de ropa del barrio te ofrece unos pesos por usar su gorra en las notas.',
      cond: p => p.fama >= 15,
      ops: [
        { t: 'Firmar por dos mangos', fx: { dinero: 15000, rel: { hinchada: 5 } }, res: 'No es Nike, es la marca del barrio. Y el barrio lo sabe. Todos quieren esa gorra ahora.' },
        { t: 'Esperar algo más grande', fx: { fama: 2 }, res: 'Tu representante dice que "hay que cuidar la marca personal". Suena a humo, pero bueno.' }
      ]
    }
  ];

  window.CONTENT = { EVENTOS, DORADAS, ENTREVISTAS, TIENDA, CARTAS, MEJORAS, ELECCIONES };
})();
