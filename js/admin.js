/* ==========================================================================
   KRAO Barbería — Lógica del panel de administración (js/admin.js)
   ========================================================================== */
(function () {
  'use strict';

  const Store = window.KraoStore;
  const THEME_KEY = 'krao_admin_theme';

  const state = {
    currentView: 'hoy',
    statusFilter: 'todas'
  };

  /* ---- Tema claro / oscuro persistente ---- */
  function applyTheme(theme) {
    const isDark = theme === 'dark';
    if (isDark) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    const meta = document.getElementById('metaThemeColor');
    if (meta) meta.setAttribute('content', isDark ? '#161314' : '#F5F2EB');
    document.querySelectorAll('[data-theme-label]').forEach(function (el) {
      el.textContent = isDark ? 'Modo claro' : 'Modo oscuro';
    });
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    });
  }

  function toggleTheme() {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    applyTheme(next);
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-theme-toggle]')) {
      toggleTheme();
    }
  });

  (function initTheme() {
    let saved = 'light';
    try {
      saved = localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch (e) {}
    applyTheme(saved);
  })();

  /* ---- Referencias DOM ---- */
  const authLoading = document.getElementById('authLoading');
  const authScreen = document.getElementById('authScreen');
  const loginForm = document.getElementById('loginForm');
  const adminPasswordInput = document.getElementById('adminPasswordInput');
  const authError = document.getElementById('authError');
  const loginSubmitBtn = document.getElementById('loginSubmitBtn');
  const adminApp = document.getElementById('adminApp');
  const adminDateLabel = document.getElementById('adminDateLabel');
  const desktopDateLabel = document.getElementById('desktopDateLabel');
  const logoutBtn = document.getElementById('logoutBtn');
  const logoutBtnDesktop = document.getElementById('logoutBtnDesktop');

  const kpiTotalToday = document.getElementById('kpiTotalToday');
  const kpiPending = document.getElementById('kpiPending');
  const kpiRevenue = document.getElementById('kpiRevenue');
  const pendingNavBadge = document.getElementById('pendingNavBadge');

  const todayApptsList = document.getElementById('todayApptsList');
  const allApptsList = document.getElementById('allApptsList');
  const adminServicesList = document.getElementById('adminServicesList');
  const adminBarbersList = document.getElementById('adminBarbersList');
  const statusFilterBar = document.getElementById('statusFilterBar');

  const addServiceBtn = document.getElementById('addServiceBtn');
  const addBarberBtn = document.getElementById('addBarberBtn');

  const adminModal = document.getElementById('adminModal');
  const adminModalTitle = document.getElementById('adminModalTitle');
  const adminModalBody = document.getElementById('adminModalBody');
  const adminModalFooter = document.getElementById('adminModalFooter');
  const closeAdminModalBtn = document.getElementById('closeAdminModalBtn');
  const toastContainer = document.getElementById('toastContainer');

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
    }, 2600);
  }

  /* ---- Autenticación Serverless (/api/auth) ---- */
  function showAuthError(message) {
    if (!authError) return;
    if (!message) {
      authError.textContent = '';
      authError.classList.add('is-hidden');
      return;
    }
    authError.textContent = message;
    authError.classList.remove('is-hidden');
  }

  function showDashboard() {
    authLoading.classList.add('is-hidden');
    authScreen.classList.add('is-hidden');
    adminApp.classList.remove('is-hidden');
    const dateText = Store.formatDateShort(Store.todayISO());
    adminDateLabel.textContent = dateText;
    if (desktopDateLabel) desktopDateLabel.textContent = dateText;
    renderAll();
  }

  function showLoginScreen() {
    authLoading.classList.add('is-hidden');
    adminApp.classList.add('is-hidden');
    authScreen.classList.remove('is-hidden');
    showAuthError('');
    if (adminPasswordInput) adminPasswordInput.value = '';
  }

  async function checkSession() {
    try {
      const res = await fetch('/api/auth', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store'
      });
      if (res.ok) {
        const data = await res.json().catch(function () { return {}; });
        if (data && data.authenticated) {
          showDashboard();
          return;
        }
      }
      showLoginScreen();
    } catch (e) {
      showLoginScreen();
    }
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    const password = adminPasswordInput ? adminPasswordInput.value : '';
    if (!password) {
      showAuthError('Ingresa la contraseña de administrador.');
      if (adminPasswordInput) adminPasswordInput.focus();
      return;
    }

    showAuthError('');
    if (loginSubmitBtn) {
      loginSubmitBtn.disabled = true;
      loginSubmitBtn.textContent = 'Verificando…';
    }

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ password: password })
      });
      const data = await res.json().catch(function () { return {}; });

      if (res.ok && data && data.authenticated) {
        showDashboard();
        showToast('Bienvenido a KRAO Admin', 'success');
      } else {
        showAuthError(data.error || 'No se pudo iniciar sesión.');
        showToast(data.error || 'Contraseña incorrecta', 'error');
      }
    } catch (err) {
      showAuthError('No se pudo conectar con /api/auth. Verifica que el sitio esté desplegado en Vercel.');
    } finally {
      if (loginSubmitBtn) {
        loginSubmitBtn.disabled = false;
        loginSubmitBtn.textContent = 'Ingresar';
      }
    }
  }

  async function handleLogout() {
    try {
      await fetch('/api/auth?action=logout', {
        method: 'POST',
        credentials: 'same-origin'
      });
    } catch (e) {}
    showLoginScreen();
    showToast('Sesión cerrada');
  }

  if (loginForm) loginForm.addEventListener('submit', handleLoginSubmit);
  if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);
  if (logoutBtnDesktop) logoutBtnDesktop.addEventListener('click', handleLogout);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !adminApp.classList.contains('is-hidden') && adminModal.classList.contains('is-open')) {
      closeModal();
    }
  });

  /* ---- Navegación entre vistas ---- */
  function switchView(viewName) {
    state.currentView = viewName;
    document.querySelectorAll('.view-panel').forEach(function (panel) {
      panel.classList.toggle('is-active', panel.id === 'view-' + viewName);
    });
    document.querySelectorAll('.bottom-nav .nav-item').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-view') === viewName);
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  document.querySelector('.bottom-nav').addEventListener('click', function (e) {
    const btn = e.target.closest('[data-view]');
    if (!btn) return;
    switchView(btn.getAttribute('data-view'));
  });

  /* ---- Modal helper ---- */
  function openModal(title, bodyHtml, footerHtml) {
    adminModalTitle.textContent = title;
    adminModalBody.innerHTML = bodyHtml;
    adminModalFooter.innerHTML = footerHtml;
    adminModal.classList.add('is-open');
    adminModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    adminModal.classList.remove('is-open');
    adminModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  closeAdminModalBtn.addEventListener('click', closeModal);
  adminModal.addEventListener('click', function (e) {
    if (e.target === adminModal) closeModal();
  });

  /* ---- Render tarjetas de citas ---- */
  function renderAppointmentCard(appt) {
    const waUrl = Store.buildAdminReminderUrl(appt);
    const statusLabels = {
      pendiente: 'Pendiente',
      confirmada: 'Confirmada',
      completada: 'Completada',
      cancelada: 'Cancelada'
    };

    const actionBtns = [];
    if (appt.status === 'pendiente') {
      actionBtns.push('<button type="button" class="action-btn action-btn-confirm" data-appt-status="confirmada" data-appt-id="' + escapeHtml(appt.id) + '">Confirmar</button>');
    }
    if (appt.status === 'pendiente' || appt.status === 'confirmada') {
      actionBtns.push('<button type="button" class="action-btn action-btn-complete" data-appt-status="completada" data-appt-id="' + escapeHtml(appt.id) + '">Completar</button>');
      actionBtns.push('<button type="button" class="action-btn action-btn-cancel" data-appt-status="cancelada" data-appt-id="' + escapeHtml(appt.id) + '">Cancelar</button>');
    }
    if (appt.clientPhone) {
      actionBtns.push('<a href="' + waUrl + '" target="_blank" rel="noopener noreferrer" class="action-btn action-btn-wa">WhatsApp</a>');
    }
    actionBtns.push('<button type="button" class="action-btn action-btn-delete" data-appt-delete="' + escapeHtml(appt.id) + '" aria-label="Eliminar cita">Eliminar</button>');

    return (
      '<article class="appt-card">' +
        '<div class="appt-top">' +
          '<div>' +
            '<div class="appt-client">' + escapeHtml(appt.clientName) + '</div>' +
            '<div class="appt-id">' + escapeHtml(appt.id) + (appt.clientPhone ? ' · ' + escapeHtml(appt.clientPhone) : '') + '</div>' +
          '</div>' +
          '<span class="status-badge status-' + escapeHtml(appt.status) + '">' + (statusLabels[appt.status] || appt.status) + '</span>' +
        '</div>' +
        '<div class="appt-details">' +
          '<span><strong>' + escapeHtml(appt.serviceName) + '</strong> (' + Store.formatDurationApprox(appt.duration) + ') <span class="appt-price-tag">' + Store.formatCurrency(appt.price) + '</span></span>' +
          '<span>Barbero: <strong>' + escapeHtml(appt.barberName) + '</strong></span>' +
          '<span><strong>' + Store.formatDateShort(appt.date) + '</strong> · ' + escapeHtml(Store.formatTime12h(appt.time)) + '</span>' +
        '</div>' +
        '<div class="appt-actions">' + actionBtns.join('') + '</div>' +
      '</article>'
    );
  }

  /* ---- Render Dashboard (Hoy) ---- */
  function renderDashboard() {
    const stats = Store.getStatsToday();
    kpiTotalToday.textContent = stats.totalToday;
    kpiPending.textContent = stats.pendingCount;
    kpiRevenue.textContent = Store.formatCurrency(stats.revenueCompleted);

    if (stats.pendingCount > 0) {
      pendingNavBadge.textContent = stats.pendingCount;
      pendingNavBadge.classList.remove('is-hidden');
    } else {
      pendingNavBadge.classList.add('is-hidden');
    }

    const today = Store.todayISO();
    const todayAppts = Store.getAppointments().filter(function (a) { return a.date === today; });
    if (!todayAppts.length) {
      todayApptsList.innerHTML = '<div class="empty-state">Aún no hay citas agendadas para hoy.</div>';
      return;
    }
    todayApptsList.innerHTML = todayAppts.map(renderAppointmentCard).join('');
  }

  /* ---- Render Pestaña Citas ---- */
  function renderAppointmentsList() {
    let list = Store.getAppointments();
    if (state.statusFilter !== 'todas') {
      list = list.filter(function (a) { return a.status === state.statusFilter; });
    }
    if (!list.length) {
      allApptsList.innerHTML = '<div class="empty-state">No hay citas en este estado.</div>';
      return;
    }
    allApptsList.innerHTML = list.map(renderAppointmentCard).join('');
  }

  /* ---- Render Pestaña Servicios ---- */
  function renderServices() {
    const list = Store.getServices();
    if (!list.length) {
      adminServicesList.innerHTML = '<div class="empty-state">Agrega tu primer servicio con "+ Nuevo".</div>';
      return;
    }
    adminServicesList.innerHTML = list.map(function (srv) {
      return (
        '<article class="manage-card">' +
          '<div class="manage-left">' +
            '<div>' +
              '<div class="manage-title">' + escapeHtml(srv.name) + '</div>' +
              '<div class="manage-meta">' + Store.formatDurationApprox(srv.duration) + ' · <span class="manage-price">' + Store.formatCurrency(srv.price) + '</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="manage-actions">' +
            '<button type="button" class="action-btn" data-edit-service="' + escapeHtml(srv.id) + '">Editar</button>' +
            '<button type="button" class="action-btn action-btn-cancel" data-delete-service="' + escapeHtml(srv.id) + '">Eliminar</button>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  /* ---- Render Pestaña Barberos ---- */
  function renderBarbers() {
    const list = Store.getBarbers();
    if (!list.length) {
      adminBarbersList.innerHTML = '<div class="empty-state">Agrega tu primer barbero con "+ Nuevo".</div>';
      return;
    }
    adminBarbersList.innerHTML = list.map(function (b) {
      const isActive = b.active !== false;
      return (
        '<article class="manage-card' + (isActive ? '' : ' is-inactive') + '">' +
          '<div class="manage-left">' +
            '<div class="option-avatar" aria-hidden="true">' + escapeHtml(b.initials || Store.computeInitials(b.name)) + '</div>' +
            '<div>' +
              '<div class="manage-title">' + escapeHtml(b.name) + '</div>' +
              '<div class="manage-meta">' + escapeHtml(b.specialty) + ' · ' + (isActive ? 'Disponible' : 'No disponible') + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="manage-actions">' +
            '<label class="switch" title="' + (isActive ? 'Desactivar barbero' : 'Activar barbero') + '">' +
              '<input type="checkbox" data-toggle-barber="' + escapeHtml(b.id) + '"' + (isActive ? ' checked' : '') + '>' +
              '<span class="switch-slider"></span>' +
            '</label>' +
            '<button type="button" class="action-btn action-btn-cancel" data-delete-barber="' + escapeHtml(b.id) + '" aria-label="Eliminar barbero">✕</button>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  function renderAll() {
    renderDashboard();
    renderAppointmentsList();
    renderServices();
    renderBarbers();
  }

  /* ---- Acciones rápidas de citas ---- */
  function handleApptClick(e) {
    const statusBtn = e.target.closest('[data-appt-status]');
    if (statusBtn) {
      const id = statusBtn.getAttribute('data-appt-id');
      const status = statusBtn.getAttribute('data-appt-status');
      Store.updateAppointmentStatus(id, status);
      const labels = {
        confirmada: 'Cita confirmada',
        completada: 'Cita marcada como completada',
        cancelada: 'Cita cancelada'
      };
      showToast(labels[status] || 'Estado actualizado', status === 'cancelada' ? 'error' : 'success');
      renderAll();
      return;
    }

    const delBtn = e.target.closest('[data-appt-delete]');
    if (delBtn) {
      const id = delBtn.getAttribute('data-appt-delete');
      openModal(
        'Eliminar cita',
        '<p style="color:var(--text-muted);font-size:0.9rem;">¿Seguro que deseas eliminar permanentemente la cita <strong>' + escapeHtml(id) + '</strong>?</p>',
        '<button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>' +
        '<button type="button" class="btn btn-danger" style="flex:1" id="confirmDeleteBtn">Eliminar</button>'
      );
      document.getElementById('confirmDeleteBtn').addEventListener('click', function () {
        Store.deleteAppointment(id);
        closeModal();
        showToast('Cita eliminada');
        renderAll();
      });
    }
  }

  todayApptsList.addEventListener('click', handleApptClick);
  allApptsList.addEventListener('click', handleApptClick);

  /* ---- Filtros de Citas ---- */
  statusFilterBar.addEventListener('click', function (e) {
    const chip = e.target.closest('[data-filter]');
    if (!chip) return;
    state.statusFilter = chip.getAttribute('data-filter');
    statusFilterBar.querySelectorAll('.filter-chip').forEach(function (c) {
      c.classList.toggle('is-active', c === chip);
    });
    renderAppointmentsList();
  });

  /* ---- Modal Nueva Cita (Walk-in) ---- */
  function openWalkInModal() {
    const services = Store.getServices();
    const barbers = Store.getActiveBarbers();
    const slots = Store.getTimeSlots();

    if (!services.length) {
      showToast('Primero agrega al menos un servicio', 'error');
      return;
    }

    const svcOpts = services.map(function (s) {
      return '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.name) + ' (' + Store.formatCurrency(s.price) + ' · ' + Store.formatDurationApprox(s.duration) + ')</option>';
    }).join('');

    const barberOpts = ['<option value="any">Cualquiera disponible</option>'].concat(
      barbers.map(function (b) {
        return '<option value="' + escapeHtml(b.id) + '">' + escapeHtml(b.name) + '</option>';
      })
    ).join('');

    const slotOpts = slots.map(function (t) {
      return '<option value="' + t + '"' + (t === '12:00' ? ' selected' : '') + '>' + Store.formatTime12h(t) + '</option>';
    }).join('');

    openModal(
      'Nueva cita (Walk-in)',
      '<form id="walkInForm">' +
        '<div class="form-group">' +
          '<label class="field-label" for="wiClient">Nombre del cliente</label>' +
          '<input type="text" id="wiClient" class="input" placeholder="Ej. Mateo López" required>' +
        '</div>' +
        '<div class="form-group">' +
          '<label class="field-label" for="wiPhone">Teléfono / WhatsApp</label>' +
          '<input type="tel" id="wiPhone" class="input" inputmode="tel" autocomplete="tel" placeholder="Ej: 0412-1234567">' +
        '</div>' +
        '<div class="form-group">' +
          '<label class="field-label" for="wiService">Servicio</label>' +
          '<select id="wiService" class="input">' + svcOpts + '</select>' +
        '</div>' +
        '<div class="form-group">' +
          '<label class="field-label" for="wiBarber">Barbero</label>' +
          '<select id="wiBarber" class="input">' + barberOpts + '</select>' +
        '</div>' +
        '<div class="form-row-2">' +
          '<div class="form-group">' +
            '<label class="field-label" for="wiDate">Fecha</label>' +
            '<input type="date" id="wiDate" class="input" value="' + Store.todayISO() + '">' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="field-label" for="wiTime">Hora</label>' +
            '<select id="wiTime" class="input">' + slotOpts + '</select>' +
          '</div>' +
        '</div>' +
        '<div class="form-group">' +
          '<label class="field-label" for="wiStatus">Estado inicial</label>' +
          '<select id="wiStatus" class="input">' +
            '<option value="confirmada" selected>Confirmada</option>' +
            '<option value="pendiente">Pendiente</option>' +
            '<option value="completada">Completada</option>' +
          '</select>' +
        '</div>' +
      '</form>',
      '<button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>' +
      '<button type="button" class="btn btn-primary" style="flex:1" id="saveWalkInBtn">Guardar cita</button>'
    );

    document.getElementById('saveWalkInBtn').addEventListener('click', function () {
      const clientName = document.getElementById('wiClient').value.trim();
      const rawPhone = document.getElementById('wiPhone').value.trim();
      if (clientName.length < 2) {
        showToast('Ingresa el nombre del cliente', 'error');
        return;
      }
      if (rawPhone && !Store.isValidPhoneVE(rawPhone)) {
        showToast('Ingresa un número válido, ej: 0412-1234567', 'error');
        document.getElementById('wiPhone').focus();
        return;
      }
      const appt = Store.addAppointment({
        clientName: clientName,
        clientPhone: rawPhone,
        serviceId: document.getElementById('wiService').value,
        barberId: document.getElementById('wiBarber').value,
        date: document.getElementById('wiDate').value || Store.todayISO(),
        time: document.getElementById('wiTime').value,
        status: document.getElementById('wiStatus').value
      });
      closeModal();
      showToast('Cita ' + appt.id + ' creada', 'success');
      renderAll();
    });
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-open-walkin]')) {
      openWalkInModal();
    } else if (e.target.closest('[data-modal-close]')) {
      closeModal();
    }
  });

  /* ---- CRUD Servicios ---- */
  function openServiceModal(existing) {
    const isEdit = Boolean(existing);
    openModal(
      isEdit ? 'Editar servicio' : 'Nuevo servicio',
      '<div class="form-group">' +
        '<label class="field-label" for="svcName">Nombre</label>' +
        '<input type="text" id="svcName" class="input" placeholder="Ej. Corte Taper Fade" value="' + escapeHtml(isEdit ? existing.name : '') + '">' +
      '</div>' +
      '<div class="form-group">' +
        '<label class="field-label" for="svcDesc">Descripción corta</label>' +
        '<input type="text" id="svcDesc" class="input" placeholder="Ej. Acabado con navaja y peinado" value="' + escapeHtml(isEdit ? existing.description : '') + '">' +
      '</div>' +
      '<div class="form-row-2">' +
        '<div class="form-group">' +
          '<label class="field-label" for="svcPrice">Precio (USD)</label>' +
          '<input type="number" id="svcPrice" class="input" min="0" step="1" value="' + (isEdit ? existing.price : 15) + '">' +
        '</div>' +
        '<div class="form-group">' +
          '<label class="field-label" for="svcDuration">Duración estimada (min)</label>' +
          '<input type="number" id="svcDuration" class="input" min="5" step="5" value="' + (isEdit ? existing.duration : 30) + '">' +
        '</div>' +
      '</div>',
      '<button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>' +
      '<button type="button" class="btn btn-primary" style="flex:1" id="saveServiceBtn">' + (isEdit ? 'Guardar cambios' : 'Agregar') + '</button>'
    );

    document.getElementById('saveServiceBtn').addEventListener('click', function () {
      const name = document.getElementById('svcName').value.trim();
      const description = document.getElementById('svcDesc').value.trim();
      const price = Number(document.getElementById('svcPrice').value);
      const duration = parseInt(document.getElementById('svcDuration').value, 10);

      if (name.length < 2) {
        showToast('Ingresa un nombre válido', 'error');
        return;
      }
      if (isNaN(price) || price < 0) {
        showToast('Ingresa un precio válido', 'error');
        return;
      }

      if (isEdit) {
        Store.updateService(existing.id, { name: name, description: description, price: price, duration: duration });
        showToast('Servicio actualizado', 'success');
      } else {
        Store.addService({ name: name, description: description, price: price, duration: duration });
        showToast('Servicio agregado', 'success');
      }
      closeModal();
      renderServices();
    });
  }

  addServiceBtn.addEventListener('click', function () {
    openServiceModal(null);
  });

  adminServicesList.addEventListener('click', function (e) {
    const editBtn = e.target.closest('[data-edit-service]');
    if (editBtn) {
      const srv = Store.getServiceById(editBtn.getAttribute('data-edit-service'));
      if (srv) openServiceModal(srv);
      return;
    }

    const delBtn = e.target.closest('[data-delete-service]');
    if (delBtn) {
      const id = delBtn.getAttribute('data-delete-service');
      Store.deleteService(id);
      showToast('Servicio eliminado');
      renderServices();
    }
  });

  /* ---- CRUD Barberos ---- */
  addBarberBtn.addEventListener('click', function () {
    openModal(
      'Nuevo barbero',
      '<div class="form-group">' +
        '<label class="field-label" for="brbName">Nombre completo</label>' +
        '<input type="text" id="brbName" class="input" placeholder="Ej. Samuel Díaz">' +
      '</div>' +
      '<div class="form-group">' +
        '<label class="field-label" for="brbSpecialty">Especialidad</label>' +
        '<input type="text" id="brbSpecialty" class="input" placeholder="Ej. Fade Moderno & Barba">' +
      '</div>',
      '<button type="button" class="btn btn-secondary" data-modal-close>Cancelar</button>' +
      '<button type="button" class="btn btn-primary" style="flex:1" id="saveBarberBtn">Agregar barbero</button>'
    );

    document.getElementById('saveBarberBtn').addEventListener('click', function () {
      const name = document.getElementById('brbName').value.trim();
      const specialty = document.getElementById('brbSpecialty').value.trim();
      if (name.length < 2) {
        showToast('Ingresa el nombre del barbero', 'error');
        return;
      }
      Store.addBarber({ name: name, specialty: specialty || 'Barbero General', active: true });
      closeModal();
      showToast('Barbero agregado', 'success');
      renderBarbers();
    });
  });

  adminBarbersList.addEventListener('change', function (e) {
    const toggle = e.target.closest('[data-toggle-barber]');
    if (!toggle) return;
    const updated = Store.toggleBarber(toggle.getAttribute('data-toggle-barber'));
    if (updated) {
      showToast(updated.name + (updated.active ? ' disponible' : ' desactivado'), updated.active ? 'success' : '');
      renderBarbers();
    }
  });

  adminBarbersList.addEventListener('click', function (e) {
    const delBtn = e.target.closest('[data-delete-barber]');
    if (!delBtn) return;
    Store.deleteBarber(delBtn.getAttribute('data-delete-barber'));
    showToast('Barbero eliminado');
    renderBarbers();
  });

  /* ---- Sincronización entre pestañas ---- */
  window.addEventListener('storage', function () {
    if (!adminApp.classList.contains('is-hidden')) {
      renderAll();
    }
  });

  /* ---- Init ---- */
  checkSession();
})();
