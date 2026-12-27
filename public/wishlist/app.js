/* yewonie.com/wishlist: private wishlist template maker.
   Same Supabase project and same login as Binder (/tracking). Binder data is only READ here;
   the wishlists live in their own table (wishlist_boards) and on this device. */
const sb = window.supabase.createClient('https://papxxacxvgyppikcabsp.supabase.co', 'sb_publishable_f0z_7PwrR_L1GpUS5v4RJQ_ZJCDQZRR',
  {auth:{persistSession:true, autoRefreshToken:true, detectSessionInUrl:false}});
const $ = s => document.querySelector(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const IC = {back:'<path d="m15 18-6-6 6-6"/>', undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', zoom:'<circle cx="11" cy="11" r="7"/><path d="m21 21-5-5M11 8v6M8 11h6"/>',
  down:'<path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/>', copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>', del:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  out:'<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>', up:'<path d="M12 19V5m-6 6 6-6 6 6"/>', none:'<circle cx="12" cy="12" r="9"/><path d="m6 18 12-12"/>', heart:'<path d="M12 20C-2 11 5 2 12 8c7-6 14 3 0 12Z"/>'};
const ico = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
let ME = null, ITEMS = [], BY = new Map(), ORDER = [], BOARDS = [], SYNCED = {}, CLOUD = true;
let B = null, page = 0, sel = null, held = null, moving = false, tab = 'cards', hist = [], lastKey = '', lastT = 0;
const FL = {q:'', group:'', idol:'', prio:false, n:120};

let tt; function toast(m){ const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200); }
function dialog(html, wide){ const d = $('#dlg'); d.className = wide ? 'wide' : ''; d.innerHTML = html; d.onclick = e => { if(e.target === d || e.target.closest('[data-close]')) d.close(); }; d.onclose = null; if(!d.open) d.showModal(); return d; }

/* ---------- login ---------- */
function show(id){ for(const k of ['login','home','ed']) $('#' + k).hidden = k !== id; }
function wait(text, retry, out){ show('login'); $('#lf').hidden = true; $('#wait').hidden = false; $('#wt').textContent = text; $('#retry').hidden = !retry; $('#wout').hidden = !out; }
function loginForm(){ show('login'); $('#lf').hidden = false; $('#wait').hidden = true; }
const ptErr = m => /invalid login/i.test(m) ? 'E-mail ou senha incorretos' : /rate|too many/i.test(m) ? 'Muitas tentativas. Espere um pouco e tente de novo' : /fetch|network/i.test(m) ? 'Sem conexão com o servidor' : m;
$('#lf').onsubmit = async e => {
  e.preventDefault(); const f = new FormData(e.target); $('#le').textContent = 'Entrando…';
  const {data, error} = await sb.auth.signInWithPassword({email:f.get('email').trim(), password:f.get('password')});
  if(error) return $('#le').textContent = ptErr(error.message);
  $('#le').textContent = ''; e.target.reset(); enter(data.user);
};
$('#forgot').onclick = async () => {
  const email = $('#lf [name=email]').value.trim(); if(!email) return $('#le').textContent = 'Digite seu e-mail acima primeiro';
  const {error} = await sb.auth.resetPasswordForEmail(email, {redirectTo:location.origin + '/tracking/'});   // the new password is set in Binder
  $('#le').textContent = error ? ptErr(error.message) : 'Se esse e-mail tiver conta, enviamos um link. Troque a senha no Binder e volte aqui.';
};
$('#retry').onclick = boot;
async function signOut(){ await flush(); await sb.auth.signOut(); location.reload(); }
$('#wout').onclick = signOut;

async function boot(){
  wait('Carregando…');
  let s = null; try{ s = (await sb.auth.getSession()).data.session; }catch(_){}
  s ? enter(s.user) : loginForm();
}
async function enter(user){
  wait('Carregando seus cards…');
  try{
    const {data:p, error} = await sb.from('binder_profiles').select('status,is_admin').eq('id', user.id).maybeSingle();
    if(error) throw error;
    if(!p || p.status !== 'approved' || !p.is_admin) return wait('Essa página é particular. Sua conta não tem acesso.', false, true);
    ME = {id:user.id};
    await loadItems(); await loadBoards();
  }catch(e){ console.error(e); return wait('Não consegui carregar. Verifique a internet e tente de novo.', true, true); }
  home();
}

/* ---------- cards from Binder (read only) ---------- */
async function loadItems(){
  let out = [], from = 0;
  for(;;){ const {data, error} = await sb.from('binder_items').select('id,data').eq('user_id', ME.id).order('id').range(from, from + 999); if(error) throw error; out = out.concat(data); if(data.length < 1000) break; from += 1000; }
  ITEMS = out.map(r => r.data); BY = new Map(ITEMS.map(i => [i.id, i]));
  const {data} = await sb.from('binder_state').select('data').eq('user_id', ME.id).maybeSingle();
  const st = data?.data?.settings || {}; ORDER = st.wishAlbumOrder || st.albumOrder || [];
}
const wishes = () => ITEMS.filter(i => i.status === 'wish').sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0));
const autoMark = i => i.status === 'wish' ? (i.fav ? 'p' : '') : i.status === 'received' ? 't' : 'c';
const itemName = i => i.name || i.version || '';
const label = i => [i.idol || i.group, itemName(i) || i.title].filter(Boolean).join(' · ') || 'Card';
function filtered(){
  const q = FL.q.toLowerCase();
  return wishes().filter(i => (!FL.group || i.group === FL.group) && (!FL.idol || i.idol === FL.idol) && (!FL.prio || i.fav) && (!q || [i.name, i.group, i.idol, i.title, i.version, i.notes].join(' ').toLowerCase().includes(q)));
}

