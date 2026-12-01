const STORAGE_KEY = 'lead-workflow-demo-v1';
const STATUSES = ['New', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost'];
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
const seed = [
  { id: uid(), name: 'Acme Studio', email: 'hello@acmestudio.example', source: 'Website', service: 'Web App', status: 'New', notes: 'Needs landing page + form workflow.', createdAt: Date.now() - 86400000 * 3 },
  { id: uid(), name: 'Northstar Labs', email: 'ops@northstar.example', source: 'LinkedIn', service: 'AI Automation', status: 'Qualified', notes: 'Wants lead enrichment automation.', createdAt: Date.now() - 86400000 * 2 },
  { id: uid(), name: 'Retail Pulse', email: 'team@retailpulse.example', source: 'Referral', service: 'Dashboard', status: 'Proposal', notes: 'Asked for fixed-price dashboard scope.', createdAt: Date.now() - 86400000 * 1 },
  { id: uid(), name: 'BluePeak', email: 'contact@bluepeak.example', source: 'Email', service: 'Web Scraping', status: 'Won', notes: 'Small public-data scraping demo delivered.', createdAt: Date.now() - 86400000 * 5 },
];

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
let leads = load();
let view = 'dashboard';

function load() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || structuredClone(seed); }
  catch { return structuredClone(seed); }
}
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(leads)); }
function esc(s='') { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function setView(next) {
  view = next;
  $$('.nav').forEach(n => n.classList.toggle('active', n.dataset.view === next));
  $('#dashboardView').classList.toggle('hidden', next !== 'dashboard');
  $('#leadsView').classList.toggle('hidden', next !== 'leads');
  $('#workflowView').classList.toggle('hidden', next !== 'workflow');
  $('#viewTitle').textContent = next[0].toUpperCase() + next.slice(1);
  render();
}

function stats() {
  const total = leads.length;
  const won = leads.filter(l => l.status === 'Won').length;
  const active = leads.filter(l => ['New','Contacted','Qualified','Proposal'].includes(l.status)).length;
  const conv = total ? Math.round((won / total) * 100) : 0;
  return [
    { label: 'Total leads', value: total, delta: 'All demo records' },
    { label: 'Active pipeline', value: active, delta: 'Needs action/follow-up' },
    { label: 'Won', value: won, delta: 'Closed successfully' },
    { label: 'Win rate', value: conv + '%', delta: 'Demo metric' },
  ];
}

function renderStats() {
  $('#stats').innerHTML = stats().map(s => `<div class="stat"><div class="label">${s.label}</div><div class="value">${s.value}</div><div class="delta">${s.delta}</div></div>`).join('');
}

function renderPipeline() {
  const total = Math.max(leads.length, 1);
  $('#pipeline').innerHTML = STATUSES.map(status => {
    const count = leads.filter(l => l.status === status).length;
    const pct = Math.round((count / total) * 100);
    return `<div class="pipe-row"><div>${status}</div><div class="bar"><span style="width:${pct}%"></span></div><div class="count">${count}</div></div>`;
  }).join('');
}

function renderTable() {
  const q = $('#search').value.toLowerCase().trim();
  const sf = $('#statusFilter').value;
  const rows = leads.filter(l => {
    const matchQ = !q || l.name.toLowerCase().includes(q) || l.email.toLowerCase().includes(q);
    const matchS = !sf || l.status === sf;
    return matchQ && matchS;
  }).sort((a,b) => b.createdAt - a.createdAt);
  $('#leadsTable').innerHTML = rows.map(l => `
    <tr>
      <td><strong>${esc(l.name)}</strong><div class="muted" style="font-size:12px">${esc(l.email)}</div></td>
      <td>${esc(l.service)}</td>
      <td>${esc(l.source)}</td>
      <td><span class="badge s-${esc(l.status)}">${esc(l.status)}</span></td>
      <td>${esc(l.notes || '-')}</td>
      <td>
        <select class="action" data-id="${l.id}">
          ${STATUSES.map(s => `<option ${s===l.status?'selected':''}>${s}</option>`).join('')}
        </select>
      </td>
    </tr>`).join('') || `<tr><td colspan="6" class="muted">No leads match the current filter.</td></tr>`;
  $$('#leadsTable select').forEach(sel => sel.addEventListener('change', (e) => {
    const lead = leads.find(x => x.id === e.target.dataset.id);
    if (lead) { lead.status = e.target.value; save(); render(); }
  }));
}

function render() {
  renderStats();
  renderPipeline();
  renderTable();
}

function showFormMsg(msg, type='error') {
  let el = document.getElementById('formMsg');
  if (!el) { el = document.createElement('div'); el.id='formMsg'; $('#leadForm').appendChild(el); }
  el.textContent = msg;
  el.style.cssText = `padding:10px 12px;border-radius:10px;font-size:13px;font-weight:600;${type==='error'?'background:#fef2f2;color:#991b1b;border:1px solid #fecaca;':'background:#ecfdf5;color:#166534;border:1px solid #bbf7d0;'}`;
  clearTimeout(el._t);
  el._t = setTimeout(()=>{ el.textContent=''; el.style.cssText=''; }, 3500);
}

$('#leadForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const name = fd.get('name').trim();
  const emailRaw = fd.get('email').trim();
  const email = emailRaw.toLowerCase();
  const source = fd.get('source');
  const service = fd.get('service');
  const notes = fd.get('notes').trim();
  if (!name || !emailRaw) { showFormMsg('Name and email are required.'); return; }
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!emailOk) { showFormMsg('Please enter a valid email address.'); return; }
  const dup = leads.find(l => (l.email||'').toLowerCase() === email);
  if (dup) { showFormMsg(`Duplicate lead: ${dup.name} (${dup.email}) already exists.`); return; }
  leads.unshift({
    id: uid(),
    name, email: emailRaw, source, service,
    status: 'New',
    notes,
    createdAt: Date.now(),
  });
  save(); e.target.reset(); showFormMsg('Lead added.', 'ok'); setView('leads');
});
$('#search').addEventListener('input', renderTable);
$('#statusFilter').addEventListener('change', renderTable);
$$('.nav').forEach(n => n.addEventListener('click', () => setView(n.dataset.view)));
$('#resetBtn').addEventListener('click', () => { leads = structuredClone(seed); save(); render(); });
render();
