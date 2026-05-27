
'use strict';


let currentUser  = null;   // { id, name, email, password }
let currentPage  = 'dashboard';
let modalTicketId = null;  // ID do ticket aberto no modal


document.addEventListener('DOMContentLoaded', () => {
  const saved = localStorage.getItem('tf_currentUser');
  if (saved) {
    currentUser = JSON.parse(saved);
    showApp();
  } else {
    showLogin();
  }
});


function showLogin() {
  document.getElementById('loginScreen').classList.add('active');
  document.getElementById('appScreen').classList.remove('active');
}

function showApp() {
  document.getElementById('loginScreen').classList.remove('active');
  document.getElementById('appScreen').classList.add('active');
  updateTopbar();
  navigate('dashboard');
}


function showRegister() {
  document.getElementById('loginCard').classList.add('d-none');
  document.getElementById('registerCard').classList.remove('d-none');
}

function showLogin_() {
  document.getElementById('registerCard').classList.add('d-none');
  document.getElementById('loginCard').classList.remove('d-none');
}
// alias para onclick inline
function showLogin(fromLink) { showLogin_(); }

function getUsers() {
  return JSON.parse(localStorage.getItem('tf_users') || '[]');
}

function saveUsers(users) {
  localStorage.setItem('tf_users', JSON.stringify(users));
}

function login() {
  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errEl    = document.getElementById('loginError');

  if (!email || !password) {
    return showError(errEl, 'Preencha todos os campos.');
  }

  const users = getUsers();
  const user  = users.find(u => u.email === email && u.password === password);

  if (!user) {
    return showError(errEl, 'E-mail ou senha inválidos.');
  }

  errEl.classList.add('d-none');
  currentUser = user;
  localStorage.setItem('tf_currentUser', JSON.stringify(user));
  showApp();
}

