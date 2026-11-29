/* GigEka data layer.
   Live mode: Supabase (when config.js has a URL and key).
   Demo mode: the same features, stored in this browser only. */
(() => {
  const C = window.GE_CONFIG || {};
  const live = !!(C.supabaseUrl && C.supabaseKey && window.supabase);
  const sb = live ? window.supabase.createClient(C.supabaseUrl, C.supabaseKey) : null;
  const today = () => new Date().toISOString().slice(0,10);
  const slugify = s => (s||"artist").toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g,"").trim().replace(/[\s_]+/g,"-").replace(/-+/g,"-").slice(0,48) || "artist";
  /* which side of the gig a category belongs to: artist, crew or venue */
  const CREW = ["Sound & lights","Photo & video"], VENUE = ["Hotel","Club & bar","Hall","Outdoor"];
  const sideOf = c => CREW.includes(c) ? "crew" : VENUE.includes(c) ? "venue" : "artist";
  const lister = r => r === "artist" || r === "crew" || r === "venue";
  const palette = [["#FECD04","#E0362C"],["#E0362C","#FECD04"],["#000","#FECD04"],["#DCDAD4","#E0362C"],["#FECD04","#000"],["#1A1A1A","#E0362C"]];

  /* ---------- shared shape: what the pages use ---------- */
  function norm(row, stats){
    const st = stats && stats[row.id];
    return {
      id: row.slug, uid: row.id, owner: row.user_id,
      n: row.name, c: row.category || "Band", l: row.city || "Colombo",
      p: row.price || 0, g: row.genres || [], ev: row.event_types || [],
      yrs: row.years || 0, size: row.size || "", bio: row.bio || "",
      photo: row.photo_url || "", clip: row.clip_url || "",
      bg: row.bg || "#FECD04", s: row.accent || "#E0362C",
      r: st ? st.r : 0, rv: st ? st.n : 0,
      verified: !!row.verified, published: !!row.published, sample: false,
      side: row.side || sideOf(row.category), d: row.details || {}
    };
  }
  function denorm(a){
    return { name:a.n, category:a.c, city:a.l, price:+a.p||0, genres:a.g||[], event_types:a.ev||[], years:+a.yrs||0,
      size:a.size||"", bio:a.bio||"", photo_url:a.photo||"", clip_url:a.clip||"", bg:a.bg, accent:a.s, published:!!a.published,
      side: a.side || sideOf(a.c), details: a.d || {} };
  }
  const samples = () => (C.showSamples === false ? [] : (window.GE_SAMPLES || []).map(a => ({d:{}, ...a, side: a.side || sideOf(a.c), sample:true, published:true})));

  /* ---------- demo store ---------- */
  const KEY = "ge-db";
  const load = () => { try { return Object.assign({users:[],artists:[],blocked:[],bookings:[],reviews:[],events:[]}, JSON.parse(localStorage.getItem(KEY)||"{}")); } catch(_) { return {users:[],artists:[],blocked:[],bookings:[],reviews:[],events:[]}; } };
  const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch(_) { throw new Error("This browser blocked saving data. Turn off private browsing and try again."); } };
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2));
  async function hash(s){ try { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("gigeka:"+s)); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join(""); } catch(_) { return btoa(unescape(encodeURIComponent(s))); } }
  const demoSession = () => { try { return localStorage.getItem("ge-uid"); } catch(_) { return null; } };
  const demoStats = d => { const o = {}; d.reviews.forEach(r => { (o[r.artist_id] ||= {sum:0,n:0}); o[r.artist_id].sum += r.rating; o[r.artist_id].n++; });
    Object.values(o).forEach(v => v.r = Math.round(v.sum/v.n*10)/10); return o; };

  let me = null;
  const err = m => { const e = new Error(m); e.friendly = true; return e; };

  /* ---------- auth ---------- */
  async function refreshMe(){
    if(live){
      const { data:{ session } } = await sb.auth.getSession();
      if(!session){ me = null; return null; }
      const u = session.user;
      const { data:p } = await sb.from("profiles").select("*").eq("id", u.id).maybeSingle();
      me = { id:u.id, email:u.email, name:p?.name || u.user_metadata?.name || u.email.split("@")[0], role:p?.role || u.user_metadata?.role || "organizer", city:p?.city || u.user_metadata?.city || "" };
    } else {
      const id = demoSession(); const u = id && load().users.find(x => x.id === id);
      me = u ? { id:u.id, email:u.email, name:u.name, role:u.role, city:u.city } : null;
    }
    return me;
  }
  async function signUp({email, password, name, role, city}){
    email = email.trim().toLowerCase();
    if(live){
      const { data, error } = await sb.auth.signUp({ email, password, options:{ data:{ name, role, city }, emailRedirectTo: location.origin + "/login.html#confirmed" } });
      if(error) throw err(error.message.includes("registered") ? "That email already has an account. Log in instead." : error.message);
      await refreshMe();
      return { user: me, needsConfirm: !data.session };
    }
    const d = load();
    if(d.users.some(u => u.email === email)) throw err("That email already has an account. Log in instead.");
    const u = { id:uuid(), email, pw: await hash(password), name, role, city, created_at:new Date().toISOString() };
    d.users.push(u); save(d); localStorage.setItem("ge-uid", u.id);
    await refreshMe(); return { user: me, needsConfirm:false };
  }
  async function signIn({email, password}){
    email = email.trim().toLowerCase();
    if(live){
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if(error) throw err(/confirm/i.test(error.message) ? "Confirm your email first. Check your inbox for the link we sent." : "That email and password don't match. Try again or reset your password.");
      return refreshMe();
    }
    const d = load(); const u = d.users.find(x => x.email === email);
    if(!u || u.pw !== await hash(password)) throw err("That email and password don't match. Try again or reset your password.");
    localStorage.setItem("ge-uid", u.id); return refreshMe();
  }
  async function signOut(){ if(live) await sb.auth.signOut(); else try { localStorage.removeItem("ge-uid"); } catch(_) {} me = null; }
  async function resetPassword(email){
    if(live){ const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: location.origin + "/login.html#recovery" }); if(error) throw err(error.message); return true; }
    return false;
  }
  async function updatePassword(pw){ if(!live) return; const { error } = await sb.auth.updateUser({ password: pw }); if(error) throw err(error.message); }
  async function updateProfile(fields){
    if(!me) throw err("Log in first.");
    if(live){ const { error } = await sb.from("profiles").update(fields).eq("id", me.id); if(error) throw err(error.message); }
    else { const d = load(); Object.assign(d.users.find(u => u.id === me.id), fields); save(d); }
    return refreshMe();
  }

  /* ---------- artists ---------- */
  async function stats(){
    if(!live) return demoStats(load());
    const { data } = await sb.from("artist_ratings").select("*");
    const o = {}; (data||[]).forEach(r => o[r.artist_id] = { r: Math.round(r.avg*10)/10, n: r.n }); return o;
  }
  async function listArtists(){
    let real = [];
    if(live){
      const [{ data, error }, st] = await Promise.all([sb.from("artists").select("*").eq("published", true), stats()]);
      if(error) console.warn(error);
      real = (data||[]).map(r => norm(r, st));
    } else {
      const d = load(), st = demoStats(d);
      real = d.artists.filter(a => a.published).map(r => norm(r, st));
    }
    return [...real, ...samples()];
  }
  async function getArtist(slug){
    const s = samples().find(a => a.id === slug); if(s) return s;
    if(live){
      const { data } = await sb.from("artists").select("*").eq("slug", slug).maybeSingle();
      if(!data) return null; const st = await stats(); return norm(data, st);
    }
    const d = load(); const r = d.artists.find(a => a.slug === slug);
    return r && (r.published || r.user_id === me?.id) ? norm(r, demoStats(d)) : null;
  }
  async function myArtist(){
    if(!me) return null;
    if(live){ const { data } = await sb.from("artists").select("*").eq("user_id", me.id).maybeSingle(); return data ? norm(data, await stats()) : null; }
    const d = load(); const r = d.artists.find(a => a.user_id === me.id); return r ? norm(r, demoStats(d)) : null;
  }
  async function uniqueSlug(name, selfId){
    const base = slugify(name); let slug = base, i = 2;
    const taken = async s => {
      if(samples().some(a => a.id === s)) return true;
      if(live){ const { data } = await sb.from("artists").select("id").eq("slug", s).maybeSingle(); return data && data.id !== selfId; }
      return load().artists.some(a => a.slug === s && a.id !== selfId);
    };
    while(await taken(slug)) slug = `${base}-${i++}`;
    return slug;
  }
  async function saveMyArtist(a){
    if(!me) throw err("Log in first.");
    if(!lister(me.role)) throw err("Only artist, crew and venue accounts can have a public profile.");
    if(sideOf(a.c) !== me.role) throw err("Pick a category that matches your account type.");
    const cur = await myArtist();
    const row = denorm(a);
    if(!cur){ const [bg, accent] = palette[Math.floor(Math.random()*palette.length)]; row.bg ||= bg; row.accent ||= accent; }
    row.slug = cur && cur.n === a.n ? cur.id : await uniqueSlug(a.n, cur?.uid);
    if(live){
      const q = cur ? sb.from("artists").update(row).eq("id", cur.uid) : sb.from("artists").insert({ ...row, user_id: me.id });
      const { error } = await q; if(error) throw err(error.message.includes("slug") ? "That act name is taken. Try adding your city." : error.message);
    } else {
      const d = load();
      if(cur) Object.assign(d.artists.find(x => x.id === cur.uid), row, { updated_at:new Date().toISOString() });
      else d.artists.push({ ...row, id:uuid(), user_id:me.id, verified:false, created_at:new Date().toISOString() });
      save(d);
    }
    return myArtist();
  }
  /* photos and clips: Supabase Storage in live mode; small images are kept inline in demo mode */
  async function upload(file, kind){
    if(!me) throw err("Log in first.");
    const max = kind === "clip" ? 25 : 5;
    if(file.size > max*1024*1024) throw err(`That file is over ${max} MB. Choose a smaller one.`);
    if(live){
      const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g,"");
      const path = `${me.id}/${kind}-${Date.now()}.${ext}`;
      const { error } = await sb.storage.from("media").upload(path, file, { upsert:true, contentType:file.type });
      if(error) throw err(error.message);
      return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
    }
    if(kind === "clip") throw err("Audio and video uploads need the live site. Paste a YouTube or SoundCloud link instead.");
    return shrink(file);
  }
  function shrink(file){
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => { const s = Math.min(1, 1200/Math.max(img.width, img.height)); const c = document.createElement("canvas");
        c.width = img.width*s; c.height = img.height*s; c.getContext("2d").drawImage(img,0,0,c.width,c.height); URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg",.86)); };
      img.onerror = () => rej(err("That file isn't an image we can read. Try a JPG or PNG."));
      img.src = url;
    });
  }

  /* ---------- availability ---------- */
  async function blocked(a){
    if(!a || a.sample) return new Set();
    if(live){
      const [{ data:b }, { data:busy }] = await Promise.all([
        sb.from("blocked_dates").select("day").eq("artist_id", a.uid),
        sb.rpc("busy_days", { a: a.uid })
      ]);
      return new Set([...(b||[]).map(x => x.day), ...(busy||[]).map(x => x.day || x)]);
    }
    const d = load();
    return new Set([...d.blocked.filter(x => x.artist_id === a.uid).map(x => x.day),
      ...d.bookings.filter(x => x.artist_id === a.uid && x.status === "accepted").map(x => x.day)]);
  }
  async function setBlocked(days){
    const a = await myArtist(); if(!a) throw err("Create your artist profile first.");
    days = [...new Set(days)].filter(x => x >= today());
    if(live){
      const { error:e1 } = await sb.from("blocked_dates").delete().eq("artist_id", a.uid).gte("day", today());
      if(e1) throw err(e1.message);
      if(days.length){ const { error } = await sb.from("blocked_dates").insert(days.map(day => ({ artist_id:a.uid, day }))); if(error) throw err(error.message); }
    } else {
      const d = load(); d.blocked = d.blocked.filter(x => x.artist_id !== a.uid || x.day < today()).concat(days.map(day => ({ artist_id:a.uid, day }))); save(d);
    }
  }
  async function myBlocked(){ const a = await myArtist(); if(!a) return new Set();
    if(live){ const { data } = await sb.from("blocked_dates").select("day").eq("artist_id", a.uid); return new Set((data||[]).map(x => x.day)); }
    return new Set(load().blocked.filter(x => x.artist_id === a.uid).map(x => x.day)); }

  /* ---------- bookings ---------- */
  async function requestBooking(a, f){
    if(!me) throw err("Log in or create a free organizer account to send a request.");
    if(lister(me.role)) throw err("You're logged in with a listing account. Use an organizer account to send booking requests.");
    if(a.sample && live) throw err("This is a sample profile, so it can't take bookings. Browse real listings on Discover.");
    if(f.day < today()) throw err("Pick a date from today onwards.");
    const busy = await blocked(a); if(busy.has(f.day)) throw err(`${a.n} isn't available that day. Pick another date.`);
    const row = { artist_id:a.uid || ("sample:"+a.id), artist_name:a.n, artist_slug:a.id, artist_cat:a.c, organizer_name:me.name, event_name:f.event_name, day:f.day, city:f.city, venue:f.venue||"", duration:f.duration||"", package:f.package||"", note:f.note||"", status:"requested",
      event_id:f.event_id||null, slot_id:f.slot_id||null };
    if(live){ const { error } = await sb.from("bookings").insert(row); if(error) throw err(error.message); }
    else { const d = load(); d.bookings.push({ ...row, id:uuid(), organizer_id:me.id, created_at:new Date().toISOString() }); save(d); }
    return true;
  }
  async function myBookings(){
    if(!me) return [];
    if(live){
      let q = sb.from("bookings").select("*, reviews(id)").order("day");
      if(lister(me.role)){ const a = await myArtist(); if(!a) return []; q = q.eq("artist_id", a.uid); }
      else q = q.eq("organizer_id", me.id);
      const { data, error } = await q; if(error) throw err(error.message);
      return (data||[]).map(b => ({ ...b, reviewed: !!(b.reviews && b.reviews.length) }));
    }
    const d = load(); let list;
    if(lister(me.role)){ const a = d.artists.find(x => x.user_id === me.id); list = a ? d.bookings.filter(b => b.artist_id === a.id) : []; }
    else list = d.bookings.filter(b => b.organizer_id === me.id);
    return list.map(b => ({ ...b, reviewed: d.reviews.some(r => r.booking_id === b.id) })).sort((x,y) => x.day.localeCompare(y.day));
  }
  const allowed = { artist:{ requested:["accepted","declined"], accepted:["completed","cancelled"] }, organizer:{ requested:["cancelled"], accepted:["cancelled"] } };
  async function setBookingStatus(id, status){
    if(!me) throw err("Log in first.");
    const side = lister(me.role) ? "artist" : "organizer";
    if(live){
      const { data:b } = await sb.from("bookings").select("status").eq("id", id).single();
      if(!(allowed[side][b?.status]||[]).includes(status)) throw err("That change isn't possible for this booking.");
      const { error } = await sb.from("bookings").update({ status }).eq("id", id); if(error) throw err(error.message); return true;
    }
    const d = load(); const b = d.bookings.find(x => x.id === id);
    if(!b || !(allowed[side][b.status]||[]).includes(status)) throw err("That change isn't possible for this booking.");
    if(status === "accepted" && d.bookings.some(x => x.artist_id === b.artist_id && x.day === b.day && x.status === "accepted")) throw err("You already accepted another booking on that date.");
    b.status = status; save(d); return true;
  }

  /* ---------- reviews ---------- */
  async function reviews(a){
    if(!a || a.sample) return null;
    if(live){ const { data } = await sb.from("reviews").select("*").eq("artist_id", a.uid).order("created_at", { ascending:false }); return data||[]; }
    return load().reviews.filter(r => r.artist_id === a.uid).sort((x,y) => y.created_at.localeCompare(x.created_at));
  }
  async function addReview(b, rating, body){
    if(!me) throw err("Log in first.");
    if(!(b.status === "completed" || (b.status === "accepted" && b.day <= today()))) throw err("You can review an artist once the gig has happened.");
    if(!(rating >= 1 && rating <= 5)) throw err("Pick a star rating.");
    const row = { booking_id:b.id, artist_id:b.artist_id, author_name:me.name, rating, body:(body||"").slice(0,1000) };
    if(live){ const { error } = await sb.from("reviews").insert(row); if(error) throw err(error.code === "23505" ? "You've already reviewed this booking." : error.message); }
    else { const d = load(); if(d.reviews.some(r => r.booking_id === b.id)) throw err("You've already reviewed this booking.");
      d.reviews.push({ ...row, id:uuid(), organizer_id:me.id, created_at:new Date().toISOString() }); save(d); }
    return true;
  }

  /* ---------- organiser events (event builder) ----------
     An event has slots (venue, band, DJ, sound & lights, MC, photo & video...).
     Each booking request can point at an event + slot, so the event shows what's confirmed. */
  const evRow = e => ({ name:(e.name||"").slice(0,120), day:e.day, city:(e.city||"").slice(0,60), type:e.type||"", guests:+e.guests||0, venue:(e.venue||"").slice(0,120), slots:e.slots||[] });
  async function myEvents(){
    if(!me) return [];
    if(live){ const { data, error } = await sb.from("gig_events").select("*").eq("organizer_id", me.id).order("day"); if(error){ console.warn(error); return []; } return data||[]; }
    return load().events.filter(e => e.organizer_id === me.id).sort((x,y) => x.day.localeCompare(y.day));
  }
  async function getEvent(id){ return (await myEvents()).find(e => e.id === id) || null; }
  async function saveEvent(e){
    if(!me) throw err("Log in first.");
    if(lister(me.role)) throw err("Events are planned from organizer accounts.");
    if(!e.name || !e.name.trim()) throw err("Give your event a name.");
    if(!e.day) throw err("Pick the event date.");
    const row = evRow(e);
    if(live){
      const q = e.id ? sb.from("gig_events").update(row).eq("id", e.id).select().single() : sb.from("gig_events").insert({ ...row, organizer_id:me.id }).select().single();
      const { data, error } = await q; if(error) throw err(error.message); return data;
    }
    const d = load(); let ev = e.id && d.events.find(x => x.id === e.id && x.organizer_id === me.id);
    if(ev) Object.assign(ev, row); else { ev = { ...row, id:uuid(), organizer_id:me.id, created_at:new Date().toISOString() }; d.events.push(ev); }
    save(d); return ev;
  }
  async function deleteEvent(id){
    if(!me) throw err("Log in first.");
    if(live){ const { error } = await sb.from("gig_events").delete().eq("id", id); if(error) throw err(error.message); return true; }
    const d = load(); d.events = d.events.filter(e => !(e.id === id && e.organizer_id === me.id)); save(d); return true;
  }

  /* ---------- contact messages ---------- */
  async function sendMessage(m){
    const row = { name:m.name.slice(0,100), email:m.email.slice(0,200), topic:(m.topic||"").slice(0,80), body:m.body.slice(0,3000) };
    if(live){ const { error } = await sb.from("messages").insert(row); if(error) throw err("Couldn't send your message. Try again or email us."); return true; }
    return false;
  }

  const ready = refreshMe().catch(e => { console.warn(e); return null; });
  let recovery = false; const recCbs = [];
  if(live) sb.auth.onAuthStateChange((ev) => { if(ev === "SIGNED_OUT") me = null; if(ev === "PASSWORD_RECOVERY"){ recovery = true; recCbs.splice(0).forEach(f => f()); } });
  const onRecovery = cb => recovery ? cb() : recCbs.push(cb);

  window.GEDB = { mode: live ? "live" : "demo", live, ready, today, user: () => me, refreshMe,
    onRecovery, signUp, signIn, signOut, resetPassword, updatePassword, updateProfile,
    listArtists, getArtist, myArtist, saveMyArtist, upload, sideOf, lister,
    myEvents, getEvent, saveEvent, deleteEvent,
    blocked, setBlocked, myBlocked, requestBooking, myBookings, setBookingStatus, reviews, addReview, sendMessage };
})();