/* ---------- photos: same device cache as Binder ---------- */
const URLS = new Map(), queue = [], asked = new Set(); let running = 0, rd;
const ckey = p => location.origin + '/__binder_img/' + p;
async function fetchPhoto(path){
  let blob = null, c = null;
  try{ c = await caches.open('binder-img'); const r = await c.match(ckey(path)); if(r) blob = await r.blob(); }catch(_){}
  if(!blob){ const {data, error} = await sb.storage.from('binder').download(path); if(error) throw error; blob = data; try{ await c?.put(ckey(path), new Response(blob)); }catch(_){} }
  const u = URL.createObjectURL(blob); URLS.set(path, u); return u;
}
function pump(){
  while(running < 6 && queue.length){ const p = queue.shift(); running++;
    fetchPhoto(p).catch(() => { setTimeout(() => asked.delete(p), 15000); }).finally(() => { running--; pump(); clearTimeout(rd); rd = setTimeout(photosIn, 120); }); }
}
function photosIn(){
  document.querySelectorAll('img[data-p]').forEach(im => { const u = URLS.get(im.dataset.p); if(u){ im.src = u; im.removeAttribute('data-p'); } });
  if(!$('#ed').hidden) stage(); else if(!$('#home').hidden) thumbs();
}
function photo(v){   // returns a usable url, or '' while it downloads
  if(!v) return ''; if(!v.startsWith('sb:')) return v;
  const p = v.slice(3); if(URLS.has(p)) return URLS.get(p);
  if(!asked.has(p)){ asked.add(p); queue.push(p); pump(); } return '';
}
async function ready(b){   // everything this wishlist shows, downloaded
  const ps = [b.pic, ...b.pages.flatMap(p => p.secs.flatMap(s => s.slots.filter(Boolean).map(x => srcOf(b, x))))].filter(v => v && v.startsWith('sb:') && !URLS.has(v.slice(3)));
  let bad = 0; const list = [...new Set(ps)];
  await Promise.all(Array.from({length:6}, async () => { while(list.length){ const v = list.pop(); try{ await fetchPhoto(v.slice(3)); }catch(_){ bad++; } } }));
  return bad;
}
async function shrink(file, max){
  const im = await createImageBitmap(file), k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
  c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .9));
}
async function upload(file, max){
  let blob; try{ blob = await shrink(file, max); }catch(_){ toast('Não consegui abrir essa foto. Tente em JPG ou PNG.'); return null; }
  const path = `${ME.id}/wl-${uid()}.jpg`, {error} = await sb.storage.from('binder').upload(path, blob, {contentType:'image/jpeg'});
  if(error){ toast('Não consegui enviar a foto agora.'); return null; }
  URLS.set(path, URL.createObjectURL(blob)); return 'sb:' + path;
}

/* ---------- wishlists: device first, then cloud ---------- */
const lkey = () => 'wl.boards.' + ME.id;
function saveLocal(){ try{ localStorage.setItem(lkey(), JSON.stringify({boards:BOARDS, synced:SYNCED})); }catch(_){} }
async function loadBoards(){
  let l = {}; try{ l = JSON.parse(localStorage.getItem(lkey())) || {}; }catch(_){}
  const mine = l.boards || []; SYNCED = l.synced || {};
  const {data, error} = await sb.from('wishlist_boards').select('id,data').eq('user_id', ME.id);
  if(error){ if(!/PGRST205|42P01|PGRST2/.test(error.code || '')) { if(!mine.length) throw error; } CLOUD = !/PGRST205|42P01/.test(error.code || ''); BOARDS = mine; return; }
  CLOUD = true;
  const cloud = new Map(data.map(r => [r.id, r.data])), out = new Map(cloud);
  for(const b of mine){
    const c = cloud.get(b.id);
    if(c ? (b.up || 0) > (c.up || 0) : !SYNCED[b.id]) out.set(b.id, b);   // newer here, or never sent
  }
  for(const id of Object.keys(SYNCED)) if(SYNCED[id] === 'del'){ if(out.has(id)) out.delete(id); else delete SYNCED[id]; }
  BOARDS = [...out.values()]; cloud.forEach((c, id) => { if(SYNCED[id] !== 'del') SYNCED[id] = c.up || 1; });
  saveLocal(); if(pending().length) schedule();
}
const pending = () => [...BOARDS.filter(b => SYNCED[b.id] !== b.up).map(b => b.id), ...Object.keys(SYNCED).filter(k => SYNCED[k] === 'del')];
let ft, busy = null; function schedule(ms = 900){ clearTimeout(ft); ft = setTimeout(flush, ms); }
function flush(){ clearTimeout(ft); if(busy) return busy.then(() => pending().length ? flush() : 0); return busy = send().finally(() => busy = null); }
async function send(){
  if(!ME) return; saveLocal(); if(!CLOUD) return saved('Salvo no aparelho');
  try{
    const up = BOARDS.filter(b => SYNCED[b.id] !== b.up).map(b => ({user_id:ME.id, id:b.id, data:JSON.parse(JSON.stringify(b))}));
    if(up.length){ const {error} = await sb.from('wishlist_boards').upsert(up); if(error) throw error; up.forEach(r => SYNCED[r.id] = r.data.up); }
    const del = Object.keys(SYNCED).filter(k => SYNCED[k] === 'del');
    if(del.length){ const {error} = await sb.from('wishlist_boards').delete().eq('user_id', ME.id).in('id', del); if(error) throw error; del.forEach(k => delete SYNCED[k]); }
    saveLocal(); if(!$('#ed').hidden) saved('Salvo');
  }catch(e){ console.error(e); saved('Salvo no aparelho'); clearTimeout(ft); ft = setTimeout(flush, 20000); }
}
function saved(t){ const e = $('#sv'); if(e) e.textContent = t; }
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'hidden' && ME && pending().length) flush(); });
addEventListener('online', () => ME && pending().length && flush());

