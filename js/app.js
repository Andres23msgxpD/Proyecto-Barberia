/* ==========================================================================
   KRAO Barbería — Lógica de landing y flujo de reserva (js/app.js)
   ========================================================================== */
(function () {
  'use strict';

  const Store = window.KraoStore;

  const state = {
    step: 1,
    serviceId: null,
    barberId: 'any',
    date: Store.todayISO(),
    time: null,
    clientName: '',
    clientPhone: '',
    lastAppointment: null
  };

  /* ---- Referencias DOM ---- */
  const servicesList = document.getElementById('servicesList');
  const barbersGrid = document.getElementById('barbersGrid');
  const openBookingBtn = document.getElementById('openBookingBtn');
  const headerBookingBtn = document.getElementById('headerBookingBtn');
  const closeBookingBtn = document.getElementById('closeBookingBtn');
  const bookingModal = document.getElementById('bookingModal');
  const bookingStepper = document.getElementById('bookingStepper');
  const stepperFill = document.getElementById('stepperFill');
  const stepLabel = document.getElementById('stepLabel');
  const drawerTitle = document.getElementById('drawerTitle');
  const drawerBody = document.getElementById('drawerBody');
  const drawerFooter = document.getElementById('drawerFooter');
  const toastContainer = document.getElementById('toastContainer');
  const todayHoursLabel = document.getElementById('todayHoursLabel');
  const footerAddress = document.getElementById('footerAddress');
  const footerHours = document.getElementById('footerHours');
  const footerWhatsapp = document.getElementById('footerWhatsapp');
  const fabWhatsapp = document.getElementById('fabWhatsapp');

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, type) {
    const toast = document.createElement('div');
    toast.className = 'toast' + (type ? ' is-' + type : '');
    toast.textContent = message;
    toastContainer.appendChild(toast);
    setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s ease';
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 250);
    }, 2800);
  }

  /* ---- Inicialización de info del local (fuente única en store.js) ---- */
  function renderShopInfo() {
    const cfg = Store.getConfig();

    document.querySelectorAll('[data-shop-hours]').forEach(function (el) {
      el.textContent = cfg.todayHours;
    });
    document.querySelectorAll('[data-shop-hours-label]').forEach(function (el) {
      el.textContent = cfg.hoursLabel;
    });
    document.querySelectorAll('[data-shop-hours-full]').forEach(function (el) {
      el.textContent = cfg.hoursLabel + ' · Atención con cita previa y walk-in';
    });
    document.querySelectorAll('[data-shop-address]').forEach(function (el) {
      el.textContent = cfg.address;
    });
    document.querySelectorAll('[data-shop-short-location]').forEach(function (el) {
      el.textContent = cfg.shortLocation;
    });

    if (todayHoursLabel) todayHoursLabel.textContent = cfg.todayHours;
    if (footerHours) footerHours.textContent = cfg.hoursLabel;
    if (footerAddress) footerAddress.textContent = cfg.address;

    const waHref = Store.buildWhatsAppUrl(cfg.whatsapp, 'Hola ' + cfg.shopName + '! Quiero hacer una consulta.');
    footerWhatsapp.href = waHref;
    fabWhatsapp.href = waHref;
  }

  /* ---- Render Servicios ---- */
  function renderServices() {
    const services = Store.getServices();
    if (!services.length) {
      servicesList.innerHTML = '<div class="empty-state">Próximamente publicaremos nuestros servicios.</div>';
      return;
    }

    servicesList.innerHTML = services.map(function (srv) {
      const isFeatured = srv.id === 'srv-vip' || /vip/i.test(srv.name || '');
      return (
        '<button type="button" class="service-card' + (isFeatured ? ' is-featured' : '') + '" data-service-id="' + escapeHtml(srv.id) + '">' +
          '<div class="service-info">' +
            (isFeatured ? '<span class="service-badge">Más pedido</span>' : '') +
            '<div class="service-head">' +
              '<div class="service-name">' + escapeHtml(srv.name) + '</div>' +
              '<span class="service-price">' + Store.formatCurrency(srv.price) + '</span>' +
            '</div>' +
            (srv.description ? '<div class="service-desc">' + escapeHtml(srv.description) + '</div>' : '') +
          '</div>' +
          '<div class="service-bottom-row">' +
            '<span class="service-meta">' +
              '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                '<circle cx="12" cy="12" r="10"></circle>' +
                '<polyline points="12 6 12 12 16 14"></polyline>' +
              '</svg>' +
              Store.formatDurationApprox(srv.duration) +
            '</span>' +
            '<span class="service-action-pill">Elegir</span>' +
          '</div>' +
        '</button>'
      );
    }).join('');
  }

  /* ---- Render Barberos ---- */
  function renderBarbers() {
    const barbers = Store.getActiveBarbers();
    if (!barbers.length) {
      barbersGrid.innerHTML = '<div class="empty-state" style="grid-column:1/-1">Nuestro equipo está actualizando horarios.</div>';
      return;
    }

    const expByBarber = {
      'brb-mateo': '6 años de experiencia en degradados urbanos.',
      'brb-lucas': '8 años dominando tijera clásica y acabado limpio.',
      'brb-diego': '5 años en ritual de barba y navaja tradicional.'
    };
    const photoByBarber = {
      'brb-mateo': 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=700&q=80',
      'brb-lucas': 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=700&q=80',
      'brb-diego': 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=700&q=80'
    };

    barbersGrid.innerHTML = barbers.map(function (b) {
      const expText = b.experience || expByBarber[b.id] || 'Atención personalizada y precisión en cada detalle.';
      const initials = escapeHtml(b.initials || Store.computeInitials(b.name));
      const photoUrl = b.photo || photoByBarber[b.id] || '';
      const mediaHtml = photoUrl
        ? '<img src="' + escapeHtml(photoUrl) + '" alt="' + escapeHtml(b.name) + '" class="barber-photo" loading="lazy">'
        : '<div class="barber-fallback" aria-hidden="true">' + initials + '</div>';
      return (
        '<article class="barber-card-ed">' +
          '<div class="barber-frame" data-initials="' + initials + '">' + mediaHtml + '</div>' +
          '<div class="barber-body">' +
            '<h3 class="barber-name">' + escapeHtml(b.name) + '</h3>' +
            '<span class="barber-specialty-chip">' + escapeHtml(b.specialty) + '</span>' +
            '<p class="barber-exp">' + escapeHtml(expText) + '</p>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    barbersGrid.querySelectorAll('.barber-photo').forEach(function (img) {
      img.addEventListener('error', function () {
        const frame = img.parentNode;
        if (!frame) return;
        const initials = frame.getAttribute('data-initials') || 'KB';
        frame.innerHTML = '<div class="barber-fallback" aria-hidden="true">' + escapeHtml(initials) + '</div>';
      });
    });
  }

  /* ---- Control del modal de reserva ---- */
  function openBooking(preselectedServiceId) {
    state.lastAppointment = null;
    state.date = state.date || Store.todayISO();
    state.time = null;

    if (preselectedServiceId) {
      state.serviceId = preselectedServiceId;
      state.step = 2;
      const svc = Store.getServiceById(preselectedServiceId);
      if (svc) showToast(svc.name + ' seleccionado', 'success');
    } else {
      state.step = 1;
    }

    bookingModal.classList.add('is-open');
    bookingModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    renderBookingStep();
  }

  function closeBooking() {
    bookingModal.classList.remove('is-open');
    bookingModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function updateStepper() {
    if (state.step === 5) {
      bookingStepper.style.display = 'none';
      stepLabel.style.display = 'none';
      drawerTitle.textContent = 'Reserva confirmada';
      return;
    }
    bookingStepper.style.display = 'block';
    stepLabel.style.display = 'block';
    drawerTitle.textContent = 'Reservar turno';

    const labels = {
      1: 'Paso 1 de 4 · Elige tu servicio',
      2: 'Paso 2 de 4 · Elige tu barbero',
      3: 'Paso 3 de 4 · Fecha y hora disponible',
      4: 'Paso 4 de 4 · Tus datos'
    };
    stepLabel.textContent = labels[state.step] || '';

    if (stepperFill) {
      const pct = Math.min(100, Math.max(25, state.step * 25));
      stepperFill.style.width = pct + '%';
    }
  }

  function renderBookingStep() {
    updateStepper();

    if (state.step === 1) renderStepService();
    else if (state.step === 2) renderStepBarber();
    else if (state.step === 3) renderStepDateTime();
    else if (state.step === 4) renderStepClient();
    else if (state.step === 5) renderStepReceipt();
  }

  function renderStepService() {
    const services = Store.getServices();
    if (!services.length) {
      drawerBody.innerHTML = '<div class="empty-state">No hay servicios disponibles en este momento.</div>';
      drawerFooter.innerHTML = '<button type="button" class="btn btn-secondary btn-block" data-action="close">Cerrar</button>';
      return;
    }

    drawerBody.innerHTML =
      '<div class="option-list">' +
        services.map(function (srv) {
          const selected = state.serviceId === srv.id ? ' is-selected' : '';
          return (
            '<button type="button" class="option-card' + selected + '" data-pick-service="' + escapeHtml(srv.id) + '">' +
              '<div>' +
                '<div class="option-title">' + escapeHtml(srv.name) + '</div>' +
                '<div class="option-sub">' + Store.formatDurationApprox(srv.duration) + '</div>' +
              '</div>' +
              '<span class="option-price">' + Store.formatCurrency(srv.price) + '</span>' +
            '</button>'
          );
        }).join('') +
      '</div>';

    drawerFooter.innerHTML =
      '<button type="button" class="btn btn-primary btn-block" data-action="next"' + (state.serviceId ? '' : ' disabled') + '>' +
        'Continuar' +
      '</button>';
  }

  function renderStepBarber() {
    const barbers = Store.getActiveBarbers();
    const anySelected = state.barberId === 'any' ? ' is-selected' : '';

    const cardsHtml = [
      '<button type="button" class="option-card' + anySelected + '" data-pick-barber="any">' +
        '<div class="option-card-left">' +
          '<div class="option-avatar" aria-hidden="true">★</div>' +
          '<div>' +
            '<div class="option-title">Cualquiera disponible</div>' +
            '<div class="option-sub">Mayor disponibilidad de horarios</div>' +
          '</div>' +
        '</div>' +
      '</button>'
    ].concat(barbers.map(function (b) {
      const selected = state.barberId === b.id ? ' is-selected' : '';
      return (
        '<button type="button" class="option-card' + selected + '" data-pick-barber="' + escapeHtml(b.id) + '">' +
          '<div class="option-card-left">' +
            '<div class="option-avatar" aria-hidden="true">' + escapeHtml(b.initials || Store.computeInitials(b.name)) + '</div>' +
            '<div>' +
              '<div class="option-title">' + escapeHtml(b.name) + '</div>' +
              '<div class="option-sub">' + escapeHtml(b.specialty) + '</div>' +
            '</div>' +
          '</div>' +
        '</button>'
      );
    })).join('');

    drawerBody.innerHTML = '<div class="option-list">' + cardsHtml + '</div>';
    drawerFooter.innerHTML =
      '<button type="button" class="btn btn-secondary" data-action="prev">Atrás</button>' +
      '<button type="button" class="btn btn-primary" style="flex:1" data-action="next">Continuar</button>';
  }

  function renderStepDateTime() {
    const days = [];
    for (let i = 0; i < 10; i++) {
      days.push(Store.addDaysISO(i));
    }

    const booked = Store.getBookedTimes(state.barberId, state.date);
    if (state.time && booked.has(state.time)) {
      state.time = null;
    }

    const slots = Store.getTimeSlots();

    drawerBody.innerHTML =
      '<span class="field-label">Selecciona una fecha</span>' +
      '<div class="date-scroll" id="dateScroll">' +
        days.map(function (iso) {
          const p = Store.formatDateParts(iso);
          const sel = iso === state.date ? ' is-selected' : '';
          return (
            '<button type="button" class="date-chip' + sel + '" data-pick-date="' + iso + '">' +
              '<span class="date-chip-label">' + p.label + '</span>' +
              '<span class="date-chip-day">' + p.day + '</span>' +
              '<span class="date-chip-month">' + p.month + '</span>' +
            '</button>'
          );
        }).join('') +
      '</div>' +
      '<div class="slots-legend">' +
        '<span class="field-label" style="margin:0">Horarios disponibles</span>' +
        '<span class="section-hint">' + (slots.length - booked.size) + ' libres</span>' +
      '</div>' +
      '<div class="slots-grid">' +
        slots.map(function (time) {
          const isBooked = booked.has(time);
          const isSel = state.time === time;
          const label12 = Store.formatTime12h(time);
          return (
            '<button type="button" class="slot-btn' + (isSel ? ' is-selected' : '') + '"' +
              ' data-pick-time="' + time + '"' +
              (isBooked ? ' disabled aria-label="' + label12 + ' ocupado"' : '') + '>' +
              label12 +
            '</button>'
          );
        }).join('') +
      '</div>';

    drawerFooter.innerHTML =
      '<button type="button" class="btn btn-secondary" data-action="prev">Atrás</button>' +
      '<button type="button" class="btn btn-primary" style="flex:1" data-action="next"' + (state.time ? '' : ' disabled') + '>Continuar</button>';
  }

  function renderStepClient() {
    const svc = Store.getServiceById(state.serviceId);
    const barber = state.barberId === 'any'
      ? Store.pickAvailableBarber(state.date, state.time)
      : Store.getBarberById(state.barberId);

    const barberLabel = state.barberId === 'any'
      ? (barber ? barber.name + ' (asignado)' : 'Cualquiera disponible')
      : (barber ? barber.name : 'Por asignar');

    drawerBody.innerHTML =
      '<div class="form-group">' +
        '<label class="field-label" for="clientNameInput">Nombre y apellido</label>' +
        '<input type="text" id="clientNameInput" class="input" placeholder="Ej. Alejandro Torres" value="' + escapeHtml(state.clientName) + '" autocomplete="name" required>' +
      '</div>' +
      '<div class="form-group">' +
        '<label class="field-label" for="clientPhoneInput">Teléfono / WhatsApp</label>' +
        '<input type="tel" id="clientPhoneInput" class="input" inputmode="tel" autocomplete="tel" placeholder="Ej: 0412-1234567" value="' + escapeHtml(state.clientPhone) + '" required>' +
      '</div>' +
      '<div class="summary-box">' +
        '<div class="summary-row"><span>Servicio</span><strong>' + escapeHtml(svc ? svc.name : '-') + '</strong></div>' +
        '<div class="summary-row"><span>Duración estimada</span><strong>' + (svc ? Store.formatDurationApprox(svc.duration) : '-') + '</strong></div>' +
        '<div class="summary-row"><span>Barbero</span><strong>' + escapeHtml(barberLabel) + '</strong></div>' +
        '<div class="summary-row"><span>Fecha</span><strong>' + Store.formatDateShort(state.date) + '</strong></div>' +
        '<div class="summary-row"><span>Hora</span><strong>' + escapeHtml(state.time ? Store.formatTime12h(state.time) : '-') + '</strong></div>' +
        '<div class="summary-row total"><span>Total a pagar</span><strong>' + Store.formatCurrency(svc ? svc.price : 0) + '</strong></div>' +
      '</div>' +
      '<p class="duration-note">Los tiempos son estimados y pueden variar según el servicio.</p>';

    drawerFooter.innerHTML =
      '<button type="button" class="btn btn-secondary" data-action="prev">Atrás</button>' +
      '<button type="button" class="btn btn-primary" style="flex:1" data-action="confirm">Confirmar reserva</button>';
  }

  function renderStepReceipt() {
    const appt = state.lastAppointment;
    if (!appt) return;

    const waUrl = Store.buildClientWhatsAppUrl(appt);

    drawerBody.innerHTML =
      '<div class="receipt-wrap">' +
        '<div class="receipt-check" aria-hidden="true">' +
          '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
            '<polyline points="20 6 9 17 4 12"></polyline>' +
          '</svg>' +
        '</div>' +
        '<h3 class="receipt-title">¡Turno registrado!</h3>' +
        '<p class="receipt-sub">Tu cita quedó en estado <strong>pendiente</strong>. Envíanos la confirmación por WhatsApp.</p>' +
        '<div class="receipt-ticket">' +
          '<div class="receipt-code">' + escapeHtml(appt.id) + '</div>' +
          '<div class="summary-row"><span>Cliente</span><strong>' + escapeHtml(appt.clientName) + '</strong></div>' +
          '<div class="summary-row"><span>Servicio</span><strong>' + escapeHtml(appt.serviceName) + '</strong></div>' +
          '<div class="summary-row"><span>Duración estimada</span><strong>' + Store.formatDurationApprox(appt.duration) + '</strong></div>' +
          '<div class="summary-row"><span>Barbero</span><strong>' + escapeHtml(appt.barberName) + '</strong></div>' +
          '<div class="summary-row"><span>Fecha</span><strong>' + Store.formatDateShort(appt.date) + '</strong></div>' +
          '<div class="summary-row"><span>Hora</span><strong>' + escapeHtml(Store.formatTime12h(appt.time)) + '</strong></div>' +
          '<div class="summary-row total"><span>Total</span><strong>' + Store.formatCurrency(appt.price) + '</strong></div>' +
        '</div>' +
        '<a href="' + waUrl + '" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-block" id="receiptWaBtn">' +
          'Enviar confirmación por WhatsApp' +
        '</a>' +
      '</div>';

    drawerFooter.innerHTML =
      '<button type="button" class="btn btn-secondary btn-block" data-action="close">Listo, volver al inicio</button>';
  }

  function handleConfirm() {
    const nameInput = document.getElementById('clientNameInput');
    const phoneInput = document.getElementById('clientPhoneInput');
    state.clientName = nameInput ? nameInput.value.trim() : '';
    state.clientPhone = phoneInput ? phoneInput.value.trim() : '';

    if (state.clientName.length < 2) {
      showToast('Ingresa tu nombre para continuar', 'error');
      if (nameInput) nameInput.focus();
      return;
    }

    if (!Store.isValidPhoneVE(state.clientPhone)) {
      showToast('Ingresa un número válido, ej: 0412-1234567', 'error');
      if (phoneInput) phoneInput.focus();
      return;
    }

    const booked = Store.getBookedTimes(state.barberId, state.date);
    if (booked.has(state.time)) {
      showToast('Ese horario acaba de ocuparse. Elige otro.', 'error');
      state.step = 3;
      state.time = null;
      renderBookingStep();
      return;
    }

    const appt = Store.addAppointment({
      clientName: state.clientName,
      clientPhone: state.clientPhone,
      serviceId: state.serviceId,
      barberId: state.barberId,
      date: state.date,
      time: state.time,
      status: 'pendiente'
    });

    state.lastAppointment = appt;
    state.step = 5;
    state.clientName = '';
    state.clientPhone = '';
    showToast('Turno ' + appt.id + ' guardado con éxito', 'success');
    renderBookingStep();
  }

  /* ---- Event listeners ---- */
  openBookingBtn.addEventListener('click', function () {
    openBooking(null);
  });

  if (headerBookingBtn) {
    headerBookingBtn.addEventListener('click', function () {
      openBooking(null);
    });
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-open-booking]')) {
      openBooking(null);
    }
  });

  /* ---- Header transparente -> sólido al hacer scroll ---- */
  function initHeaderScroll() {
    const header = document.getElementById('siteHeader');
    if (!header) return;
    function sync() {
      header.classList.toggle('is-scrolled', window.scrollY > 40);
    }
    sync();
    window.addEventListener('scroll', sync, { passive: true });
  }

  closeBookingBtn.addEventListener('click', closeBooking);

  bookingModal.addEventListener('click', function (e) {
    if (e.target === bookingModal) closeBooking();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && bookingModal.classList.contains('is-open')) {
      closeBooking();
    }
  });

  servicesList.addEventListener('click', function (e) {
    const card = e.target.closest('.service-card');
    if (!card) return;
    openBooking(card.getAttribute('data-service-id'));
  });

  drawerBody.addEventListener('click', function (e) {
    const svcBtn = e.target.closest('[data-pick-service]');
    if (svcBtn) {
      state.serviceId = svcBtn.getAttribute('data-pick-service');
      renderStepService();
      return;
    }

    const barberBtn = e.target.closest('[data-pick-barber]');
    if (barberBtn) {
      state.barberId = barberBtn.getAttribute('data-pick-barber');
      renderStepBarber();
      return;
    }

    const dateBtn = e.target.closest('[data-pick-date]');
    if (dateBtn) {
      state.date = dateBtn.getAttribute('data-pick-date');
      renderStepDateTime();
      return;
    }

    const timeBtn = e.target.closest('[data-pick-time]');
    if (timeBtn && !timeBtn.disabled) {
      state.time = timeBtn.getAttribute('data-pick-time');
      renderStepDateTime();
    }
  });

  drawerBody.addEventListener('input', function (e) {
    if (e.target.id === 'clientNameInput') state.clientName = e.target.value;
    if (e.target.id === 'clientPhoneInput') state.clientPhone = e.target.value;
  });

  drawerFooter.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    if (action === 'close') {
      closeBooking();
    } else if (action === 'prev') {
      state.step = Math.max(1, state.step - 1);
      renderBookingStep();
    } else if (action === 'next') {
      if (state.step === 1 && !state.serviceId) {
        showToast('Selecciona un servicio', 'error');
        return;
      }
      if (state.step === 3 && !state.time) {
        showToast('Selecciona un horario disponible', 'error');
        return;
      }
      state.step = Math.min(4, state.step + 1);
      renderBookingStep();
    } else if (action === 'confirm') {
      handleConfirm();
    }
  });

  /* ---- Sincronización si admin modifica datos en otra pestaña ---- */
  window.addEventListener('storage', function () {
    renderServices();
    renderBarbers();
  });

  /* ---- Scroll Reveal ligero (respeta prefers-reduced-motion) ---- */
  function initScrollReveal() {
    const items = document.querySelectorAll('.reveal');
    if (!items.length) return;
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { observer.observe(el); });
  }

  /* ---- Init ---- */
  renderShopInfo();
  renderServices();
  renderBarbers();
  initHeaderScroll();
  initScrollReveal();
})();
