/* GigEka shared site script */
window.GE = (() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fmt = v => "LKR " + (+v||0).toLocaleString("en-US");
  const t = k => k;

  /* sample data, shared across pages */
  const artists = window.GE_SAMPLES || [];

  const byId = id => artists.find(a => a.id === id);

  const events = [
    {id:"e1",t:"Lakeside Wedding Reception",d:"2026-12-05",city:"Colombo",venue:"Beira Lake Pavilion",type:"Wedding",line:[["ruwan-monsoons","confirmed"],["amaya-acoustic","confirmed"]],time:"6:30 PM"},
    {id:"e2",t:"Galle Fort Jazz Night",d:"2026-12-12",city:"Galle",venue:"Fort Ramparts Lawn",type:"Public concert",line:[["kalu-ganga-quartet","confirmed"],["the-coconut-horns","requested"]],time:"7:00 PM"},
    {id:"e3",t:"Year-End Staff Party",d:"2026-12-19",city:"Colombo",venue:"Hotel ballroom",type:"Corporate",line:[["dj-nethmi","confirmed"],["hela-drums","discussing"]],time:"8:00 PM"},
    {id:"e4",t:"Campus Battle of the Bands",d:"2027-01-10",city:"Kandy",venue:"University grounds",type:"Festival",line:[["night-bus-jaffna","confirmed"],["dj-kavee","confirmed"]],time:"4:00 PM"},
    {id:"e5",t:"Thai Pongal Celebration",d:"2027-01-14",city:"Jaffna",venue:"Town hall",type:"Cultural",line:[["jaffna-voices","confirmed"]],time:"10:00 AM"},
    {id:"e6",t:"Beach Sundowner Series",d:"2027-02-06",city:"Negombo",venue:"Beachfront deck",type:"Public concert",line:[["tharindu-beats","requested"],["malith-sitar","confirmed"]],time:"5:30 PM"}
  ];
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const dparts = s => { const d = new Date(s+"T00:00:00"); return {d:d.getDate(), m:months[d.getMonth()], y:d.getFullYear(), wd:d.toLocaleDateString("en-GB",{weekday:"long"})}; };

  /* saved artists (light per-viewer convenience) */
  let saved = new Set();
  try { saved = new Set(JSON.parse(localStorage.getItem("ge-saved") || "[]")); } catch(_) {}
  const persist = () => { try { localStorage.setItem("ge-saved", JSON.stringify([...saved])); } catch(_) {} };

  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const safeUrl = u => /^(https:\/\/|data:image\/)/.test(u||"") ? u : "";
  const isAudio = u => /\.(mp3|m4a|wav|ogg|aac)(\?|$)/i.test(u||"");

  function art(a, big){
    const dark = ["#000","#1A1A1A","#E0362C"].includes(a.bg);
    const ph = safeUrl(a.photo);
    if(ph) return big
      ? `<div class="shape" style="width:70%;aspect-ratio:1;right:-18%;top:-22%;background:${esc(a.s && a.s !== a.bg ? a.s : (a.bg === "#000" ? "#FECD04" : "#000"))}"></div>
      <div class="shape" style="width:34%;aspect-ratio:1;right:6%;top:6%;background:repeating-radial-gradient(circle,#000 0 2px,#222 2px 4px);border:3px solid #000"></div>
      <div class="hero-deco" aria-hidden="true" style="--acc:${a.bg==="#E0362C"?"#FECD04":"#E0362C"}"><div class="hd-dots"></div></div><div class="hero-ph"><img src="${esc(ph)}" alt="" decoding="async"></div>`
      : `<img class="ph" src="${esc(ph)}" alt="" loading="lazy" decoding="async">`;
    return `<div class="shape" style="width:70%;aspect-ratio:1;right:-18%;top:-22%;background:${esc(a.s)}"></div>
      <div class="shape" style="width:34%;aspect-ratio:1;right:6%;top:6%;background:repeating-radial-gradient(circle,#000 0 2px,#222 2px 4px);border:3px solid #000"></div>
      <div class="halftone"></div>${big?"":`<b style="color:${dark?"#E9E8E4":"#000"}">${esc(a.n)}</b>`}`;
  }
  const stars = a => a.rv ? `<span class="stars"><i aria-hidden="true">${"★".repeat(Math.round(a.r))}</i> ${a.r.toFixed(1)}<span class="sr"> out of 5 from ${a.rv} reviews</span></span>` : `<span class="stars new">${t("New on GigEka")}</span>`;
  const badge = a => a.verified ? `<span class="vbadge" title="${t("Verified by GigEka")}">✓ <span>${t("Verified")}</span></span>` : (a.sample ? `<span class="sbadge">${t("Sample")}</span>` : "");
  function poster(a){
    const on = saved.has(a.id);
    return `<article class="poster" data-id="${esc(a.id)}">
      <button class="save" aria-pressed="${on}" aria-label="${on?t("Remove"):t("Save")} ${esc(a.n)}" data-save="${esc(a.id)}" data-name="${esc(a.n)}">${on?"♥":"♡"}</button>
      <a class="art${a.photo?" has-ph":""}" href="artist.html#${encodeURIComponent(a.id)}" style="background:${esc(a.bg)}" aria-label="${t("View")} ${esc(a.n)}">${art(a)}${badge(a)}</a>
      <div class="body">
        ${isAudio(a.clip)?`<button class="play" data-play="${esc(a.clip)}" aria-label="${t("Play a sample from")} ${esc(a.n)}"><span aria-hidden="true">▶</span></button>`:""}
        ${a.photo?`<h3 class="p-name"><a href="artist.html#${encodeURIComponent(a.id)}">${esc(a.n)}</a></h3>`:""}
        <div class="meta"><span>${esc(t(a.c))}</span><span>${esc(a.l)}</span>${a.g.slice(0,3).map(g=>`<span>${esc(g)}</span>`).join("")}</div>
        <div class="row2">${stars(a)}<span class="price">${t("from")} ${fmt(a.p)}</span></div>
        <div class="acts"><a class="btn ghost sm" href="artist.html#${encodeURIComponent(a.id)}">${t("View profile")}</a><button class="btn sm" data-book="${esc(a.id)}">${t("Book")}</button></div>
      </div></article>`;
  }

  /* one shared audio player for sample clips */
  let audio, playing;
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-play]"); if(!b) return;
    audio ||= new Audio();
    if(playing === b && !audio.paused){ audio.pause(); return; }
    document.querySelectorAll("[data-play].on").forEach(x=>{x.classList.remove("on");x.firstElementChild.textContent="▶"});
    audio.src = b.dataset.play; audio.currentTime = 0; audio.play().catch(()=>toast(t("Couldn't play that clip")));
    playing = b; b.classList.add("on"); b.firstElementChild.textContent = "❚❚";
    audio.onpause = audio.onended = () => { b.classList.remove("on"); b.firstElementChild.textContent = "▶"; };
  });

  function toast(msg){
    let t = document.querySelector(".toast");
    if(!t){ t = document.createElement("div"); t.className="toast"; t.setAttribute("role","status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(()=>t.classList.remove("show"), 2600);
  }

  /* booking dialog, injected once */
  let bookA = null;
  function bookingDialog(){
    let dlg = document.getElementById("bookDlg");
    if(dlg) return dlg;
    document.body.insertAdjacentHTML("beforeend", `
    <dialog id="bookDlg" aria-labelledby="dlgTitle"><div class="dlg">
      <h3 id="dlgTitle">${t("Request a booking")}</h3><p id="dlgArtist" style="font-weight:600"></p>
      <div id="dlgGate" hidden></div>
      <form id="bookForm" novalidate>
        <label class="field">${t("Event name")}<input name="event_name" required maxlength="120" placeholder="${t("e.g. Anniversary dinner")}"></label>
        <div class="two">
          <label class="field">${t("Event date")}<input type="date" name="day" required></label>
          <label class="field">${t("Duration")}<select name="duration"><option>${t("1 hour")}</option><option>${t("2 hours")}</option><option>${t("3 hours")}</option><option>${t("Full evening")}</option></select></label>
        </div>
        <div class="two">
          <label class="field">${t("City")}<input name="city" required maxlength="60" placeholder="Colombo"></label>
          <label class="field">${t("Venue")}<input name="venue" maxlength="120" placeholder="${t("Venue name")}"></label>
        </div>
        <label class="field">${t("Message to the artist")}<textarea name="note" rows="3" maxlength="1500" placeholder="${t("Genre, sound system, set times")}"></textarea></label>
        <p class="out" id="dlgOut" aria-live="polite"></p>
        <div class="actions"><button type="button" class="btn ghost" data-close>${t("Cancel")}</button><button type="submit" class="btn">${t("Send request")}</button></div>
      </form>
      <div id="dlgDone" hidden>
        <div class="status-track"><span class="done">${t("Requested")}</span><span class="wait">${t("Artist reviewing")}</span><span>${t("Confirmed")}</span><span>${t("Completed")}</span></div>
        <p style="margin-top:16px" id="dlgDoneText"></p>
        <div class="actions" style="margin-top:16px"><a class="btn ghost" href="dashboard-organizer.html">${t("Go to dashboard")}</a><button class="btn" data-close>${t("Done")}</button></div>
      </div></div></dialog>`);
    dlg = document.getElementById("bookDlg");
    const form = dlg.querySelector("form"), done = dlg.querySelector("#dlgDone"), out = dlg.querySelector("#dlgOut");
    dlg.addEventListener("click", e => { if(e.target.closest("[data-close]")) dlg.close(); });
    form.addEventListener("submit", async e => {
      e.preventDefault(); out.textContent = "";
      const bad = [...form.querySelectorAll("[required]")].find(i => !i.value.trim());
      if(bad){ bad.focus(); bad.setAttribute("aria-invalid","true"); out.textContent = t("Fill in the highlighted field."); return; }
      const f = Object.fromEntries(new FormData(form)); f.package = form.dataset.pkg || "";
      const btn = form.querySelector("[type=submit]"); btn.disabled = true;
      try {
        await GEDB.requestBooking(bookA, f);
        form.hidden = true; done.hidden = false;
        dlg.querySelector("#dlgDoneText").textContent = GEDB.live
          ? t("Request sent. The artist gets it in their dashboard, and you can follow its status from yours.")
          : t("Request saved in this browser (demo mode). Once GigEka is live, the artist gets it in their dashboard.");
        if(window.gsap && !reduce) gsap.from("#dlgDone .status-track span",{scale:.6,autoAlpha:0,stagger:.08,ease:"back.out(2)"});
        document.dispatchEvent(new CustomEvent("ge:booked"));
      } catch(x){ out.textContent = x.friendly ? x.message : t("Something went wrong. Try again in a moment."); console.error(x); }
      btn.disabled = false;
    });
    form.addEventListener("input", e => e.target.removeAttribute("aria-invalid"));
    return dlg;
  }
  async function openBooking(id, opts={}){
    const dlg = bookingDialog(); await GEDB.ready;
    const a = await GEDB.getArtist(id); bookA = a;
    const u = GEDB.user(), form = dlg.querySelector("form"), gate = dlg.querySelector("#dlgGate");
    dlg.querySelector("#dlgArtist").textContent = a ? a.n : id;
    form.reset(); form.dataset.pkg = opts.pkg || ""; dlg.querySelector("#dlgDone").hidden = true; dlg.querySelector("#dlgOut").textContent = "";
    const day = form.querySelector("[name=day]"); day.min = GEDB.today(); if(opts.day) day.value = opts.day;
    if(u && u.city) form.querySelector("[name=city]").value = u.city;
    let msg = "";
    if(!a) msg = t("That artist couldn't be found.");
    else if(a.sample && GEDB.live) msg = t("This is a sample profile, so it can't take bookings yet.") + ` <a href="discover.html">${t("Browse artists")}</a>`;
    else if(!u) msg = t("Log in or create a free organizer account to send booking requests.") + `<div class="actions" style="margin-top:14px"><a class="btn ghost" href="login.html?next=${encodeURIComponent(location.pathname.split("/").pop()+location.hash)}">${t("Log in")}</a><a class="btn" href="login.html?next=${encodeURIComponent(location.pathname.split("/").pop()+location.hash)}#register">${t("Join free")}</a></div>`;
    else if(u.role === "artist") msg = t("You're logged in as an artist. Booking requests are sent from organizer or venue accounts.");
    gate.hidden = !msg; gate.innerHTML = msg; form.hidden = !!msg;
    try { dlg.showModal(); } catch(_) { dlg.setAttribute("open",""); }
  }

  /* global click handling for save + book */
  document.addEventListener("click", e => {
    const s = e.target.closest("[data-save]");
    if(s){
      const id = s.dataset.save, a = {n: s.dataset.name || (byId(id)||{}).n || ""};
      saved.has(id) ? saved.delete(id) : saved.add(id); persist();
      const on = saved.has(id);
      document.querySelectorAll(`[data-save="${id}"]`).forEach(b=>{b.setAttribute("aria-pressed",on);b.textContent=b.dataset.label? (on?t("Saved")+" ♥":t("Save")+" ♡") : (on?"♥":"♡");b.setAttribute("aria-label",`${on?t("Remove"):t("Save")} ${a.n}`)});
      toast(on ? `${a.n}: ${t("saved to your shortlist")}` : `${a.n}: ${t("removed from your shortlist")}`);
      if(window.gsap && !reduce) gsap.fromTo(s,{scale:.6},{scale:1,duration:.4,ease:"back.out(3)"});
      document.dispatchEvent(new CustomEvent("ge:saved"));
    }
    const b = e.target.closest("[data-book]");
    if(b){ openBooking(b.dataset.book); }
  });

  document.querySelectorAll("[data-year]").forEach(e=>e.textContent=new Date().getFullYear());
  /* nav */
  const nav = document.querySelector(".nav");
  if(nav){
    const mb = nav.querySelector(".menu-btn");
    mb && mb.addEventListener("click", () => { const o = nav.classList.toggle("open"); mb.setAttribute("aria-expanded", o); });
    if(document.body.classList.contains("home")) addEventListener("scroll", () => nav.classList.toggle("solid", scrollY > 40), {passive:true});
    /* light / dark toggle: remembers the visitor's choice, otherwise follows their device */
    const acts = nav.querySelector(".acts");
    if(acts){
      const root = document.documentElement;
      const sun = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>';
      const moon = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1z"/></svg>';
      const tb = document.createElement("button");
      tb.type = "button"; tb.className = "theme-btn";
      const paint = () => {
        const dark = root.dataset.theme === "dark";
        tb.innerHTML = dark ? sun : moon;
        tb.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
        tb.setAttribute("aria-pressed", dark);
      };
      tb.addEventListener("click", () => {
        const dark = root.dataset.theme !== "dark";
        if(dark) root.dataset.theme = "dark"; else delete root.dataset.theme;
        try{ localStorage.setItem("ge-theme", dark ? "dark" : "light"); }catch(e){}
        paint();
      });
      try{
        matchMedia("(prefers-color-scheme: dark)").addEventListener("change", e => {
          if(localStorage.getItem("ge-theme")) return;
          if(e.matches) root.dataset.theme = "dark"; else delete root.dataset.theme;
          paint();
        });
      }catch(e){}
      paint();
      acts.prepend(tb);
    }
  }

  /* dark mode safety net: anything with a yellow background gets black text */
  {
    const root = document.documentElement;
    const isYellow = c => /^rgba?\(254, 205, 4/.test(c);
    let timer = 0;
    const scan = () => {
      timer = 0;
      if(root.dataset.theme !== "dark") return;
      document.querySelectorAll("body *").forEach(el => {
        if(el.closest("svg") && el.tagName !== "svg") return;
        el.classList.toggle("ge-on-yellow", isYellow(getComputedStyle(el).backgroundColor));
        const b = getComputedStyle(el, "::before"), a = getComputedStyle(el, "::after");
        el.classList.toggle("ge-on-yellow-before", b.content !== "none" && isYellow(b.backgroundColor));
        el.classList.toggle("ge-on-yellow-after", a.content !== "none" && isYellow(a.backgroundColor));
      });
    };
    const queue = () => { if(!timer) timer = setTimeout(scan, 120); };
    new MutationObserver(muts => {
      if(muts.every(m => m.type === "attributes" && m.attributeName === "class" && /ge-on-yellow/.test(m.target.className) && m.oldValue !== null && m.oldValue.replace(/ ?ge-on-yellow(-before|-after)?/g,"") === m.target.className.replace(/ ?ge-on-yellow(-before|-after)?/g,""))) return;
      queue();
    }).observe(document.documentElement, {subtree:true, childList:true, attributes:true, attributeOldValue:true, attributeFilter:["class","aria-pressed","aria-selected","aria-current","data-theme"]});
    addEventListener("load", queue);
    queue();
  }
  {
  }

  /* shared scroll motion */
  function motion(){
    if(!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    gsap.defaults({ease:"power3.out"});
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      if(document.querySelector(".spinner"))
        gsap.to(".spinner",{rotation:1440,ease:"none",scrollTrigger:{trigger:document.body,start:"top top",end:"bottom bottom",scrub:.5}});
      if(document.querySelector(".phero")){
        const pin = gsap.timeline({paused:true})
          .from(".phero h1, .phero .lede, .phero .crumb, .phero .ctas",{y:40,autoAlpha:0,stagger:.1,duration:.8})
          .from(".phero .disc",{xPercent:40,rotation:-120,autoAlpha:0,duration:1.2,ease:"power2.out"},0);
        onReady(()=>pin.play());
        gsap.to(".phero .disc",{rotation:"+=300",ease:"none",scrollTrigger:{trigger:".phero",start:"top top",end:"bottom top",scrub:true}});
      }
      const tk = document.querySelector(".ticker-track");
      if(tk){
        const tick = gsap.to(tk,{xPercent:-50,ease:"none",duration:28,repeat:-1});
        ScrollTrigger.create({trigger:".ticker",start:"top bottom",end:"bottom top",onUpdate:self=>{
          const v = gsap.utils.clamp(-6,6,self.getVelocity()/300);
          gsap.to(tick,{timeScale:1+Math.abs(v),duration:.2,overwrite:true});
          gsap.to(tick,{timeScale:1,duration:1,delay:.25});
        }});
      }
      ScrollTrigger.batch("[data-paste]",{start:"top 88%",once:true,
        onEnter:els=>gsap.from(els,{y:60,autoAlpha:0,rotation:()=>gsap.utils.random(-5,5),stagger:.08,duration:.7,ease:"back.out(1.5)"})});
    });
    document.fonts && document.fonts.ready.then(()=>ScrollTrigger.refresh());
    return mm;
  }

  /* accounts (Supabase when configured, otherwise demo accounts in this browser) */
  const dashFor = r => r==="artist" ? "dashboard-artist.html" : "dashboard-organizer.html";
  const getSession = () => (window.GEDB ? GEDB.user() : null);
  async function logout(){ await GEDB.signOut(); location.href = "index.html"; }
  function navForUser(u){
    if(!u || !nav) return;
    const acts = nav.querySelector(".acts");
    const lg = acts.querySelector(".login"); if(lg) lg.outerHTML = `<a class="btn ghost login" href="#" data-logout>${t("Log out")}</a>`;
    const j = acts.querySelector('a.btn[href="login.html#register"]');
    if(j){ j.href = dashFor(u.role); j.textContent = t("My dashboard"); }
    nav.querySelectorAll('.m-only a[href="login.html"]').forEach(a=>{a.href="#";a.dataset.logout="";a.textContent=t("Log out")});
  }
  window.GEDB && GEDB.ready.then(navForUser);
  document.addEventListener("click", e => { if(e.target.closest("[data-logout]")){ e.preventDefault(); logout(); } });
  const initials = n => n.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase();
  const greet = () => { const h = new Date().getHours(); return t(h<12?"Good morning":h<17?"Good afternoon":"Good evening"); };
  /* send people who must be logged in to the login page, then back */
  async function requireUser(role){
    await GEDB.ready; const u = GEDB.user();
    if(!u){ location.replace("login.html?next=" + encodeURIComponent(location.pathname.split("/").pop())); return new Promise(()=>{}); }
    if(role && (role === "artist") !== (u.role === "artist")){ location.replace(dashFor(u.role)); return new Promise(()=>{}); }
    return u;
  }

  /* loading screen: once per visit */
  const readyCbs = []; let isReady = false, splashShown = false;
  function onReady(cb){ isReady ? cb() : readyCbs.push(cb); }
  function fireReady(){ if(isReady) return; isReady = true; readyCbs.splice(0).forEach(f=>{ try{f()}catch(e){console.error(e)} }); }
  (function loader(){
    const el = document.getElementById("loader");
    const skip = !el || document.documentElement.classList.contains("no-loader") || reduce;
    if(skip){ el && el.remove(); fireReady(); return; }
    splashShown = true;
    try { sessionStorage.setItem("ge-loaded","1"); } catch(_) {}
    document.documentElement.style.overflow = "hidden";
    let done = false;
    const finish = () => { if(done) return; done = true; document.documentElement.style.overflow = ""; el.remove(); fireReady(); };

    const start = () => {
      if(!window.gsap){ finish(); return; }
      const q = s => el.querySelector(s);
      const rec = q("#vxRecord"), spinEl = rec.querySelector(".gk-spin"), arm = q("#vxArm");
      const heroRec = document.getElementById("record"), heroSleeve = document.getElementById("sleeve");
      const spinner = document.querySelector(".spinner");
      if(heroRec){ gsap.set(heroRec,{autoAlpha:0}); if(heroSleeve) gsap.set(heroSleeve,{autoAlpha:0, xPercent:35}); }

      /* a slow, legible spin: one turn every 7s */
      const spin = gsap.to(spinEl,{rotation:"+=360",duration:7,ease:"none",repeat:-1,paused:true});
      /* faint brand bands drifting in opposite directions */
      const bandA = gsap.fromTo(".vx-band.b1 .vx-band-track",{xPercent:0},{xPercent:-50,duration:38,ease:"none",repeat:-1});
      const bandB = gsap.fromTo(".vx-band.b2 .vx-band-track",{xPercent:-50},{xPercent:0,duration:44,ease:"none",repeat:-1});

      /* ---- real loading milestones -> ring, percentage and message ---- */
      const msgs = [[0,"Getting the music ready"],[.35,"Tuning the experience"],[.7,"Dropping the needle"],[1,"Ready to play!"]];
      const ring = q("#vxRing"), pct = q("#vxPct"), msg = q("#vxMsg");
      const prog = {v:0}; let shownMsg = "";
      const render = () => {
        gsap.set(ring,{strokeDashoffset:100 - prog.v*100});
        pct.textContent = Math.round(prog.v*100) + "%";
        const m = msgs.filter(x => prog.v >= x[0] - 1e-6).pop()[1];
        if(m !== shownMsg){ shownMsg = m; gsap.fromTo(msg,{y:8,autoAlpha:0},{y:0,autoAlpha:1,duration:.35,ease:"power2.out",onStart:()=>{ msg.textContent=m; msg.classList.toggle("dots", prog.v < 1); }}); }
        armTrack(prog.v);
      };
      const toP = v => new Promise(res => gsap.to(prog,{v,duration:.7,ease:"power2.out",overwrite:true,onUpdate:render,onComplete:res}));
      const domReady = document.readyState !== "loading" ? Promise.resolve() : new Promise(r => document.addEventListener("DOMContentLoaded", r, {once:true}));
      const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
      const pageLoaded = new Promise(r => document.readyState==="complete" ? r() : addEventListener("load", r, {once:true}));
      /* milestones in order: page structure (35%), fonts (70%), everything loaded (100%) */
      const progressDone = domReady.then(()=>toP(.35)).then(()=>fontsReady).then(()=>toP(.7)).then(()=>pageLoaded).then(()=>toP(1));

      /* ---- radial equalizer around the record ---- */
      const eq = q("#vxEq"), N = 56;
      eq.innerHTML = Array.from({length:N},(_,i)=>`<i style="transform:rotate(${(i*360/N).toFixed(2)}deg)"><b></b></i>`).join("");
      const bars = [...eq.querySelectorAll("b")];
      const setBar = bars.map(b => gsap.quickTo(b,"scaleY",{duration:.25,ease:"power2.out"}));
      let eqOn = false, eqT = 0, eqPh = 0;
      const eqTick = () => {
        if(!eqOn || (eqT = (eqT+1) % 4)) return;
        eqPh += .35;
        const lvl = .3 + prog.v*.7;
        bars.forEach((b,i) => setBar[i](.15 + lvl*(.35 + .35*Math.sin(i*.7+eqPh) + Math.random()*.3)));
      };
      gsap.ticker.add(eqTick);

      /* ---- tonearm: tracks inward as the record plays ---- */
      let armReady = false;
      const armTo = gsap.quickTo(arm,"rotation",{duration:.8,ease:"power2.out"});
      const armTrack = p => { if(armReady) armTo(-12 + p*9); };

      /* ---- intro ---- */
      const tl = gsap.timeline({defaults:{ease:"power3.out"}});
      tl.from(".vx-band",{autoAlpha:0,duration:.8},0)
        .from(rec,{scale:.6,rotation:-120,autoAlpha:0,duration:.8,ease:"back.out(1.4)"},0)
        .add(()=>spin.play(),"-=.35")
        .from([".vx-ring", eq],{autoAlpha:0,scale:.92,duration:.5,stagger:.08},"-=.45")
        .from(".vx-status > *",{y:10,autoAlpha:0,duration:.4,stagger:.08},"-=.4")
        .add(()=>{ eqOn = true; },"-=.2")
        /* swing over while raised... */
        .from(arm,{autoAlpha:0,x:40,duration:.35},"-=.3")
        .to(arm,{rotation:-12,duration:.7,ease:"power2.inOut"})
        /* ...lower onto the record, touchdown bounce */
        .to(arm,{"--lift":"3px",scale:.985,duration:.22,ease:"power2.in"})
        .to(arm,{scale:1,y:-2,duration:.09,yoyo:true,repeat:1,ease:"power1.out"})
        .to(rec,{y:2,duration:.07,yoyo:true,repeat:1},"<")
        .add(()=>{ armReady = true; armTrack(prog.v); });

      const outro = () => {
        if(done) return;
        tl.progress(1); armReady = false;
        const from = rec.getBoundingClientRect();
        const tEl = heroRec || spinner, target = tEl ? tEl.getBoundingClientRect() : null, tW = tEl ? tEl.offsetWidth : 0;
        const cur = gsap.getProperty(spinEl,"rotation");
        spin.kill();
        const out = gsap.timeline({onComplete:finish});
        /* the needle lifts naturally, then swings away */
        out.to(arm,{"--lift":"14px",scale:1.03,duration:.22,ease:"power2.out"},0)
           .to(arm,{rotation:-40,autoAlpha:0,duration:.42,ease:"power2.in"},.18)
           .add(()=>{ eqOn = false; },0)
           .to(bars,{scaleY:0,duration:.3,stagger:{each:.004,from:"random"}},0)
           .to([".vx-ring",".vx-status","#ldSkip",".vx-band"],{autoAlpha:0,duration:.3},.1)
           /* the record lifts off the platter */
           .to(rec,{scale:1.04,duration:.25,ease:"power2.out"},.25)
           .to("#vxBg",{autoAlpha:0,duration:.6,ease:"power2.inOut"},.45);
        /* spin slows to rest upright during the flight */
        out.to(spinEl,{rotation:Math.ceil(cur/360)*360+360,duration:1.05,ease:"power2.out"},.3);
        if(target && tW){
          const dx = (target.left+target.width/2) - (from.left+from.width/2);
          const dy = (target.top+target.height/2) - (from.top+from.height/2);
          out.to(rec,{x:dx,y:dy,scale:tW/rec.offsetWidth,duration:.95,ease:"power3.inOut"},.45);
          if(heroRec && heroSleeve){
            /* identical record underneath: swap on arrival, then it returns to its sleeve */
            out.set(heroRec,{autoAlpha:1},1.42)
               .set(rec,{autoAlpha:0},1.42)
               .to(heroSleeve,{autoAlpha:1,xPercent:0,duration:.55,ease:"power3.out"},1.42);
          } else {
            out.to(rec,{autoAlpha:0,duration:.15},1.32);
          }
        } else {
          out.to(rec,{scale:.6,autoAlpha:0,duration:.5,ease:"power2.in"},.45);
        }
      };
      /* leave once loading is really done and "Ready to play!" has been seen */
      const minShow = new Promise(r => setTimeout(r, 2000));
      Promise.all([progressDone, minShow]).then(()=>gsap.delayedCall(.35, outro));
      q("#ldSkip").addEventListener("click", outro);
      addEventListener("keydown", e => { if(e.key==="Escape" || e.key==="Enter") outro(); }, {once:true});
      setTimeout(outro, 8000); /* safety net */
      onReady(() => { gsap.ticker.remove(eqTick); bandA.kill(); bandB.kill(); });
    };
    document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", start, {once:true}) : setTimeout(start, 0);
  })();

  return {onReady, splashShown:()=>splashShown, getSession, requireUser, logout, esc, safeUrl, isAudio, stars, badge, dashFor, initials, greet, reduce, fmt, t, artists, byId, events, dparts, saved, poster, art, toast, openBooking, motion};
})();