/* ---------- a wishlist ---------- */
const empty = n => Array(n).fill(null);
const blank = d => ({id:uid(), d, col:0, tf:'', title:'My Wishlist', sub:'photocards', pic:'', cols:0, cs:1, ts:1, era:false, cap:true, mem:false, leg:true, extra:[], up:Date.now(),
  pages:[{secs:[{n:'Álbum', slots:empty(6)}, {n:'Pré-venda', slots:empty(6)}, {n:'Eventos', slots:empty(6)}]}]});
const srcOf = (b, x) => x.c.startsWith('x:') ? b.extra.find(e => e.id === x.c)?.p : BY.get(x.c)?.photo;
function slotView(b){ return x => {
  const it = x.c.startsWith('x:') ? null : BY.get(x.c), t = x.t || {};
  return {url:photo(srcOf(b, x)), era:t.era ?? it?.title ?? '', name:t.name ?? (it ? itemName(it) : ''), mem:t.mem ?? it?.idol ?? '', mark:x.m ?? (it ? autoMark(it) : ''), pos:x.p};
}; }
const svgOf = (b, p, o = {}) => render(b, p, {slot:slotView(b), pic:photo(b.pic), ...o});
const secs = () => B.pages[page].secs;
const slotAt = k => { const [s, i] = k.split('.').map(Number); return secs()[s]?.slots[i] ?? null; };
const setSlot = (k, v) => { const [s, i] = k.split('.').map(Number); if(secs()[s] && i < secs()[s].slots.length) secs()[s].slots[i] = v; };
const allKeys = () => secs().flatMap((s, si) => s.slots.map((_, i) => si + '.' + i));
const used = () => new Set(B.pages.flatMap(p => p.secs.flatMap(s => s.slots.filter(Boolean).map(x => x.c))));

/* ---------- home ---------- */
function home(){
  B = null; show('home');
  $('#home').innerHTML = `<header><h1>Minhas wishlists</h1><button class="ico" id="so" aria-label="Sair">${ico('out')}</button></header>
    ${CLOUD ? '' : '<div class="note">Por enquanto suas wishlists ficam salvas só neste aparelho.</div>'}
    <div class="grid"><button class="new" id="nw">+ Nova wishlist</button>${[...BOARDS].sort((a, b) => b.up - a.up).map(b => `<article class="bd" data-id="${b.id}"><button class="th" data-a="open" aria-label="Abrir ${esc(b.title)}"></button><b>${esc(b.title || 'Sem título')}</b>
      <div class="row"><span class="mut">${esc(design(b).n)}</span><button class="ico" data-a="copy" aria-label="Duplicar">${ico('copy')}</button><button class="ico" data-a="del" aria-label="Excluir">${ico('del')}</button></div></article>`).join('')}</div>`;
  thumbs();
}
function thumbs(){ document.querySelectorAll('.bd').forEach(e => { const b = BOARDS.find(x => x.id === e.dataset.id); if(b) e.querySelector('.th').innerHTML = svgOf(b, 0); }); }
$('#home').onclick = e => {
  if(e.target.closest('#so')) return signOut();
  if(e.target.closest('#nw')) return pickDesign();
  const b = BOARDS.find(x => x.id === e.target.closest('.bd')?.dataset.id), a = e.target.closest('[data-a]')?.dataset.a; if(!b || !a) return;
  if(a === 'open') open(b);
  if(a === 'copy'){ const n = {...JSON.parse(JSON.stringify(b)), id:uid(), title:b.title + ' 2', up:Date.now()}; BOARDS.push(n); schedule(); home(); toast('Cópia criada'); }
  if(a === 'del'){ const d = dialog(`<div class="c"><h2>Excluir “${esc(b.title)}”?</h2><p class="mut">Só o template é apagado. Seus cards continuam no Binder.</p><div class="row"><button class="g" data-close>Cancelar</button><button class="g pri" id="yes">Excluir</button></div></div>`);
    d.querySelector('#yes').onclick = () => { d.close(); BOARDS = BOARDS.filter(x => x !== b); if(SYNCED[b.id]) SYNCED[b.id] = 'del'; cleanPhotos(b); flush(); home(); }; }
};
function cleanPhotos(b){   // photos uploaded only for this wishlist (Binder photos are never touched)
  const own = x => [x.pic, ...x.extra.map(e => e.p)].filter(p => /^sb:[^/]+\/wl-/.test(p || '')), keep = new Set(BOARDS.flatMap(own)), gone = own(b).filter(p => !keep.has(p)).map(p => p.slice(3));
  if(gone.length) sb.storage.from('binder').remove(gone).catch(() => {});
}
const demo = (d, col = 0) => render({...blank(d), col}, 0, {slot:() => null, pic:''});
function pickDesign(){
  const d = dialog(`<div class="c"><h2>Escolha um design</h2><div class="grid">${D.map(x => `<button class="dz" data-d="${x.id}"><span class="th">${demo(x.id)}</span>${x.n}</button>`).join('')}</div><button data-close>Cancelar</button></div>`, true);
  d.querySelector('.grid').onclick = e => { const k = e.target.closest('[data-d]')?.dataset.d; if(!k) return; d.close(); const b = blank(k); BOARDS.push(b); schedule(); open(b); };
}

