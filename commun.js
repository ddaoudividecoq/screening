/* Connexion et base Supabase. Présente à la page la même interface que l'ancien artefact
   (window.claude.use("db" | "user" | "downloads")), pour que le code d'affichage reste identique.
   La clé « anon » est publique par nature : la protection vient des règles de la base (scr_*). */
(function(){
  "use strict";
  var CFG = window.PEC_CFG, DOMAINE = "@groupe-pec.com";
  var ARRIVEE = location.hash + location.search;
  var recuperation = /type=recovery/.test(ARRIVEE), lienPerime = /error_code=otp_expired|error=access_denied/.test(ARRIVEE);
  var sb = window.PEC_SB || window.supabase.createClient(CFG.url, CFG.key);   // PEC_SB : base simulée pour les essais
  var TABLES = {artistes:"scr_artistes", demandes:"scr_demandes", etat:"scr_etat", consignes:"scr_consignes"};
  var moi = {email:"", role:null};
  var pret, resoudre; pret = new Promise(function(r){ resoudre = r; });

  function doc(row){ var d = Object.assign({}, row.data); d.id = row.id; return d; }
  function ok(res){ if(res.error) throw res.error; return res.data; }

  async function tout(table){
    var out = [], from = 0;
    for(;;){
      var rows = ok(await sb.from(table).select("id,data").order("id").range(from, from+999));
      out = out.concat(rows); if(rows.length < 1000) break; from += 1000;
    }
    return out.map(doc);
  }

  var db = {
    collection: function(name){
      var table = TABLES[name];
      return { onSnapshot: function(cb, err){
        var t = null;
        function lire(){ tout(table).then(cb).catch(function(e){ if(err) err(e); }); }
        function bientot(){ clearTimeout(t); t = setTimeout(lire, 400); }
        lire();
        var ch = sb.channel("scr-"+name).on("postgres_changes", {event:"*", schema:"public", table:table}, bientot).subscribe();
        var iv = setInterval(lire, 5*60*1000);   // filet de sécurité si le temps réel décroche
        return function(){ clearInterval(iv); sb.removeChannel(ch); };
      }};
    },
    doc: function(path){
      var p = path.split("/"), table = TABLES[p[0]], id = p[1];
      return {
        set: async function(data){ ok(await sb.from(table).upsert({id:id, data:data})); },
        update: async function(data){ ok(await sb.rpc("scr_patch", {p_table:table, p_id:id, p_patch:data})); },
        delete: async function(){
          var r = ok(await sb.from(table).delete().eq("id", id).select("id"));
          if(!r.length) throw new Error("Suppression refusée");
        }
      };
    }
  };

  window.claude = { use: function(what){
    return pret.then(function(){
      if(what === "db") return db;
      if(what === "user") return {canEdit: function(){ return Promise.resolve(!!moi.role); }};
      return null;                                   // téléchargements : lien direct du navigateur
    });
  }};
  window.PEC = {sb:sb, moi:moi, pret:pret};

  /* ---------- écran de connexion ---------- */
  function el(id){ return document.getElementById(id); }
  function msg(t, cls){ var m = el("gateMsg"); m.textContent = t; m.className = "gate-msg " + (cls||""); }
  function adresse(){
    var e = el("gateEmail").value.trim().toLowerCase();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)){ msg("Saisissez une adresse e-mail valide.", "err"); return null; }
    return e;
  }
  var retour = location.href.split("#")[0];
  /* message d'erreur lisible : dit la vraie cause au lieu de toujours accuser le mot de passe */
  function cause(err){
    var c = String((err && err.code) || ""), m = String((err && err.message) || "");
    if(c === "invalid_credentials" || /invalid login/i.test(m)) return "E-mail ou mot de passe incorrect.";
    if(c === "email_not_confirmed" || /not confirmed/i.test(m)) return "Adresse pas encore confirmée : saisissez le code reçu par e-mail, ou demandez un nouveau code.";
    if(/rate.?limit/i.test(c+m) || /security purposes/i.test(m) || (err && err.status === 429)) return "Trop de demandes d'e-mails ou d'essais : patientez une heure puis réessayez.";
    if(/fetch|network|load failed/i.test(m)) return "Service injoignable : vérifiez la connexion internet, un bloqueur ou le réseau de l'entreprise.";
    return "Connexion impossible : " + (m || c || "erreur inconnue");
  }

  function porte(){
    var g = document.createElement("div"); g.className = "gate"; g.id = "gate";
    g.innerHTML = '<form class="gate-card" id="gateForm"><h1>Screening programmation</h1>'
      + '<p>Accès réservé aux adresses ' + DOMAINE + ' et aux personnes invitées par l\'équipe.</p>'
      + '<label for="gateEmail">Adresse e-mail</label><input id="gateEmail" type="email" autocomplete="username" required>'
      + '<label for="gatePass">Mot de passe</label><input id="gatePass" type="password" autocomplete="current-password">'
      + '<button class="btn primary" type="submit">Se connecter</button>'
      + '<button class="btn" type="button" id="gateLink">Recevoir un code de connexion par e-mail</button>'
      + '<button class="btn" type="button" id="gateNew">Première fois : créer mon compte</button>'
      + '<button class="btn" type="button" id="gateReset">Mot de passe oublié</button>'
      + '<div id="gateCodeBloc" hidden><label for="gateCode">Code reçu par e-mail</label>'
      + '<input id="gateCode" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="Chiffres du code">'
      + '<button class="btn primary" type="button" id="gateCodeOk">Valider le code</button></div>'
      + '<div class="gate-msg" id="gateMsg" role="status"></div></form>';
    document.body.appendChild(g);
    var typeCode = "email", adresseCode = "";
    function attendreCode(e, type){
      typeCode = type; adresseCode = e;
      el("gateCodeBloc").hidden = false; el("gateCode").value = ""; el("gateCode").focus();
    }
    el("gateCodeOk").addEventListener("click", async function(){
      var c = el("gateCode").value.replace(/\D/g, "");
      if(c.length < 6){ msg("Saisissez le code reçu par e-mail (6 chiffres ou plus).", "err"); return; }
      msg("Vérification du code…");
      if(typeCode === "recovery") recuperation = true;
      var r = await sb.auth.verifyOtp({email:adresseCode, token:c, type:typeCode});
      if(r.error && typeCode === "email") r = await sb.auth.verifyOtp({email:adresseCode, token:c, type:"signup"});
      if(r.error){ recuperation = false; msg(/expired|invalid/i.test(String(r.error.message||"")+String(r.error.code||"")) ? "Code incorrect ou expiré : demandez-en un nouveau." : cause(r.error), "err"); }
    });
    el("gateReset").addEventListener("click", async function(){
      var e = adresse(); if(!e) return;
      msg("Envoi de l'e-mail…");
      var r = await sb.auth.resetPasswordForEmail(e, {redirectTo:retour});
      if(!r.error) attendreCode(e, "recovery");
      msg(r.error ? cause(r.error) : "E-mail envoyé : saisissez le code reçu (ou ouvrez le lien s'il y en a un) pour choisir un nouveau mot de passe.", r.error ? "err" : "ok");
    });
    if(lienPerime) msg("Ce lien a expiré ou a déjà servi : demandez-en un nouveau.", "err");
    el("gateForm").addEventListener("submit", async function(ev){
      ev.preventDefault(); var e = adresse(); if(!e) return;
      msg("Connexion…");
      var r = await sb.auth.signInWithPassword({email:e, password:el("gatePass").value});
      if(r.error) msg(cause(r.error), "err");
    });
    el("gateLink").addEventListener("click", async function(){
      var e = adresse(); if(!e) return;
      msg("Envoi du code…");
      var r = await sb.auth.signInWithOtp({email:e, options:{emailRedirectTo:retour}});
      if(!r.error) attendreCode(e, "email");
      msg(r.error ? cause(r.error) : "E-mail envoyé : saisissez le code reçu (ou ouvrez le lien s'il y en a un).", r.error ? "err" : "ok");
    });
    el("gateNew").addEventListener("click", async function(){
      var e = adresse(); if(!e) return;
      if(el("gatePass").value.length < 8){ msg("Choisissez un mot de passe d'au moins 8 caractères.", "err"); return; }
      var r = await sb.auth.signUp({email:e, password:el("gatePass").value, options:{emailRedirectTo:retour}});
      if(r.error) msg(cause(r.error), "err");
      else if(!r.data.session){ attendreCode(e, "signup"); msg("Compte créé : saisissez le code reçu par e-mail (ou ouvrez le lien) pour le confirmer.", "ok"); }
    });
  }

  /* arrivée par le lien « mot de passe oublié » : choisir le nouveau mot de passe avant d'entrer */
  function nouveauMotDePasse(session){
    if(el("gateNouveau")) return;
    if(el("gate")) el("gate").remove();
    var g = document.createElement("div"); g.className = "gate"; g.id = "gate";
    g.innerHTML = '<form class="gate-card" id="gateNouveau"><h1>Nouveau mot de passe</h1>'
      + '<p>8 caractères au moins. Il vaudra pour tous les outils du groupe qui utilisent ce compte.</p>'
      + '<label for="gateP1">Nouveau mot de passe</label><input id="gateP1" type="password" autocomplete="new-password" minlength="8" required>'
      + '<label for="gateP2">Le même, une seconde fois</label><input id="gateP2" type="password" autocomplete="new-password" minlength="8" required>'
      + '<button class="btn primary" type="submit">Enregistrer</button>'
      + '<div class="gate-msg" id="gateMsg" role="status"></div></form>';
    document.body.appendChild(g);
    el("gateNouveau").addEventListener("submit", async function(ev){
      ev.preventDefault();
      if(el("gateP1").value !== el("gateP2").value){ msg("Les deux saisies sont différentes.", "err"); return; }
      msg("Enregistrement…");
      var r = await sb.auth.updateUser({password:el("gateP1").value});
      if(r.error){ msg(cause(r.error), "err"); return; }
      recuperation = false; el("gate").remove(); entrer(session);
    });
  }

  var entre = false;
  async function entrer(session){
    if(entre) return;
    if(recuperation && session){ nouveauMotDePasse(session); return; }
    var email = session && session.user && (session.user.email||"").toLowerCase();
    if(!email){ if(!el("gate")) porte(); return; }
    /* adresse extérieure au groupe : accès seulement si un éditeur l'a invitée (la base répond alors aux lectures) */
    if(!email.endsWith(DOMAINE)){
      var acces = false;
      try{ var t = await sb.from("scr_artistes").select("id").limit(1); acces = !t.error && t.data && t.data.length > 0; }catch(e){}
      if(!acces){
        await sb.auth.signOut();
        if(!el("gate")) porte();
        msg("Cette adresse n'a pas accès. Demandez à un éditeur de l'équipe PEC de vous inviter, puis reconnectez-vous.", "err");
        return;
      }
      moi.invite = true;
    }
    entre = true; moi.email = email;
    try{
      var r = ok(await sb.from("scr_equipe").select("role").eq("email", email));
      moi.role = r.length ? r[0].role : null;
    }catch(e){ moi.role = null; }
    if(el("gate")) el("gate").remove();
    var barre = el("compte");
    if(barre){
      barre.hidden = false;
      el("compteNom").textContent = email + (moi.role ? " · " + (moi.role === "gestionnaire" ? "gestionnaire" : "éditeur") : moi.invite ? " · invité (consultation)" : " · consultation");
      el("compteSortir").addEventListener("click", async function(){ await sb.auth.signOut(); location.reload(); });
    }
    resoudre(moi);
  }

  document.addEventListener("DOMContentLoaded", function(){
    sb.auth.getSession().then(function(r){ entrer(r.data.session); });
    sb.auth.onAuthStateChange(function(e, s){ if(e === "PASSWORD_RECOVERY") recuperation = true; if(s) setTimeout(function(){ entrer(s); }, 0); });
  });
})();
