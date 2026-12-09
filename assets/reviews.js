/* HASIB X GLORY — public reviews: stars + caption + photo. Everything is written with textContent (no HTML injection). */
(function(){
  var host = document.getElementById('hx-reviews'); if(!host) return;
  var stars = 0, offset = 0, total = 0, busy = false, photo = null;
  function el(t, c, txt){ var e = document.createElement(t); if(c) e.className = c; if(txt != null) e.textContent = txt; return e; }
  function starStr(n){ return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n); }

  var box = el('div', 'rv');
  box.appendChild(el('h2', '', 'REVIEWS'));
  var sum = el('div', 'sum', 'Loading…'); box.appendChild(sum);

  var form = el('form', 'card');
  var name = el('input'); name.type = 'text'; name.placeholder = 'Your name'; name.maxLength = 24; form.appendChild(name);
  var pick = el('div', 'pick'), btns = [];
  for(var i = 1; i <= 5; i++){ (function(n){
    var b = el('button', '', '★'); b.type = 'button'; b.title = n + ' star' + (n > 1 ? 's' : '');
    b.onclick = function(){ stars = n; btns.forEach(function(x, k){ x.classList.toggle('on', k < n); }); };
    btns.push(b); pick.appendChild(b); })(i); }
  form.appendChild(pick);
  var cap = el('textarea'); cap.rows = 3; cap.maxLength = 300; cap.placeholder = 'Write your caption / review (max 300 characters)'; form.appendChild(cap);
  var fr = el('div', 'file'), lab = el('label', '', '📷 Upload photo (optional)'), fin = el('input');
  fin.type = 'file'; fin.accept = 'image/jpeg,image/png,image/webp,image/gif'; lab.appendChild(fin);
  var th = el('img', 'thumb'); fr.appendChild(lab); fr.appendChild(th); form.appendChild(fr);
  var go = el('button', 'btn go', 'Post review'); go.type = 'submit'; form.appendChild(go);
  var msg = el('div', 'msg'); form.appendChild(msg); box.appendChild(form);
  var list = el('div'); box.appendChild(list);
  var more = el('button', 'btn more', 'Load more'); more.type = 'button'; more.style.display = 'none'; box.appendChild(more);
  host.appendChild(box);

  var lb = document.createElement('div'); lb.id = 'rv-box'; lb.onclick = function(){ lb.style.display = 'none'; };
  var lbi = document.createElement('img'); lb.appendChild(lbi); document.body.appendChild(lb);

  // shrink the photo in the browser first (faster upload, removes camera metadata)
  function shrink(file){ return new Promise(function(res){
    if(file.type === 'image/gif' || file.size < 250 * 1024){ res(file); return; }
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function(){
      var m = 1280, r = Math.min(1, m / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob(function(b){ res(b || file); }, 'image/jpeg', 0.82);
    };
    img.onerror = function(){ URL.revokeObjectURL(url); res(file); };
    img.src = url;
  }); }
  fin.onchange = function(){
    var f = fin.files[0]; if(!f){ photo = null; th.style.display = 'none'; lab.firstChild.nodeValue = '📷 Upload photo (optional)'; return; }
    shrink(f).then(function(b){
      photo = b; th.src = URL.createObjectURL(b); th.style.display = 'block'; lab.firstChild.nodeValue = '✔ Photo ready — tap to change';
    });
  };

  function ago(ts){ var s = Math.max(1, Math.floor(Date.now() / 1000 - ts));
    if(s < 60) return 'just now'; if(s < 3600) return Math.floor(s / 60) + 'm ago'; if(s < 86400) return Math.floor(s / 3600) + 'h ago'; return Math.floor(s / 86400) + 'd ago'; }
  function card(r){
    var c = el('div', 'item card'), t = el('div', 'top');
    t.appendChild(el('div', 'av', (r.name || '?').trim().charAt(0).toUpperCase()));
    var w = el('div'); w.appendChild(el('div', 'nm', r.name)); w.appendChild(el('div', 'st', starStr(r.stars))); t.appendChild(w);
    t.appendChild(el('div', 'dt', ago(r.ts))); c.appendChild(t);
    if(r.text) c.appendChild(el('div', 'tx', r.text));
    if(r.image){ var im = el('img', 'ph'); im.loading = 'lazy'; im.alt = 'review photo'; im.src = r.image;
      im.onclick = function(){ lbi.src = r.image; lb.style.display = 'flex'; }; c.appendChild(im); }
    return c;
  }
  function load(reset){
    if(busy) return; busy = true;
    if(reset){ offset = 0; list.textContent = ''; }
    fetch('/api/reviews?offset=' + offset + '&limit=10', {cache: 'no-store'}).then(function(r){ return r.json(); }).then(function(d){
      busy = false; if(!d.ok) return;
      total = d.total;
      sum.textContent = '';
      if(total){ var b = el('b', '', d.avg.toFixed(1)); sum.appendChild(b); sum.appendChild(document.createTextNode(' / 5  •  ' + total + ' review' + (total > 1 ? 's' : '') + '  '));
        sum.appendChild(el('span', 'st', starStr(Math.round(d.avg)))); }
      else sum.textContent = 'No reviews yet — be the first!';
      d.rows.forEach(function(r){ list.appendChild(card(r)); });
      offset += d.rows.length; more.style.display = offset < total ? 'block' : 'none';
    }).catch(function(){ busy = false; });
  }
  more.onclick = function(){ load(false); };

  form.onsubmit = function(e){
    e.preventDefault(); msg.className = 'msg'; msg.textContent = '';
    if(!stars){ msg.textContent = 'Choose 1 to 5 stars.'; return; }
    if(!cap.value.trim() && !photo){ msg.textContent = 'Write a caption or add a photo.'; return; }
    var fd = new FormData(); fd.append('name', name.value); fd.append('stars', stars); fd.append('text', cap.value);
    if(photo) fd.append('photo', photo, 'photo.jpg');
    go.disabled = true; go.textContent = 'Posting…';
    fetch('/api/reviews', {method: 'POST', body: fd}).then(function(r){ return r.json(); }).then(function(d){
      go.disabled = false; go.textContent = 'Post review';
      if(d.ok){ msg.className = 'msg ok'; msg.textContent = '✅ Thanks! Your review is live.';
        stars = 0; btns.forEach(function(x){ x.classList.remove('on'); }); cap.value = ''; photo = null; fin.value = ''; th.style.display = 'none';
        lab.firstChild.nodeValue = '📷 Upload photo (optional)'; load(true); }
      else msg.textContent = d.error || 'Failed';
    }).catch(function(){ go.disabled = false; go.textContent = 'Post review'; msg.textContent = 'Network error'; });
  };
  load(true);
})();