/* ---------- editor ---------- */
function open(b){
  B = b; page = 0; sel = held = null; moving = false; tab = 'cards'; hist = []; lastKey = ''; show('ed'); $('#panel').classList.remove('min'); $('#stage').classList.remove('z');
  $('#ed>header').innerHTML = `<button class="ico" id="bk" aria-label="Voltar">${ico('back')}</button><div class="g" style="flex:1"><b id="tt" style="display:block"></b><span class="mut" id="sv">Salvo</span></div>
    <button class="ico" id="un" aria-label="Desfazer" disabled>${ico('undo')}</button><button class="ico" id="zm" aria-label="Aproximar">${ico('zoom')}</button><button class="pri" id="dl">Baixar</button>`;
  $('#bk').onclick = () => { flush(); home(); };
  $('#un').onclick = undo; $('#dl').onclick = exportImg;
  $('#zm').onclick = () => { const s = $('#stage'); s.classList.toggle('z'); $('#zm').classList.toggle('on'); if(s.classList.contains('z')) s.scrollLeft = (s.scrollWidth - s.clientWidth) / 2; };
  stage(); panel(); $('#stage').scrollTop = 0;
}
function stage(){ $('#stage').innerHTML = pager() + svgOf(B, page, {edit:true, sel}); $('#tt').textContent = B.title || 'Sem título'; $('#un').disabled = !hist.length; }
const pager = () => B.pages.length < 2 ? '' : `<div class="acts" style="margin-bottom:10px;justify-content:center">${B.pages.map((_, i) => `<button data-pg="${i}" class="${i === page ? 'on' : ''}">Página ${i + 1}</button>`).join('')}</div>`;
function mut(key, fn){   // every change goes through here: undo + save
  const now = Date.now(); if(!key || key !== lastKey || now - lastT > 1200) hist.push(JSON.stringify(B)); if(hist.length > 60) hist.shift(); lastKey = key; lastT = now;
  fn(); B.up = Math.max(now, (B.up || 0) + 1); saved('Salvando…'); stage(); schedule();
}
function undo(){
  if(!hist.length) return; const o = JSON.parse(hist.pop()), ix = BOARDS.indexOf(B); o.up = Math.max(Date.now(), B.up + 1); BOARDS[ix] = B = o; page = Math.min(page, B.pages.length - 1); sel = held = null; moving = false; lastKey = '';
  saved('Salvando…'); stage(); panel(); schedule();
}
$('#stage').onclick = e => {
  const pg = e.target.closest('[data-pg]'); if(pg){ page = +pg.dataset.pg; sel = null; stage(); panel(); return; }
  const k = e.target.closest('[data-s]')?.dataset.s;
  if(!k){ sel = held = null; moving = false; stage(); if(tab === 'cards') panel(); return; }
  if(moving && !sel) moving = false;
  if(held){ const c = held; held = null; sel = null; mut('', () => setSlot(k, {c})); }
  else if(sel === k){ sel = null; if(slotAt(k)) mut('', () => setSlot(k, null)); }   // second tap on a card takes it out
  else if(moving && sel && slotAt(sel)){ const from = sel; sel = null; mut('', () => { const a = slotAt(from), b = slotAt(k); setSlot(k, a); setSlot(from, b); }); }
  else sel = k;
  moving = false; if(sel && tab !== 'cards') tab = 'cards'; if(sel) $('#panel').classList.remove('min');
  stage(); panel();
};
function takeOut(c){ mut('', () => B.pages.forEach(p => p.secs.forEach(s => s.slots.forEach((x, i) => { if(x && x.c === c) s.slots[i] = null; })))); sel = held = null; stage(); panel(); }
function place(c){   // tap a card to put it in, tap it again to take it out
  if(used().has(c)) return takeOut(c);
  if(!sel){
    const free = allKeys().find(k => !slotAt(k));
    if(free){ mut('', () => setSlot(free, {c})); return panel(); }
    held = held === c ? null : c; if(held) toast('Não tem vaga livre. Toque no card que você quer trocar.'); return panel();
  }
  const k = sel; mut('', () => setSlot(k, {c}));
  const keys = allKeys(), at = keys.indexOf(k); sel = [...keys.slice(at + 1), ...keys.slice(0, at)].find(x => !slotAt(x)) || null; stage(); panel();
}

