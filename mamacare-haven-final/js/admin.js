
document.addEventListener('DOMContentLoaded', async () => {
  const tableBody = document.getElementById('dataTableBody');
  const search = document.getElementById('searchInput');
  const filterType = document.getElementById('filterFacilityType');
  const filterPart = document.getElementById('filterPartnership');
  const pagination = document.getElementById('pagination');
  const countLabel = document.getElementById('countLabel');
  let items = [];
  let page = 1; const pageSize = 6;

  async function load() {
    const raw = await dataStorage.getAllFacilities();
    items = raw.map(r => ({...r, data: r.data}));
    page = 1;
    render();
  }

  function applyFilters() {
    const q = (search.value || '').toLowerCase().trim();
    const t = filterType.value;
    const p = filterPart.value;
    let list = items.map(i => ({...i, ...{data:i.data}})).map(i => i.data);
    if (q) list = list.filter(r => (r.facility_name||'').toLowerCase().includes(q) || (r.address||'').toLowerCase().includes(q) || (r.contact_person||'').toLowerCase().includes(q));
    if (t) list = list.filter(r => r.facility_type === t);
    if (p) list = list.filter(r => r.partnership_interest === p);
    return list;
  }

  function render() {
    const filtered = applyFilters();
    countLabel.textContent = filtered.length + ' records';
    const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (page > pages) page = pages;
    const start = (page - 1) * pageSize;
    const pageItems = filtered.slice(start, start + pageSize);
    tableBody.innerHTML = '';
    pageItems.forEach(r => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${r.facility_name||''}</td><td>${r.facility_type||''}</td><td>${r.address||''}</td><td>${r.contact_person||''}</td><td><button class="btn btn-sm btn-outline-primary view" data-id="${r.id||''}">View</button></td>`;
      tableBody.appendChild(tr);
    });
    pagination.innerHTML = '';
    for (let i=1;i<=pages;i++){const li = document.createElement('li');li.className = 'page-item ' + (i===page?'active':'');li.innerHTML = `<a class="page-link" href="#">${i}</a>`;li.addEventListener('click', (e)=>{e.preventDefault(); page=i; render();});pagination.appendChild(li)}
    document.querySelectorAll('.view').forEach(b=>b.addEventListener('click', async (e)=>{const id = e.target.getAttribute('data-id');const rec = await dataStorage.getFacility(id);if (!rec) return alert('Record not found');const d = rec.data || {};let s=''; for (const k in d) { s += `<p><strong>${k}</strong>: ${Array.isArray(d[k])?d[k].join(', '):String(d[k]||'')}</p>`; } const win = window.open('', '_blank', 'noopener'); win.document.write(`<html><head><title>${d.facility_name||'Facility'}</title></head><body>${s}</body></html>`)}));
  }

  document.getElementById('exportCsvBtn').addEventListener('click', async ()=>{const csv = await dataStorage.exportCSV(); if(!csv) return alert('No data'); const blob=new Blob([csv],{type:'text/csv'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='mamacare_data.csv'; a.click(); URL.revokeObjectURL(url);});
  document.getElementById('exportJsonBtn').addEventListener('click', async ()=>{const j = await dataStorage.exportJSON(); const blob=new Blob([j],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='mamacare_data.json'; a.click(); URL.revokeObjectURL(url);});

  search.addEventListener('input', ()=>{ page=1; render(); });
  filterType.addEventListener('change', ()=>{ page=1; render(); });
  filterPart.addEventListener('change', ()=>{ page=1; render(); });

  await load();
});
