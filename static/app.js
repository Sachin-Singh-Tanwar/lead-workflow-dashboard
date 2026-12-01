const $ = s => document.querySelector(s);
const esc = (s='') => String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let selectedId = null;
async function load(){
  const q = encodeURIComponent($('#q').value.trim());
  const status = encodeURIComponent($('#fstatus').value);
  const res = await fetch(`/api/leads?q=${q}&status=${status}`);
  const d = await res.json();
  if ($('#fstatus').options.length <= 1) d.stages.forEach(s=>$('#fstatus').add(new Option(s,s)));
  const s=d.stats;
  $('#stats').innerHTML = [['Total',s.total],['Active',s.active],['Won',s.won],['Lost',s.lost]].map(([k,v])=>`<div class="stat"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('');
  $('#tbody').innerHTML = d.items.map(r=>`<tr>
    <td><strong>${esc(r.name)}</strong><div class="muted" style="font-size:12px">${esc(r.email)}</div></td>
    <td>${esc(r.service||'-')}</td><td>${esc(r.source||'-')}</td>
    <td><span class="badge s-${esc(r.status)}">${esc(r.status)}</span></td>
    <td class="muted" style="font-size:12px">${esc((r.updated_at||'').slice(0,16))}</td>
    <td style="white-space:nowrap">
      <button class="small" data-act="view" data-id="${r.id}">View</button>
      <select class="small" data-act="status" data-id="${r.id}">${d.stages.map(st=>`<option ${st===r.status?'selected':''}>${st}</option>`).join('')}</select>
      <button class="small danger" data-act="del" data-id="${r.id}">Delete</button>
    </td></tr>`).join('') || `<tr><td colspan="6" class="muted">No leads found.</td></tr>`;
  bind();
  if (selectedId) view(selectedId);
}
function bind(){
  document.querySelectorAll('[data-act="view"]').forEach(b=>b.onclick=()=>view(b.dataset.id));
  document.querySelectorAll('[data-act="del"]').forEach(b=>b.onclick=async()=>{ if(!confirm('Delete lead?')) return; await fetch(`/api/leads/${b.dataset.id}`,{method:'DELETE'}); if(String(selectedId)===String(b.dataset.id)){selectedId=null; $('#detail').innerHTML='Select a lead.'; $('#detailTitle').textContent='Select a lead';} load(); });
  document.querySelectorAll('[data-act="status"]').forEach(s=>s.onchange=async e=>{ await fetch(`/api/leads/${e.target.dataset.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status:e.target.value})}); load(); });
}
async function view(id){
  selectedId=id; const res = await fetch(`/api/leads/${id}`); const d = await res.json(); const r=d.item;
  $('#detailTitle').textContent = `#${r.id} ${r.name} — ${r.status}`;
  $('#detail').innerHTML = `<div><strong>${esc(r.service||'-')}</strong> · ${esc(r.source||'-')} · ${esc(r.email)}</div>
    <div class="note-row"><input id="noteInput" placeholder="Add note / activity..."><button class="primary" id="addNote">Add note</button></div>
    <div class="activity">${(d.activity||[]).map(a=>`<div class="act"><div class="meta">${esc(a.created_at)} · ${esc(a.action)}</div><div>${esc(a.detail||'')}</div></div>`).join('') || '<div class="muted">No activity yet.</div>'}</div>`;
  $('#addNote').onclick = async ()=>{ const note=$('#noteInput').value.trim(); if(!note) return; await fetch(`/api/leads/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({note})}); $('#noteInput').value=''; load(); };
}
$('#form').addEventListener('submit', async e=>{
  e.preventDefault(); $('#msg').textContent='';
  const body = Object.fromEntries(new FormData(e.target).entries());
  const res = await fetch('/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const d = await res.json();
  if(!res.ok){ $('#msg').style.color='#b91c1c'; $('#msg').textContent=d.error||'Error'; return; }
  e.target.reset(); $('#msg').style.color='#166534'; $('#msg').textContent='Lead added.'; load();
});
$('#q').addEventListener('input', load); $('#fstatus').addEventListener('change', load);
load();