/* ---------- panel ---------- */
const TABS = {cards:'Cards', slots:'Vagas', tags:'Etiquetas', text:'Textos', color:'Cores', look:'Design'};
$('#tabs').onclick = e => { const t = e.target.closest('[data-t]')?.dataset.t; if(!t) return; const p = $('#panel'); if(t === tab && !p.classList.contains('min')) p.classList.add('min'); else p.classList.remove('min'); if(t !== tab){ tab = t; panel(true); } else panel(); };
function panel(top){
  $('#tabs').innerHTML = Object.entries(TABS).map(([k, t]) => `<button role="tab" data-t="${k}" aria-selected="${k === tab}">${t}</button>`).join('');
  const pc = $('#pc'), y = pc.scrollTop, x = pc.querySelector('.acts')?.scrollLeft || 0; pc.innerHTML = P[tab](); pc.scrollTop = top ? 0 : y; if(!top && pc.querySelector('.acts')) pc.querySelector('.acts').scrollLeft = x;
}
const thumbImg = (p, name) => { const u = photo(p); return p ? `<img alt="${esc(name)}" ${u ? `src="${esc(u)}"` : `data-p="${esc(p.slice(3))}"`}>` : `<span>${esc(name)}</span>`; };
function trayHtml(){
  const us = used(), list = filtered();
  return (B.extra.map(e => `<button data-c="${e.id}" class="${us.has(e.id) ? 'used ' : ''}${held === e.id ? 'on' : ''}">${thumbImg(e.p, 'Foto extra')}</button>`).join('') +
    list.slice(0, FL.n).map(i => `<button data-c="${esc(i.id)}" title="${esc(label(i))}" class="${us.has(i.id) ? 'used ' : ''}${held === i.id ? 'on' : ''}">${thumbImg(i.photo, label(i))}${i.fav ? `<span class="pr"><svg viewBox="0 0 24 24">${IC.heart}</svg></span>` : ''}</button>`).join('')) || '';
}
const opts = (list, cur, all) => `<option value="">${all}</option>` + list.map(v => `<option ${v === cur ? 'selected' : ''}>${esc(v)}</option>`).join('');
const uniq = a => [...new Set(a.filter(Boolean))].sort((x, y) => x.localeCompare(y));
const PAL = ['#ffffff','#38212C','#000000','#C93B72','#ee5fa0','#dd4f65','#ea8656','#c9961a','#43a383','#4a97d1','#25306b','#8f66cc','#5a3a28'];
const swatches = (key, title) => `<div><h3>${title}</h3><div class="sw"><button class="def ${B[key] ? '' : 'on'}" data-k="${key}" data-v="">Do design</button>${PAL.map(c => `<button data-k="${key}" data-v="${c}" class="${B[key] === c ? 'on' : ''}" style="background:${c}" aria-label="${c}"></button>`).join('')}<label class="pick" title="Outra cor"><input type="color" data-ck="${key}" value="${/^#[0-9a-f]{6}$/i.test(B[key] || '') ? B[key] : '#C93B72'}" aria-label="Outra cor"></label></div></div>`;
const tagIcon = (m, n = lab(B, m + 'i')) => `<svg class="i thin" viewBox="0 0 24 24" aria-hidden="true">${LICON[n] || ''}</svg>`;
const spots = cur => `<div class="spots">${Object.entries(LPOS).map(([k, v]) => `<button type="button" data-ps="${k}" class="${cur === k ? 'on' : ''}" title="${v[2]}" aria-label="${v[2]}" aria-pressed="${cur === k}"><i></i></button>`).join('')}</div>`;
const P = {
  cards(){
    const s = sel && slotAt(sel), w = wishes(), m = s ? slotView(B)(s).mark : '', n = filtered().length;
    const acts = s ? `<button data-a="move" class="${moving ? 'on' : ''}">Mudar de lugar</button><button data-a="txt">Texto</button>${B.leg ? '<button data-a="pos">Posição do ícone</button>' : ''}${s.m !== undefined && !s.c.startsWith('x:') ? '<button data-a="auto">Etiqueta do Binder</button>' : ''}<button data-a="rm">Tirar</button>`
      : `<button data-a="fill" class="pri">Preencher vagas</button><button data-a="album">Montar por álbum</button><label class="pick">+ Foto<input type="file" accept="image/*" id="xf" aria-label="Adicionar uma foto só nesta wishlist"></label><button data-a="clear">Esvaziar</button>`;
    return `${s ? `<div class="marks">${Object.entries(MARKS).map(([k, t]) => `<button data-m="${k}" class="${B.leg && m === k ? 'on' : ''}">${tagIcon(k)}${t}</button>`).join('')}<button data-m="" class="${!B.leg || !m ? 'on' : ''}">${ico('none')}Nenhuma</button></div>` : ''}<div class="acts">${acts}</div>${s ? `<p class="mut">${moving ? 'Agora toque na vaga para onde ele vai.' : 'Escolha a etiqueta. Toque de novo no card para tirar, ou em um card abaixo para substituir.'}</p>` : sel ? '<p class="mut">Escolha o card desta vaga.</p>' : '<p class="mut">Toque em um card para colocar. Toque de novo para tirar.</p>'}
      <input type="search" id="fq" placeholder="Buscar na wishlist" aria-label="Buscar na wishlist" value="${esc(FL.q)}">
      <div class="row"><select id="fg" class="g" aria-label="Grupo">${opts(uniq(w.map(i => i.group)), FL.group, 'Grupos')}</select><select id="fi" class="g" aria-label="Idol">${opts(uniq(w.filter(i => !FL.group || i.group === FL.group).map(i => i.idol)), FL.idol, 'Idols')}</select><button id="fp" class="${FL.prio ? 'on' : ''}" aria-pressed="${FL.prio}">Prio</button></div>
      <div class="tray">${trayHtml()}</div>${!w.length ? '<p class="mut">Sua wishlist no Binder está vazia. Adicione cards lá ou use “+ Foto”.</p>' : !n ? '<p class="mut">Nenhum card com esse filtro.</p>' : n > FL.n ? '<button id="more">Mostrar mais</button>' : ''}`;
  },
  slots(){
    return `${B.pages.length > 1 ? `<div class="row"><b class="g">Página ${page + 1} de ${B.pages.length}</b><button data-a="delpage">Excluir página</button></div>` : ''}
      ${secs().map((s, i) => `<div class="sec" data-i="${i}"><div class="row"><input class="g" data-n value="${esc(s.n)}" maxlength="50" placeholder="Sem nome" aria-label="Nome da seção"><button class="ico" data-a="secup" aria-label="Subir seção" ${i ? '' : 'disabled'}>${ico('up')}</button><button class="ico" data-a="secdel" aria-label="Excluir seção" ${secs().length > 1 ? '' : 'disabled'}>${ico('del')}</button></div>
        <div class="row"><button class="ico" data-a="less" aria-label="Menos uma vaga">−</button><output>${s.slots.length}</output><button class="ico" data-a="plus" aria-label="Mais uma vaga">+</button><span class="g mut">vagas</span><button data-a="line">+ Linha</button></div></div>`).join('')}
      <div class="row"><button class="g" data-a="secadd">+ Seção</button><button class="g" data-a="addpage">+ Página</button></div>
      <label class="f">Colunas<select id="co"><option value="0">Automático</option>${Array.from({length:12}, (_, i) => i + 3).map(n => `<option value="${n}" ${B.cols === n ? 'selected' : ''}>${n} colunas</option>`).join('')}</select></label>
      <label class="f">Tamanho das vagas<input type="range" id="cs" min=".55" max="1" step=".05" value="${B.cs}"></label>`;
  },
  tags(){
    const seg = (key, list) => `<div class="seg">${list.map(([v, t]) => `<button data-lk="${key}" data-lv="${v}" class="${String(lab(B, key)) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
    return `<label class="chk"><input type="checkbox" data-b="leg" ${B.leg ? 'checked' : ''}>Mostrar etiquetas e legenda</label>
      <p class="mut">Vêm do Binder sozinhas. Para mudar uma, toque no card no template.</p>
      ${Object.entries(MARKS).map(([m, t]) => `<div><h3>${t}</h3><div class="icons">${LSET[m].map(([n, l]) => `<button data-lk="${m}i" data-lv="${n}" class="${lab(B, m + 'i') === n ? 'on' : ''}" title="${l}" aria-label="${t}: ${l}">${tagIcon(m, n)}</button>`).join('')}</div></div>`).join('')}
      <div><h3>Posição no card</h3>${spots(lab(B, 'lp'))}</div>
      <div><h3>Bolinha</h3>${seg('lb', [['claro', 'Clarinha'], ['branco', 'Branca'], ['cheio', 'Cheia'], ['nada', 'Só o ícone']])}</div>
      <div><h3>Cores</h3>${seg('lc', [[false, 'Do template'], [true, 'Do Binder']])}</div>
      <div><h3>Linha</h3>${seg('lw', [[1.1, 'Bem fininha'], [1.4, 'Fina']])}</div>
      ${['ti', 'ci', 'pi'].some(k => lab(B, k) === 'heart') ? `<div><h3>Coração</h3>${seg('lf', [[false, 'Contorno'], [true, 'Preenchido']])}</div>` : ''}`;
  },
  text(){
    const d = design(B), ch = (k, t) => `<label class="chk"><input type="checkbox" data-b="${k}" ${B[k] ? 'checked' : ''}>${t}</label>`;
    return `<label class="f">Título<input id="ti" value="${esc(B.title)}" maxlength="40"></label><label class="f">Subtítulo<input id="su" value="${esc(B.sub)}" maxlength="40"></label>
      ${d.av ? `<div><h3>Foto do idol</h3><div class="row"><label class="pick g">${B.pic ? 'Trocar foto' : 'Escolher foto'}<input type="file" accept="image/*" id="pf"></label>${B.pic ? '<button data-a="nopic">Remover</button>' : ''}</div></div>` : ''}
      <div><h3>Em cada card</h3>${ch('era', 'Era em cima')}${ch('mem', 'Nome do membro embaixo')}${ch('cap', 'Nome do photocard embaixo')}</div>
      <label class="f">Tamanho dos textos<input type="range" id="ts" min=".7" max="1.6" step=".05" value="${B.ts}"></label>
      <div><h3>Fonte do título</h3><div class="fonts">${TF.map(([v, n]) => `<button data-f="${v}" aria-label="${n}" class="${v === (B.tf || d.tf) ? 'on' : ''}" style='font:${F[v].replace('1px', (/pin|gv|par/.test(v) ? 26 : 21) + 'px')}'>${esc(B.title || n)}</button>`).join('')}</div></div>`;
  },
  color(){
    const d = design(B);
    return `<div><h3>Cor do design: ${esc(d.N[B.col] || d.N[0])}</h3><div class="sw">${d.C.map((c, i) => `<button data-col="${i}" class="${i === B.col ? 'on' : ''}" title="${d.N[i]}" aria-label="${d.N[i]}" style="background:linear-gradient(90deg,${c[1]} 50%,${c[3]} 50%)"></button>`).join('')}</div></div>${swatches('tc', 'Cor do título')}${swatches('sc', 'Cor dos nomes das seções')}${swatches('xc', 'Cor dos textos dos cards')}`;
  },
  look(){ return `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(100px,1fr))">${D.map(x => `<button class="dz ${x.id === B.d ? 'on' : ''}" data-d="${x.id}"><span class="th">${demo(x.id)}</span>${x.n}</button>`).join('')}</div>`; }
};
$('#pc').oninput = e => {
  const t = e.target, v = t.value;
  if(t.id === 'fq'){ FL.q = v; FL.n = 120; $('.tray').innerHTML = trayHtml(); return; }
  if(t.id === 'ti') mut('ti', () => B.title = v); if(t.id === 'su') mut('su', () => B.sub = v);
  if(t.id === 'cs') mut('cs', () => B.cs = +v); if(t.id === 'ts') mut('ts', () => B.ts = +v);
  if(t.matches('[data-n]')){ const i = +t.closest('.sec').dataset.i; mut('sn' + i, () => secs()[i].n = v); }
  if(t.dataset.ck) mut(t.dataset.ck, () => B[t.dataset.ck] = v);
};
$('#pc').onchange = async e => {
  const t = e.target;
  if(t.id === 'fg'){ FL.group = t.value; FL.idol = ''; panel(); } if(t.id === 'fi'){ FL.idol = t.value; panel(); }
  if(t.id === 'co') mut('', () => B.cols = +t.value);
  if(t.dataset.b) mut('', () => B[t.dataset.b] = t.checked);
  if(t.dataset.ck || t.id === 'ti') panel();
  if((t.id === 'xf' || t.id === 'pf') && t.files[0]){
    const b = B, k = t.id, f = t.files[0]; toast('Enviando a foto…'); const p = await upload(f, k === 'pf' ? 500 : 900); if(!p || B !== b && !(B && B.id === b.id)) return;
    if(k === 'pf') mut('', () => B.pic = p), panel(); else { const id = 'x:' + uid(); mut('', () => B.extra.push({id, p})); place(id); }
    toast('Foto adicionada');
  }
};
$('#pc').onclick = e => {
  const t = e.target.closest('button'); if(!t) return; const s = t.dataset;
  if(t.id === 'fp'){ FL.prio = !FL.prio; return panel(); } if(t.id === 'more'){ FL.n += 120; return panel(); }
  if(s.c) return place(s.c);
  if('m' in s){ const k = sel; mut('', () => { slotAt(k).m = s.m; if(s.m) B.leg = true; }); sel = null; moving = false; stage(); return panel(); }   // labelled: ready for the next card
  if(s.lk){ mut('', () => B[s.lk] = s.lk === 'lw' ? +s.lv : s.lk === 'lc' || s.lk === 'lf' ? s.lv === 'true' : s.lv); return panel(); }
  if(s.ps){ mut('', () => B.lp = s.ps); return panel(); }
  if(s.f) { mut('', () => B.tf = s.f); return panel(); }
  if(s.col){ mut('', () => B.col = +s.col); return panel(); }
  if(s.k){ mut('', () => B[s.k] = s.v); return panel(); }
  if(s.d){ mut('', () => { B.d = s.d; B.col = 0; B.tf = ''; }); return panel(); }
  if(s.a) ACT[s.a]?.(+t.closest('.sec')?.dataset.i);
};
const total = p => p.secs.reduce((a, s) => a + s.slots.length, 0);
const room = n => { if(total(B.pages[page]) + n > 150){ toast('Essa página já tem muitas vagas. Adicione outra página.'); return false; } return true; };
const redo = (key, fn) => { mut(key, fn); sel = null; stage(); panel(); };
const ACT = {
  auto(){ mut('', () => delete slotAt(sel).m); panel(); },
  move(){ moving = !moving; panel(); },
  pos(){
    const k = sel, cur = slotAt(k).p, d = dialog(`<div class="c"><h2>Posição neste card</h2>${spots(cur || lab(B, 'lp'))}<button data-same ${cur ? '' : 'disabled'}>Igual aos outros cards</button><button data-close>Cancelar</button></div>`);
    d.querySelector('.c').onclick = e => { const b = e.target.closest('[data-ps],[data-same]'); if(!b) return; d.close(); mut('', () => { if(b.dataset.ps) slotAt(k).p = b.dataset.ps; else delete slotAt(k).p; }); panel(); };
  },
  rm(){ const k = sel; mut('', () => setSlot(k, null)); panel(); },
  txt(){
    const k = sel, v = slotView(B)(slotAt(k)), d = dialog(`<form method="dialog"><h2>Texto deste card</h2><label class="f">Era<input name="era" value="${esc(v.era)}" maxlength="60"></label><label class="f">Membro<input name="mem" value="${esc(v.mem)}" maxlength="60"></label><label class="f">Photocard<input name="name" value="${esc(v.name)}" maxlength="60"></label><p class="mut">Muda só aqui, não no Binder. Escolha o que aparece na aba Textos.</p><div class="row"><button type="button" class="g" data-close>Cancelar</button><button class="g pri">Salvar</button></div></form>`);
    d.querySelector('form').onsubmit = e => { const f = new FormData(e.target), o = {...(slotAt(k).t || {})}; for(const q of ['era','mem','name']) if(f.get(q).trim() !== v[q]) o[q] = f.get(q).trim(); mut('', () => slotAt(k).t = o); };
  },
  fill(){
    const us = used(), free = allKeys().filter(k => !slotAt(k)), list = filtered().filter(i => !us.has(i.id));
    if(!list.length) return toast(filtered().length ? 'Todos esses cards já estão aqui' : 'Nenhum card com esse filtro'); if(!free.length) return toast('Não tem vaga livre. Adicione mais na aba Vagas.');
    redo('', () => free.forEach((k, i) => list[i] && setSlot(k, {c:list[i].id})));
    if(list.length > free.length) toast(`${list.length - free.length} cards ficaram de fora. Adicione mais vagas.`);
  },
  album(){
    const list = filtered(); if(!list.length) return toast('Nenhum card com esse filtro');
    const g = new Map(); list.forEach(i => { const k = i.title || 'Sem álbum'; g.has(k) ? g.get(k).push(i) : g.set(k, [i]); });
    const pos = k => k === 'Sem álbum' ? 1e9 : ORDER.indexOf(k) < 0 ? 1e8 : ORDER.indexOf(k), pages = [{secs:[]}];
    [...g].sort((a, b) => pos(a[0]) - pos(b[0]) || a[0].localeCompare(b[0])).forEach(([n, l]) => {
      for(let i = 0; i < l.length; i += 60){ const part = l.slice(i, i + 60); let p = pages[pages.length - 1]; if(p.secs.length && (total(p) + part.length > 60 || p.secs.length >= 8)) pages.push(p = {secs:[]}); p.secs.push({n, slots:part.map(x => ({c:x.id}))}); } });
    page = 0; redo('', () => B.pages = pages); toast(`${list.length} cards em ${pages.length === 1 ? '1 página' : pages.length + ' páginas'}. Para voltar, toque em desfazer.`);
  },
  clear(){ redo('', () => secs().forEach(s => s.slots = empty(s.slots.length))); toast('Vagas vazias. Para voltar, toque em desfazer.'); },
  plus(i){ if(room(1)) redo('n' + i, () => secs()[i].slots.push(null)); },
  line(i){ const n = bestLayout(design(B), B, secs()).c, l = secs()[i].slots.length, k = n - l % n; if(room(k)) redo('', () => secs()[i].slots.push(...empty(k))); },
  less(i){ const l = secs()[i].slots; if(l.length < 2) return; redo('', () => { const e = l.lastIndexOf(null); l.splice(e < 0 ? l.length - 1 : e, 1); }); },
  secadd(){ if(room(3)) redo('', () => secs().push({n:'Nova seção', slots:empty(3)})); },
  secup(i){ redo('', () => { const s = secs(); [s[i - 1], s[i]] = [s[i], s[i - 1]]; }); },
  secdel(i){ redo('', () => secs().splice(i, 1)); },
  addpage(){ if(B.pages.length >= 10) return toast('O máximo é 10 páginas'); redo('', () => { B.pages.push({secs:secs().map(s => ({n:s.n, slots:empty(s.slots.length)}))}); page = B.pages.length - 1; }); },
  delpage(){ redo('', () => { B.pages.splice(page, 1); page = Math.max(0, page - 1); }); },
  nopic(){ mut('', () => B.pic = ''); panel(); }
};