function register() {
  const name     = document.getElementById('regName').value.trim();
  const email    = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  const errEl    = document.getElementById('registerError');

  if (!name || !email || !password) {
    return showError(errEl, 'Preencha todos os campos.');
  }

  if (password.length < 6) {
    return showError(errEl, 'A senha precisa ter pelo menos 6 caracteres.');
  }

  const users = getUsers();

  if (users.find(u => u.email === email)) {
    return showError(errEl, 'Este e-mail já está cadastrado.');
  }

  const newUser = {
    id: generateId(),
    name,
    email,
    password,
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  saveUsers(users);

  currentUser = newUser;
  localStorage.setItem('tf_currentUser', JSON.stringify(newUser));

  errEl.classList.add('d-none');
  showApp();
  toast('Conta criada com sucesso! Bem-vindo(a), ' + name + '.', 'success');
}

function logout() {
  currentUser = null;
  localStorage.removeItem('tf_currentUser');
  showLogin();
  // Limpa campos de login
  document.getElementById('loginEmail').value    = '';
  document.getElementById('loginPassword').value = '';
}


function navigate(page) {
  currentPage = page;

  // Páginas e títulos
  const pages = {
    dashboard: { id: 'pageDashboard', title: 'Dashboard' },
    tickets:   { id: 'pageTickets',   title: 'Meus Chamados' },
    novo:      { id: 'pageNovo',      title: 'Novo Chamado' },
    perfil:    { id: 'pagePerfil',    title: 'Perfil' },
  };

  // Oculta todas as páginas
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

  // Mostra a página selecionada
  const target = pages[page];
  if (target) {
    document.getElementById(target.id).classList.add('active');
    document.getElementById('topbarTitle').textContent = target.title;
  }

  // Atualiza nav ativo
  document.querySelectorAll('.nav-link-custom').forEach(el => el.classList.remove('active'));
  const navMap = { dashboard: 0, tickets: 1, novo: 2, perfil: 3 };
  const navLinks = document.querySelectorAll('.sidebar-nav .nav-link-custom');
  if (navMap[page] !== undefined) {
    navLinks[navMap[page]]?.classList.add('active');
  }

  // Ações específicas por página
  if (page === 'dashboard')  renderDashboard();
  if (page === 'tickets')    renderTickets();
  if (page === 'novo')       initNewTicketForm();
  if (page === 'perfil')     renderPerfil();

  // Fecha sidebar no mobile
  document.getElementById('sidebar').classList.remove('open');
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}


function updateTopbar() {
  if (!currentUser) return;
  document.getElementById('topbarName').textContent  = currentUser.name.split(' ')[0];
  document.getElementById('topbarAvatar').textContent = currentUser.name.charAt(0).toUpperCase();
}


function getTickets() {
  return JSON.parse(localStorage.getItem('tf_tickets') || '[]');
}

function saveTickets(tickets) {
  localStorage.setItem('tf_tickets', JSON.stringify(tickets));
}

function getUserTickets() {
  return getTickets().filter(t => t.userId === currentUser.id);
}

function initNewTicketForm() {
  document.getElementById('editingId').value = '';
  document.getElementById('ticketTitle').value    = '';
  document.getElementById('ticketCategory').value = '';
  document.getElementById('ticketPriority').value = '';
  document.getElementById('ticketDesc').value     = '';
  document.getElementById('statusField').style.display = 'none';
  document.getElementById('formTitle').textContent   = 'Abrir Novo Chamado';
  document.getElementById('formBtnText').textContent = 'Abrir Chamado';
  document.getElementById('formError').classList.add('d-none');
}

function saveTicket() {
  const title    = document.getElementById('ticketTitle').value.trim();
  const category = document.getElementById('ticketCategory').value;
  const priority = document.getElementById('ticketPriority').value;
  const desc     = document.getElementById('ticketDesc').value.trim();
  const errEl    = document.getElementById('formError');
  const editId   = document.getElementById('editingId').value;

  if (!title || !category || !priority || !desc) {
    return showError(errEl, 'Preencha todos os campos obrigatórios.');
  }

  errEl.classList.add('d-none');
  const tickets = getTickets();

  if (editId) {
    // Edição
    const idx = tickets.findIndex(t => t.id === editId);
    if (idx !== -1) {
      tickets[idx].title    = title;
      tickets[idx].category = category;
      tickets[idx].priority = priority;
      tickets[idx].desc     = desc;
      tickets[idx].status   = document.getElementById('ticketStatus').value;
      tickets[idx].updatedAt = new Date().toISOString();
    }
    saveTickets(tickets);
    toast('Chamado atualizado com sucesso!', 'success');
  } else {
    // Novo
    const ticket = {
      id:        generateId(),
      number:    nextTicketNumber(),
      userId:    currentUser.id,
      title,
      category,
      priority,
      status:    'Aberto',
      desc,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    tickets.push(ticket);
    saveTickets(tickets);
    toast('Chamado #' + ticket.number.toString().padStart(4, '0') + ' aberto com sucesso!', 'success');
  }

  navigate('tickets');
}

function editTicket(id) {
  const ticket = getTickets().find(t => t.id === id);
  if (!ticket) return;

  navigate('novo');

  document.getElementById('editingId').value        = id;
  document.getElementById('ticketTitle').value      = ticket.title;
  document.getElementById('ticketCategory').value   = ticket.category;
  document.getElementById('ticketPriority').value   = ticket.priority;
  document.getElementById('ticketDesc').value       = ticket.desc;
  document.getElementById('ticketStatus').value     = ticket.status;
  document.getElementById('statusField').style.display = 'block';
  document.getElementById('formTitle').textContent      = 'Editar Chamado';
  document.getElementById('formBtnText').textContent    = 'Salvar alterações';
  document.getElementById('formError').classList.add('d-none');
}

function editFromModal() {
  if (modalTicketId) editTicket(modalTicketId);
}

function deleteTicket(id) {
  if (!confirm('Deseja excluir este chamado? Esta ação não pode ser desfeita.')) return;
  const tickets = getTickets().filter(t => t.id !== id);
  saveTickets(tickets);
  toast('Chamado excluído.', 'error');
  renderTickets();
  renderDashboard();
}

function cancelEdit() {
  navigate('tickets');
}

function nextTicketNumber() {
  const all = getTickets();
  return all.length === 0 ? 1 : Math.max(...all.map(t => t.number || 0)) + 1;
}


function renderDashboard() {
  if (!currentUser) return;
  const tickets = getUserTickets();

  document.getElementById('dashName').textContent   = currentUser.name.split(' ')[0];
  document.getElementById('statTotal').textContent  = tickets.length;
  document.getElementById('statAberto').textContent = tickets.filter(t => t.status === 'Aberto').length;
  document.getElementById('statAndamento').textContent = tickets.filter(t => t.status === 'Em andamento').length;
  document.getElementById('statResolvido').textContent = tickets.filter(t => t.status === 'Resolvido').length;

  const recent = [...tickets].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
  const container = document.getElementById('dashRecentList');

  if (recent.length === 0) {
    container.innerHTML = emptyState('bi-ticket-detailed', 'Nenhum chamado ainda. Que tal abrir o primeiro?');
    return;
  }

  container.innerHTML = recent.map(t => ticketItemHTML(t, true)).join('');
}


function renderTickets() {
  const search   = document.getElementById('searchInput')?.value.toLowerCase() || '';
  const status   = document.getElementById('filterStatus')?.value || '';
  const priority = document.getElementById('filterPriority')?.value || '';
  const category = document.getElementById('filterCategory')?.value || '';

  let tickets = getUserTickets().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (search)   tickets = tickets.filter(t =>
    t.title.toLowerCase().includes(search) ||
    ('#' + String(t.number).padStart(4, '0')).includes(search)
  );
  if (status)   tickets = tickets.filter(t => t.status === status);
  if (priority) tickets = tickets.filter(t => t.priority === priority);
  if (category) tickets = tickets.filter(t => t.category === category);

  const container = document.getElementById('ticketsList');
  if (tickets.length === 0) {
    container.innerHTML = emptyState('bi-search', 'Nenhum chamado encontrado com esses filtros.');
    return;
  }

  container.innerHTML = tickets.map(t => ticketItemHTML(t, false)).join('');
}


function ticketItemHTML(t, compact) {
  const num = '#' + String(t.number).padStart(4, '0');
  const statusClass    = statusCSS(t.status);
  const priorityClass  = priorityCSS(t.priority);
  const date           = formatDate(t.createdAt);

  return `
    <div class="ticket-item" onclick="openModal('${t.id}')">
      <span class="ticket-item-id">${num}</span>
      <div class="ticket-item-info">
        <div class="ticket-item-title">${escapeHTML(t.title)}</div>
        <div class="ticket-item-meta">${t.category} · ${date}</div>
      </div>
      <div class="ticket-item-badges">
        <span class="badge-status ${statusClass}">${t.status}</span>
        <span class="badge-priority ${priorityClass}">${t.priority}</span>
      </div>
      ${!compact ? `
      <div class="ticket-actions" onclick="event.stopPropagation()">
        <button class="btn-icon" title="Editar" onclick="editTicket('${t.id}')">
          <i class="bi bi-pencil"></i>
        </button>
        <button class="btn-icon danger" title="Excluir" onclick="deleteTicket('${t.id}')">
          <i class="bi bi-trash"></i>
        </button>
      </div>` : ''}
    </div>`;
}

function openModal(id) {
  const ticket = getTickets().find(t => t.id === id);
  if (!ticket) return;

  modalTicketId = id;

  document.getElementById('modalId').textContent     = '#' + String(ticket.number).padStart(4, '0');
  document.getElementById('modalTitle').textContent  = ticket.title;
  document.getElementById('modalDesc').textContent   = ticket.desc;
  document.getElementById('modalDate').textContent   = formatDate(ticket.createdAt, true);

  const statusEl   = document.getElementById('modalStatus');
  statusEl.textContent = ticket.status;
  statusEl.className   = 'badge-status ' + statusCSS(ticket.status);

  const priorityEl = document.getElementById('modalPriority');
  priorityEl.textContent = ticket.priority;
  priorityEl.className   = 'badge-priority ' + priorityCSS(ticket.priority);

  const catEl = document.getElementById('modalCategory');
  catEl.textContent = ticket.category;
  catEl.className   = 'badge-category';

  const modal = new bootstrap.Modal(document.getElementById('ticketModal'));
  modal.show();
}


function renderPerfil() {
  if (!currentUser) return;
  document.getElementById('profileAvatar').textContent = currentUser.name.charAt(0).toUpperCase();
  document.getElementById('profileName').textContent   = currentUser.name;
  document.getElementById('profileEmail').textContent  = currentUser.email;
  document.getElementById('editName').value            = currentUser.name;
  document.getElementById('editPassword').value        = '';
  document.getElementById('profileMsg').classList.add('d-none');

  const tickets   = getUserTickets();
  document.getElementById('psTotal').textContent     = tickets.length;
  document.getElementById('psResolvidos').textContent= tickets.filter(t => t.status === 'Resolvido' || t.status === 'Fechado').length;
  document.getElementById('psAbertos').textContent   = tickets.filter(t => t.status === 'Aberto').length;
}

function saveProfile() {
  const name     = document.getElementById('editName').value.trim();
  const password = document.getElementById('editPassword').value;
  const msgEl    = document.getElementById('profileMsg');

  if (!name) {
    return showError(msgEl, 'O nome não pode ficar vazio.');
  }

  const users = getUsers();
  const idx   = users.findIndex(u => u.id === currentUser.id);

  if (idx === -1) return;

  users[idx].name = name;
  if (password.length >= 6) users[idx].password = password;
  else if (password.length > 0 && password.length < 6) {
    return showError(msgEl, 'A nova senha precisa ter ao menos 6 caracteres.');
  }

  saveUsers(users);
  currentUser = users[idx];
  localStorage.setItem('tf_currentUser', JSON.stringify(currentUser));

  msgEl.classList.remove('d-none');
  msgEl.classList.add('success');
  msgEl.textContent = 'Perfil atualizado com sucesso!';

  updateTopbar();
  renderPerfil();
  toast('Perfil atualizado!', 'success');
}


function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 6);
}

function formatDate(iso, full = false) {
  const d = new Date(iso);
  if (full) {
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString('pt-BR');
}

function statusCSS(status) {
  const map = {
    'Aberto':       'status-aberto',
    'Em andamento': 'status-andamento',
    'Resolvido':    'status-resolvido',
    'Fechado':      'status-fechado',
  };
  return map[status] || 'status-aberto';
}

function priorityCSS(priority) {
  const map = { 'Alta': 'priority-alta', 'Média': 'priority-media', 'Baixa': 'priority-baixa' };
  return map[priority] || 'priority-baixa';
}

function escapeHTML(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function showError(el, msg) {
  el.classList.remove('d-none', 'success');
  el.textContent = msg;
}

function emptyState(icon, msg) {
  return `<div class="empty-state"><i class="bi ${icon}"></i><p>${msg}</p></div>`;
}


function toast(msg, type = 'default') {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = `toast-item ${type}`;
  el.innerHTML = `<i class="bi ${type === 'success' ? 'bi-check-circle' : type === 'error' ? 'bi-x-circle' : 'bi-info-circle'} me-2"></i>${msg}`;
  container.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity 0.4s';
    el.style.opacity    = '0';
    setTimeout(() => el.remove(), 400);
  }, 3200);
}
