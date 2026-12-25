/* ==========================================================================
   KRAO Barbería — Gestor de datos en localStorage (js/store.js)
   Compartido entre index.html (cliente) y admin.html (administración)
   ========================================================================== */
(function (global) {
  'use strict';

  const KEYS = {
    SERVICES: 'krao_services_v1',
    BARBERS: 'krao_barbers_v1',
    APPOINTMENTS: 'krao_appointments_v1',
    CONFIG: 'krao_config_v1'
  };

  const DEFAULT_CONFIG = {
    shopName: 'KRAO Barbería',
    address: 'Av. Francisco de Miranda, Chacao · Caracas',
    shortLocation: 'Chacao · Caracas',
    whatsapp: '584125550199',
    displayPhone: '+58 412 555 0199',
    daysLabel: 'Lun – Sáb',
    openHour: 9,
    closeHour: 20,
    slotMinutes: 30
  };

  const DEFAULT_SERVICES = [
    {
      id: 'srv-clasico',
      name: 'Corte Clásico',
      description: 'Tijera o máquina con acabado limpio y lavado.',
      duration: 30,
      price: 15
    },
    {
      id: 'srv-fade',
      name: 'Fade & Perfilado',
      description: 'Degradado preciso (low, mid o high) con contorno a navaja.',
      duration: 40,
      price: 20
    },
    {
      id: 'srv-barba',
      name: 'Arreglo de Barba',
      description: 'Toalla caliente, perfilado, bálsamo y aceite hidratante.',
      duration: 25,
      price: 12
    },
    {
      id: 'srv-vip',
      name: 'Corte + Barba VIP',
      description: 'Experiencia completa con toalla caliente y estilizado.',
      duration: 60,
      price: 28
    },
    {
      id: 'srv-diseno',
      name: 'Diseño & Navaja',
      description: 'Corte personalizado con líneas y detalles geométricos.',
      duration: 30,
      price: 18
    }
  ];

  const DEFAULT_BARBERS = [
    {
      id: 'brb-mateo',
      name: 'Mateo Rojas',
      initials: 'MR',
      specialty: 'Fade & Diseños',
      active: true
    },
    {
      id: 'brb-lucas',
      name: 'Lucas Herrera',
      initials: 'LH',
      specialty: 'Cortes Clásicos & Tijera',
      active: true
    },
    {
      id: 'brb-diego',
      name: 'Diego Salazar',
      initials: 'DS',
      specialty: 'Barba Ritual & Navaja',
      active: true
    }
  ];

  /* ---- Utilidades de fecha (hora local) ---- */
  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toLocalISO(dateObj) {
    return (
      dateObj.getFullYear() +
      '-' +
      pad2(dateObj.getMonth() + 1) +
      '-' +
      pad2(dateObj.getDate())
    );
  }

  function todayISO() {
    return toLocalISO(new Date());
  }

  function addDaysISO(offsetDays, baseISO) {
    let d;
    if (baseISO) {
      const parts = baseISO.split('-').map(Number);
      d = new Date(parts[0], parts[1] - 1, parts[2]);
    } else {
      d = new Date();
    }
    d.setDate(d.getDate() + offsetDays);
    return toLocalISO(d);
  }

  const MONTHS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const DAYS_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

  function parseISO(iso) {
    const parts = (iso || todayISO()).split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function formatDateShort(iso) {
    const today = todayISO();
    const tomorrow = addDaysISO(1);
    const d = parseISO(iso);
    const dayNum = d.getDate();
    const mon = MONTHS_SHORT[d.getMonth()];
    if (iso === today) return 'Hoy · ' + dayNum + ' ' + mon;
    if (iso === tomorrow) return 'Mañana · ' + dayNum + ' ' + mon;
    return DAYS_SHORT[d.getDay()] + ' ' + dayNum + ' ' + mon;
  }

  function formatDateParts(iso) {
    const today = todayISO();
    const tomorrow = addDaysISO(1);
    const d = parseISO(iso);
    let label = DAYS_SHORT[d.getDay()];
    if (iso === today) label = 'Hoy';
    if (iso === tomorrow) label = 'Mañana';
    return {
      label: label,
      day: d.getDate(),
      month: MONTHS_SHORT[d.getMonth()]
    };
  }

  function formatCurrency(amount) {
    const n = Number(amount) || 0;
    return '$' + (Number.isInteger(n) ? n : n.toFixed(2));
  }

  function formatTime12h(time24) {
    if (!time24 || typeof time24 !== 'string') return '';
    const parts = time24.split(':');
    if (parts.length < 2) return time24;
    let h = parseInt(parts[0], 10);
    const m = String(parseInt(parts[1], 10) || 0).padStart(2, '0');
    if (isNaN(h)) return time24;
    const period = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    if (h === 0) h = 12;
    return h + ':' + m + ' ' + period;
  }

  function formatDurationApprox(minutes) {
    const mins = Math.max(5, parseInt(minutes, 10) || 30);
    return '~' + mins + ' min aprox.';
  }

  function computeInitials(name) {
    const words = (name || '').trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return 'KB';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  }

  function sanitizePhone(phone) {
    return String(phone || '').replace(/\D+/g, '');
  }

  function formatWhatsAppVE(rawPhone) {
    const digits = sanitizePhone(rawPhone);
    if (!digits) return '';
    if (digits.length === 11 && digits.charAt(0) === '0') {
      return '58' + digits.slice(1);
    }
    if (digits.length === 10 && digits.charAt(0) === '4') {
      return '58' + digits;
    }
    if (digits.length === 12 && digits.slice(0, 2) === '58') {
      return digits;
    }
    return digits;
  }

  function isValidPhoneVE(rawPhone) {
    const digits = sanitizePhone(rawPhone);
    return digits.length >= 10 && digits.length <= 12;
  }

  function buildWhatsAppUrl(phone, message) {
    const normalized = formatWhatsAppVE(phone) || formatWhatsAppVE(DEFAULT_CONFIG.whatsapp);
    const text = encodeURIComponent(message || '');
    return 'https://wa.me/' + normalized + '?text=' + text;
  }

  /* ---- Datos semilla para citas (6 ejemplos hoy / mañana) ---- */
  function createSeedAppointments() {
    const today = todayISO();
    const tomorrow = addDaysISO(1);
    return [
      {
        id: 'KRAO-101',
        clientName: 'Carlos Méndez',
        clientPhone: '0414-5550112',
        serviceId: 'srv-clasico',
        serviceName: 'Corte Clásico',
        price: 15,
        duration: 30,
        barberId: 'brb-lucas',
        barberName: 'Lucas Herrera',
        date: today,
        time: '10:00',
        status: 'completada',
        createdAt: Date.now() - 1000 * 60 * 240
      },
      {
        id: 'KRAO-102',
        clientName: 'Andrés Silva',
        clientPhone: '0412-5550234',
        serviceId: 'srv-fade',
        serviceName: 'Fade & Perfilado',
        price: 20,
        duration: 40,
        barberId: 'brb-mateo',
        barberName: 'Mateo Rojas',
        date: today,
        time: '11:30',
        status: 'completada',
        createdAt: Date.now() - 1000 * 60 * 180
      },
      {
        id: 'KRAO-103',
        clientName: 'Javier Ortega',
        clientPhone: '0416-5550345',
        serviceId: 'srv-vip',
        serviceName: 'Corte + Barba VIP',
        price: 28,
        duration: 60,
        barberId: 'brb-diego',
        barberName: 'Diego Salazar',
        date: today,
        time: '15:00',
        status: 'confirmada',
        createdAt: Date.now() - 1000 * 60 * 90
      },
      {
        id: 'KRAO-104',
        clientName: 'Tomás Navarro',
        clientPhone: '0424-5550456',
        serviceId: 'srv-barba',
        serviceName: 'Arreglo de Barba',
        price: 12,
        duration: 25,
        barberId: 'brb-mateo',
        barberName: 'Mateo Rojas',
        date: today,
        time: '17:30',
        status: 'pendiente',
        createdAt: Date.now() - 1000 * 60 * 40
      },
      {
        id: 'KRAO-105',
        clientName: 'Ricardo Peña',
        clientPhone: '0412-5550567',
        serviceId: 'srv-diseno',
        serviceName: 'Diseño & Navaja',
        price: 18,
        duration: 30,
        barberId: 'brb-lucas',
        barberName: 'Lucas Herrera',
        date: today,
        time: '16:00',
        status: 'cancelada',
        createdAt: Date.now() - 1000 * 60 * 120
      },
      {
        id: 'KRAO-106',
        clientName: 'Sebastián Vega',
        clientPhone: '0414-5550678',
        serviceId: 'srv-fade',
        serviceName: 'Fade & Perfilado',
        price: 20,
        duration: 40,
        barberId: 'brb-mateo',
        barberName: 'Mateo Rojas',
        date: tomorrow,
        time: '10:30',
        status: 'pendiente',
        createdAt: Date.now() - 1000 * 60 * 20
      }
    ];
  }

  /* ---- Lectura / escritura segura ---- */
  function readJSON(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // Silencioso en caso de almacenamiento lleno o restringido
    }
  }

  function ensureSeeded() {
    if (global.localStorage.getItem(KEYS.CONFIG) === null) {
      writeJSON(KEYS.CONFIG, DEFAULT_CONFIG);
    }
    if (global.localStorage.getItem(KEYS.SERVICES) === null) {
      writeJSON(KEYS.SERVICES, DEFAULT_SERVICES);
    }
    if (global.localStorage.getItem(KEYS.BARBERS) === null) {
      writeJSON(KEYS.BARBERS, DEFAULT_BARBERS);
    }
    if (global.localStorage.getItem(KEYS.APPOINTMENTS) === null) {
      writeJSON(KEYS.APPOINTMENTS, createSeedAppointments());
    }
  }

  ensureSeeded();

  /* ---- API pública ---- */
  const Store = {
    // Config (fuente única en DEFAULT_CONFIG, con horas en 12H calculadas automáticamente)
    getConfig: function () {
      const cfg = Object.assign({}, DEFAULT_CONFIG);
      const openLabel = formatTime12h(pad2(cfg.openHour) + ':00');
      const closeLabel = formatTime12h(pad2(cfg.closeHour) + ':00');
      cfg.todayHours = openLabel + ' – ' + closeLabel;
      cfg.hoursLabel = cfg.daysLabel + ' · ' + cfg.todayHours;
      return cfg;
    },

    // Servicios
    getServices: function () {
      return readJSON(KEYS.SERVICES, []);
    },
    getServiceById: function (id) {
      return this.getServices().find(function (s) { return s.id === id; }) || null;
    },
    addService: function (data) {
      const list = this.getServices();
      const item = {
        id: uid('srv'),
        name: String(data.name || '').trim(),
        description: String(data.description || '').trim(),
        duration: Math.max(5, parseInt(data.duration, 10) || 30),
        price: Math.max(0, Number(data.price) || 0)
      };
      list.push(item);
      writeJSON(KEYS.SERVICES, list);
      return item;
    },
    updateService: function (id, patch) {
      const list = this.getServices();
      const idx = list.findIndex(function (s) { return s.id === id; });
      if (idx === -1) return null;
      list[idx] = Object.assign({}, list[idx], {
        name: patch.name !== undefined ? String(patch.name).trim() : list[idx].name,
        description: patch.description !== undefined ? String(patch.description).trim() : list[idx].description,
        duration: patch.duration !== undefined ? Math.max(5, parseInt(patch.duration, 10) || 30) : list[idx].duration,
        price: patch.price !== undefined ? Math.max(0, Number(patch.price) || 0) : list[idx].price
      });
      writeJSON(KEYS.SERVICES, list);
      return list[idx];
    },
    deleteService: function (id) {
      const list = this.getServices().filter(function (s) { return s.id !== id; });
      writeJSON(KEYS.SERVICES, list);
      return true;
    },

    // Barberos
    getBarbers: function () {
      return readJSON(KEYS.BARBERS, []);
    },
    getActiveBarbers: function () {
      return this.getBarbers().filter(function (b) { return b.active !== false; });
    },
    getBarberById: function (id) {
      return this.getBarbers().find(function (b) { return b.id === id; }) || null;
    },
    addBarber: function (data) {
      const list = this.getBarbers();
      const name = String(data.name || '').trim();
      const item = {
        id: uid('brb'),
        name: name,
        initials: computeInitials(name),
        specialty: String(data.specialty || 'Barbero General').trim(),
        active: data.active !== false
      };
      list.push(item);
      writeJSON(KEYS.BARBERS, list);
      return item;
    },
    toggleBarber: function (id) {
      const list = this.getBarbers();
      const idx = list.findIndex(function (b) { return b.id === id; });
      if (idx === -1) return null;
      list[idx].active = !(list[idx].active !== false);
      writeJSON(KEYS.BARBERS, list);
      return list[idx];
    },
    deleteBarber: function (id) {
      const list = this.getBarbers().filter(function (b) { return b.id !== id; });
      writeJSON(KEYS.BARBERS, list);
      return true;
    },

    // Horarios
    getTimeSlots: function () {
      const cfg = this.getConfig();
      const slots = [];
      for (let h = cfg.openHour; h < cfg.closeHour; h++) {
        for (let m = 0; m < 60; m += cfg.slotMinutes) {
          slots.push(pad2(h) + ':' + pad2(m));
        }
      }
      return slots;
    },

    // Citas
    getAppointments: function () {
      const list = readJSON(KEYS.APPOINTMENTS, []);
      return list.slice().sort(function (a, b) {
        const keyA = (a.date || '') + ' ' + (a.time || '');
        const keyB = (b.date || '') + ' ' + (b.time || '');
        return keyA.localeCompare(keyB);
      });
    },

    getBookedTimes: function (barberId, dateISO) {
      const appts = this.getAppointments().filter(function (a) {
        return a.date === dateISO && a.status !== 'cancelada';
      });
      const booked = new Set();

      if (barberId === 'any') {
        const activeBarbers = this.getActiveBarbers();
        if (activeBarbers.length === 0) return booked;
        const activeIds = activeBarbers.map(function (b) { return b.id; });
        const byTime = {};
        appts.forEach(function (a) {
          if (activeIds.indexOf(a.barberId) !== -1) {
            if (!byTime[a.time]) byTime[a.time] = new Set();
            byTime[a.time].add(a.barberId);
          }
        });
        Object.keys(byTime).forEach(function (t) {
          if (byTime[t].size >= activeIds.length) {
            booked.add(t);
          }
        });
      } else {
        appts.forEach(function (a) {
          if (a.barberId === barberId) {
            booked.add(a.time);
          }
        });
      }
      return booked;
    },

    pickAvailableBarber: function (dateISO, time) {
      const activeBarbers = this.getActiveBarbers();
      const occupied = new Set(
        this.getAppointments()
          .filter(function (a) {
            return a.date === dateISO && a.time === time && a.status !== 'cancelada';
          })
          .map(function (a) { return a.barberId; })
      );
      return activeBarbers.find(function (b) { return !occupied.has(b.id); }) || activeBarbers[0] || null;
    },

    addAppointment: function (data) {
      const list = readJSON(KEYS.APPOINTMENTS, []);
      const service = this.getServiceById(data.serviceId);
      let barber = null;
      if (data.barberId === 'any') {
        barber = this.pickAvailableBarber(data.date, data.time);
      } else {
        barber = this.getBarberById(data.barberId);
      }

      const codeNum = 100 + list.length + Math.floor(Math.random() * 80 + 10);
      const appt = {
        id: 'KRAO-' + codeNum,
        clientName: String(data.clientName || '').trim(),
        clientPhone: String(data.clientPhone || '').trim(),
        serviceId: service ? service.id : (data.serviceId || ''),
        serviceName: service ? service.name : (data.serviceName || 'Servicio'),
        price: service ? Number(service.price) : (Number(data.price) || 0),
        duration: service ? Number(service.duration) : (Number(data.duration) || 30),
        barberId: barber ? barber.id : (data.barberId || ''),
        barberName: barber ? barber.name : (data.barberName || 'Por asignar'),
        date: data.date || todayISO(),
        time: data.time || '10:00',
        status: data.status || 'pendiente',
        createdAt: Date.now()
      };
      list.push(appt);
      writeJSON(KEYS.APPOINTMENTS, list);
      return appt;
    },

    updateAppointmentStatus: function (id, status) {
      const list = readJSON(KEYS.APPOINTMENTS, []);
      const idx = list.findIndex(function (a) { return a.id === id; });
      if (idx === -1) return null;
      list[idx].status = status;
      writeJSON(KEYS.APPOINTMENTS, list);
      return list[idx];
    },

    deleteAppointment: function (id) {
      const list = readJSON(KEYS.APPOINTMENTS, []).filter(function (a) { return a.id !== id; });
      writeJSON(KEYS.APPOINTMENTS, list);
      return true;
    },

    getStatsToday: function () {
      const today = todayISO();
      const appts = this.getAppointments();
      let totalToday = 0;
      let pendingCount = 0;
      let revenueCompleted = 0;

      appts.forEach(function (a) {
        if (a.status === 'pendiente') pendingCount++;
        if (a.date === today) {
          if (a.status !== 'cancelada') totalToday++;
          if (a.status === 'completada') revenueCompleted += Number(a.price) || 0;
        }
      });

      return {
        totalToday: totalToday,
        pendingCount: pendingCount,
        revenueCompleted: revenueCompleted
      };
    },

    // Mensajes WhatsApp
    buildClientWhatsAppUrl: function (appt) {
      const cfg = this.getConfig();
      const msg = [
        'Hola *' + cfg.shopName + '*! Quiero confirmar mi turno:',
        '• Código: ' + appt.id,
        '• Cliente: ' + appt.clientName,
        '• Servicio: ' + appt.serviceName + ' (' + formatCurrency(appt.price) + ')',
        '• Duración estimada: ' + formatDurationApprox(appt.duration),
        '• Barbero: ' + appt.barberName,
        '• Fecha: ' + formatDateShort(appt.date),
        '• Hora: ' + formatTime12h(appt.time),
        '',
        'Gracias!'
      ].join('\n');
      return buildWhatsAppUrl(cfg.whatsapp, msg);
    },

    buildAdminReminderUrl: function (appt) {
      const cfg = this.getConfig();
      const msg = [
        'Hola *' + appt.clientName + '*! Te recordamos tu turno en *' + cfg.shopName + '*:',
        '• Servicio: ' + appt.serviceName + ' (' + formatCurrency(appt.price) + ')',
        '• Duración estimada: ' + formatDurationApprox(appt.duration),
        '• Barbero: ' + appt.barberName,
        '• Fecha: ' + formatDateShort(appt.date),
        '• Hora: ' + formatTime12h(appt.time),
        '• Dirección: ' + cfg.address,
        '',
        '¿Nos confirmas tu asistencia? ¡Te esperamos!'
      ].join('\n');
      return buildWhatsAppUrl(appt.clientPhone, msg);
    },

    // Helpers exportados
    todayISO: todayISO,
    addDaysISO: addDaysISO,
    formatDateShort: formatDateShort,
    formatDateParts: formatDateParts,
    formatCurrency: formatCurrency,
    formatTime12h: formatTime12h,
    formatDurationApprox: formatDurationApprox,
    computeInitials: computeInitials,
    sanitizePhone: sanitizePhone,
    formatWhatsAppVE: formatWhatsAppVE,
    isValidPhoneVE: isValidPhoneVE,
    buildWhatsAppUrl: buildWhatsAppUrl
  };

  global.KraoStore = Store;
})(window);
