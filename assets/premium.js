/* HASIB X GLORY — premium effects (light version): bubbles, spotlight, ripple, restart timer, first-visit gate */
(function(){
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement, isLogin = /^\/(login)?$/.test(location.pathname);
  function rgb(){ return (getComputedStyle(root).getPropertyValue('--hx-rgb') || '255,31,53').trim(); }
  function ready(f){ if(document.body) f(); else document.addEventListener('DOMContentLoaded', f); }

  ready(function(){
    if(document.querySelector('.nav')) document.body.classList.add('hx-nav');
    else if(!isLogin) document.body.classList.add('hx-pad');
  });

  // ---------- small floating bubbles (cheap: few balls, 30fps, paused when hidden) ----------
  ready(function(){
    if(reduce) return;
    var c = document.createElement('canvas'); c.id = 'hx-bubbles'; document.body.prepend(c);
    var x = c.getContext('2d'), W, H, B = [], small = Math.min(innerWidth, innerHeight) < 700, col = rgb();
    var N = small ? 14 : 30, mx = -999, my = -999, last = 0;
    function size(){ W = c.width = innerWidth; H = c.height = innerHeight; }
    function mk(init){
      var r = Math.random()*8 + 2.5;
      return {x:Math.random()*W, y: init ? Math.random()*H : H + r*2, r:r, vy:Math.random()*.6 + .22 + r*.01,
              vx:(Math.random()-.5)*.25, a:Math.random()*.4 + .2, p:Math.random()*6.28, w:Math.random()*.02 + .008};
    }
    size(); for(var i=0;i<N;i++) B.push(mk(true));
    addEventListener('resize', size);
    addEventListener('pointermove', function(e){ mx = e.clientX; my = e.clientY; }, {passive:true});
    setInterval(function(){ col = rgb(); }, 5000);
    var run = true;
    document.addEventListener('visibilitychange', function(){ run = !document.hidden; if(run) requestAnimationFrame(loop); });
    function loop(t){
      if(!run) return;
      requestAnimationFrame(loop);
      if(t - last < 33) return; last = t;                            // ~30 fps
      x.clearRect(0,0,W,H);
      for(var i=0;i<B.length;i++){
        var q = B[i];
        q.y -= q.vy*2; q.p += q.w*2; q.x += q.vx + Math.sin(q.p)*.5;
        var dx = q.x - mx, dy = q.y - my, d2 = dx*dx + dy*dy;
        if(d2 < 7000){ var d = Math.sqrt(d2) || 1; q.x += dx/d*2.2; q.y += dy/d*2.2; }
        if(q.y < -q.r*2) B[i] = mk(false);
        x.beginPath(); x.arc(q.x, q.y, q.r, 0, 6.2832);
        x.fillStyle = 'rgba(' + col + ',' + (q.a*.45) + ')'; x.fill();
        x.lineWidth = 1; x.strokeStyle = 'rgba(' + col + ',' + (q.a*.9) + ')'; x.stroke();
        x.beginPath(); x.arc(q.x - q.r*.35, q.y - q.r*.35, q.r*.25, 0, 6.2832);
        x.fillStyle = 'rgba(255,255,255,' + (q.a*.8) + ')'; x.fill();
      }
    }
    requestAnimationFrame(loop);
  });

  // ---------- cursor spotlight on cards ----------
  var spotT = 0;
  document.addEventListener('pointermove', function(e){
    var n = Date.now(); if(n - spotT < 40) return; spotT = n;
    var t = e.target.closest && e.target.closest('.card,.panel,.stat,.stat-box,.gi-card,.box');
    if(!t) return;
    var r = t.getBoundingClientRect();
    t.style.setProperty('--mx', (e.clientX - r.left) + 'px'); t.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, {passive:true});

  // ---------- button ripple ----------
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('.btn,.launch-btn,.gc-pill-btn,.lg-btn,.adm-chip-btn,.dtl-bar-btn,button[type=submit],.btn-gold,.hx-btn');
    if(!b || b.disabled) return;
    var r = b.getBoundingClientRect(), s = Math.max(r.width, r.height), d = document.createElement('span');
    d.className = 'hx-ripple'; d.style.width = d.style.height = s + 'px';
    d.style.left = (e.clientX - r.left - s/2) + 'px'; d.style.top = (e.clientY - r.top - s/2) + 'px';
    b.appendChild(d); setTimeout(function(){ d.remove(); }, 650);
  }, true);

  // ---------- auto-restart timer + footer credit ----------
  function fmt(n){ n = Math.max(0,n|0); var h=(n/3600)|0, m=((n%3600)/60)|0, s=n%60; return (h? h+':':'')+('0'+m).slice(-2)+':'+('0'+s).slice(-2); }
  var pill = document.createElement('div'); pill.className = 'hx-pill'; pill.innerHTML = '<i></i><span>AUTO RESTART</span><b>--:--</b>';
  var left = 0, phase = 'running';
  function paint(){
    var b = pill.querySelector('b'), sp = pill.querySelector('span');
    if(phase === 'restarting'){ pill.classList.add('restarting'); sp.textContent = 'RESTARTING • BACK IN'; }
    else { pill.classList.remove('restarting'); sp.textContent = 'AUTO RESTART IN'; }
    b.textContent = fmt(left);
  }
  ready(function(){
    if(!isLogin){
      var cred = document.createElement('a'); cred.className = 'hx-credit'; cred.target = '_blank'; cred.rel = 'noopener';
      cred.href = 'https://t.me/hasib_coder'; cred.textContent = 'HASIB X GLORY • TG @hasib_coder';
      document.body.appendChild(cred);
      fetch('/api/site',{cache:'no-store'}).then(function(r){return r.json();}).then(function(d){
        if(d && d.ok){ cred.textContent = d.name + ' • TG ' + d.tg; cred.href = d.tg_url; }
      }).catch(function(){});
    }
  });
  function sync(){
    fetch('/api/auto_restart',{cache:'no-store'}).then(function(r){return r.json();}).then(function(d){
      if(!d.ok) return; left = d.seconds_left; phase = d.phase;
      if(!pill.parentNode && !isLogin && document.body) document.body.appendChild(pill);
      paint();
    }).catch(function(){});
  }
  sync(); setInterval(sync, 60000); setInterval(function(){ if(!document.hidden){ if(left>0) left--; paint(); } }, 1000);


  // ---------- installable app (PWA): service worker + Install buttons ----------
  if('serviceWorker' in navigator) addEventListener('load', function(){ navigator.serviceWorker.register('/sw.js').catch(function(){}); });
  var dp = null, standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  function showInstall(){ if(standalone) return; document.querySelectorAll('[data-install]').forEach(function(b){ b.style.display = 'inline-flex'; }); }
  addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); dp = e; showInstall(); });
  addEventListener('appinstalled', function(){ document.querySelectorAll('[data-install]').forEach(function(b){ b.style.display = 'none'; }); });
  ready(function(){
    if(ios) showInstall();
    document.querySelectorAll('[data-install]').forEach(function(b){
      b.addEventListener('click', function(){
        if(dp){ dp.prompt(); dp = null; }
        else alert(ios ? 'On iPhone: tap the Share button, then "Add to Home Screen".' : 'Open the browser menu (⋮) and choose "Install app" / "Add to Home screen".');
      });
    });
  });

  // ---------- FIRST-VISIT GATE: Telegram + YouTube, then Verify ----------
  function gate(st){
    if(st.verified || document.getElementById('hx-gate')) return;
    var g = document.createElement('div'); g.id = 'hx-gate';
    g.innerHTML = '<div class="gbox"><img src="/logo.svg" alt=""><h2>WELCOME</h2>' +
      '<p>To use this website, first <b>join our Telegram channel</b> and <b>subscribe on YouTube</b>.<br>Then press <b>VERIFY</b>.</p>' +
      '<a class="gstep gtg" id="g-tg" href="' + st.tg_url + '" target="_blank" rel="noopener"><i class="l fa-brands fa-telegram"></i>Join Telegram @hasib_coder<span class="s" id="g-tgs">TAP</span></a>' +
      '<a class="gstep gyt" id="g-yt" href="' + st.yt_url + '" target="_blank" rel="noopener"><i class="l fa-brands fa-youtube"></i>Subscribe YouTube @hasib_hi<span class="s" id="g-yts">TAP</span></a>' +
      '<button class="btn gv" id="g-v" disabled>Verify</button><div class="gerr" id="g-err"></div></div>';
    document.body.appendChild(g); document.documentElement.style.overflow = 'hidden';
    var first = st.first || 0, tg = st.tg, yt = st.yt, skew = st.now - Math.floor(Date.now()/1000);
    function upd(){
      document.getElementById('g-tgs').textContent = tg ? '✔ OPENED' : 'TAP';
      document.getElementById('g-yts').textContent = yt ? '✔ OPENED' : 'TAP';
      document.getElementById('g-tg').classList.toggle('done', tg); document.getElementById('g-yt').classList.toggle('done', yt);
      var v = document.getElementById('g-v');
      if(!(tg && yt)){ v.disabled = true; v.textContent = 'Verify'; return; }
      var wait = (first + st.min_seconds) - (Math.floor(Date.now()/1000) + skew);
      if(wait > 0){ v.disabled = true; v.textContent = 'Verify (' + wait + 's)'; setTimeout(upd, 500); }
      else { v.disabled = false; v.textContent = 'Verify'; }
    }
    function click(site){
      fetch('/api/gate/click',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({site:site})})
        .then(function(r){return r.json();}).then(function(d){ if(d.ok){ tg = d.tg; yt = d.yt; first = d.first; skew = d.now - Math.floor(Date.now()/1000); upd(); } });
    }
    document.getElementById('g-tg').addEventListener('click', function(){ click('tg'); });
    document.getElementById('g-yt').addEventListener('click', function(){ click('yt'); });
    document.getElementById('g-v').addEventListener('click', function(){
      var b = this; b.disabled = true;
      fetch('/api/gate/verify',{method:'POST'}).then(function(r){return r.json();}).then(function(d){
        if(d.ok){ g.remove(); document.documentElement.style.overflow = ''; }
        else { document.getElementById('g-err').textContent = d.error || 'Failed'; b.disabled = false; setTimeout(upd, 1500); }
      }).catch(function(){ b.disabled = false; });
    });
    upd();
  }
  ready(function(){
    if(/^\/(admin|index)/.test(location.pathname)) return;      // owner pages are never gated
    fetch('/api/gate/status',{cache:'no-store'}).then(function(r){return r.json();}).then(function(st){ if(st.ok) gate(st); }).catch(function(){});
  });
})();
