window.RUTA_IA = (() => {
  const templates = {
    alistamiento: {
      cercano: (c) => `Hola ${c.acudiente}. La ruta ${c.ruta} se está alistando. ${c.lista ? `Orden de recogida: ${c.lista}. ` : ''}Por favor preparar a ${c.estudiante}.`,
      formal: (c) => `Buen día, ${c.acudiente}. Informamos que la ruta ${c.ruta} se encuentra en alistamiento. ${c.lista ? `Orden de recogida: ${c.lista}. ` : ''}Por favor tener preparado a ${c.estudiante}.`,
      breve: (c) => `Ruta ${c.ruta} alistándose. Preparar a ${c.estudiante}.`
    },
    barrio: {
      cercano: (c) => `Hola ${c.acudiente}. La ruta ya ingresó al barrio ${c.barrio}. Por favor alistar a ${c.estudiante}.`,
      formal: (c) => `Buen día, ${c.acudiente}. La ruta escolar ha ingresado al barrio ${c.barrio}. Por favor alistar a ${c.estudiante}.`,
      breve: (c) => `La ruta ya entró a ${c.barrio}. Alistar a ${c.estudiante}.`
    },
    cerca: {
      cercano: (c) => `Hola ${c.acudiente}. La ruta va cerca para recoger a ${c.estudiante} en ${c.barrio}.`,
      formal: (c) => `Buen día, ${c.acudiente}. La ruta se encuentra próxima al punto de recogida de ${c.estudiante} en ${c.barrio}.`,
      breve: (c) => `Ruta cerca para ${c.estudiante}.`
    },
    retraso: {
      cercano: (c) => `Hola ${c.acudiente}. Tenemos un retraso aproximado de ${c.minutos || 10} minutos para recoger a ${c.estudiante}.`,
      formal: (c) => `Buen día, ${c.acudiente}. Informamos un retraso aproximado de ${c.minutos || 10} minutos en la recogida de ${c.estudiante}.`,
      breve: (c) => `Retraso de ${c.minutos || 10} minutos para ${c.estudiante}.`
    },
    subio: {
      cercano: (c) => `Hola ${c.acudiente}. ${c.estudiante} ya subió a la ruta sin novedad.`,
      formal: (c) => `Buen día, ${c.acudiente}. Confirmamos que ${c.estudiante} ya abordó la ruta escolar.`,
      breve: (c) => `${c.estudiante} ya subió a la ruta.`
    },
    llegada_colegio: {
      cercano: (c) => `Hola ${c.acudiente}. ${c.estudiante} ya llegó al colegio correctamente.`,
      formal: (c) => `Buen día, ${c.acudiente}. Informamos que ${c.estudiante} llegó al colegio correctamente.`,
      breve: (c) => `${c.estudiante} llegó al colegio.`
    },
    entrega: {
      cercano: (c) => `Hola ${c.acudiente}. ${c.estudiante} ya fue entregado sin novedad.`,
      formal: (c) => `Buen día, ${c.acudiente}. Confirmamos que ${c.estudiante} fue entregado sin novedad.`,
      breve: (c) => `${c.estudiante} entregado sin novedad.`
    },
    personalizado: {
      cercano: (c) => c.custom || `Hola ${c.acudiente}. Tenemos una novedad de la ruta.`,
      formal: (c) => c.custom || `Buen día. Compartimos una novedad de la ruta escolar.`,
      breve: (c) => c.custom || `Novedad de la ruta.`
    }
  };

  function generate(type, tone, ctx) {
    const group = templates[type] || templates.personalizado;
    const fn = group[tone] || group.cercano;
    return fn(ctx);
  }

  function routeListText(students) {
    return [...students]
      .sort((a, b) => Number(a.orden) - Number(b.orden))
      .map((s) => `${s.orden}. ${s.nombre}`)
      .join(', ');
  }

  function ask(question, state = {}) {
    const q = (question || '').toLowerCase();
    if (q.includes('retras')) return 'Sugerencia: Buen día. Tenemos un retraso aproximado de 10 minutos. Gracias por su comprensión.';
    if (q.includes('alist')) return `Usa un mensaje corto con ruta, orden y acción. Pendientes actuales: ${state.pending || 0}.`;
    if (q.includes('barrio')) return 'Usa aviso de ingreso al barrio para notificar a todos los acudientes del sector.';
    if (q.includes('llegad')) return 'Mensaje sugerido: Informamos que el estudiante ya llegó al colegio correctamente.';
    return 'Puedo ayudarte a redactar mensajes de alistamiento, barrio, cercanía, retraso, llegada al colegio y entrega.';
  }

  return { generate, ask, routeListText };
})();