/* ---------- download / share ---------- */
async function exportImg(){
  const b = B, d = dialog('<div class="c"><h2>Preparando a imagem…</h2><p class="mut">Pode levar alguns segundos.</p></div>'); const made = [];
  let live = true; d.onclose = () => { live = false; made.forEach(m => URL.revokeObjectURL(m.u)); };
  try{
    const bad = await ready(b), name = (b.title || 'wishlist').normalize('NFD').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'wishlist';
    for(let i = 0; i < b.pages.length && live; i++){
      const cv = await toCanvas(svgOf(b, i)), blob = await new Promise(r => cv.toBlob(r, 'image/png')); cv.width = cv.height = 0; if(!blob) throw Error('canvas');
      const f = new File([blob], name + (b.pages.length > 1 ? '-' + (i + 1) : '') + '.png', {type:'image/png'}); made.push({f, u:URL.createObjectURL(f)});
    }
    if(!live) return made.forEach(m => URL.revokeObjectURL(m.u));
    const files = made.map(m => m.f), share = !!navigator.canShare?.({files});
    d.innerHTML = `<div class="c"><h2>${made.length > 1 ? 'Suas imagens estão prontas' : 'Sua imagem está pronta'}</h2>${bad ? `<p class="mut">${bad === 1 ? '1 foto não carregou' : bad + ' fotos não carregaram'}. Verifique a internet e tente de novo.</p>` : ''}${made.map(m => `<img class="out" src="${m.u}" alt="Prévia da wishlist">`).join('')}
      ${share ? '<button class="pri" id="sh">Compartilhar ou salvar em Fotos</button>' : ''}<button id="dn" class="${share ? '' : 'pri'}">Baixar arquivo</button><button data-close>Fechar</button></div>`;
    if(share) d.querySelector('#sh').onclick = () => navigator.share({files}).catch(e => { if(e.name !== 'AbortError') toast('Não consegui compartilhar. Use “Baixar arquivo”.'); });
    d.querySelector('#dn').onclick = async () => { for(const m of made){ const a = document.createElement('a'); a.href = m.u; a.download = m.f.name; document.body.append(a); a.click(); a.remove(); await new Promise(r => setTimeout(r, 400)); } };
  }catch(e){ console.error(e); if(live) d.innerHTML = '<div class="c"><h2>Não consegui criar a imagem</h2><p class="mut">Tente de novo. Se continuar, divida em mais páginas.</p><button data-close>Fechar</button></div>'; }
}
loadFonts().then(() => { if(!$('#ed').hidden){ stage(); panel(); } else if(!$('#home').hidden) thumbs(); });
boot();
