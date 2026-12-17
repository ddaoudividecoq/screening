/* Tableau de bord : gestion de l'équipe (gestionnaires seulement). La base applique les mêmes droits. */
window.PEC.pret.then(function(moi){
  "use strict";
  var sb = window.PEC.sb;
  if(!moi.role){
    var n = document.createElement("p"); n.className = "avis";
    n.innerHTML = 'Vous êtes en consultation : votre adresse n\'est pas dans la liste des éditeurs. <a href="index.html">Ouvrir la page de consultation</a>';
    document.querySelector("header.masthead").after(n);
    return;
  }
  /* Invités extérieurs au groupe : tout éditeur ou gestionnaire peut en ajouter ; ils consultent seulement la page de consultation. */
  (function(){
    var bi = document.getElementById("btnInvites"), mi = document.getElementById("invModal");
    if(!bi || !mi) return;
    bi.hidden = false;
    function g(i){ return document.getElementById(i); }
    function say(t){ g("invMsg").textContent = t || ""; }
    async function liste(){
      var r = await sb.from("scr_invites").select("email,ajoute_par").order("email");
      if(r.error){ say("Lecture impossible : la base n'est peut-être pas encore à jour (script du 17/12)."); return; }
      g("invList").textContent = "";
      if(!r.data.length){ var v = document.createElement("li"); v.textContent = "Aucun invité pour l'instant."; g("invList").append(v); }
      r.data.forEach(function(p){
        var li = document.createElement("li"), s = document.createElement("span"), x = document.createElement("button");
        s.textContent = p.email; x.type = "button"; x.className = "btn"; x.textContent = "Retirer"; li.append(s, x);
        x.addEventListener("click", async function(){
          if(!confirm("Retirer l'accès de " + p.email + " ?")) return;
          var d = await sb.from("scr_invites").delete().eq("email", p.email);
          say(d.error ? "Retrait refusé." : p.email + " : accès retiré."); liste();
        });
        g("invList").append(li);
      });
    }
    bi.addEventListener("click", function(){ mi.classList.add("on"); say(""); liste(); });
    g("invClose").addEventListener("click", function(){ mi.classList.remove("on"); });
    g("invForm").addEventListener("submit", async function(ev){
      ev.preventDefault();
      var e = g("invEmail").value.trim().toLowerCase();
      if(e.endsWith("@groupe-pec.com")){ say("Cette adresse est déjà du groupe : pas besoin d'invitation."); return; }
      var r = await sb.from("scr_invites").insert({email:e, ajoute_par:moi.email});
      say(r.error ? (r.error.code === "23505" ? "Déjà invitée." : "Ajout refusé.") : e + " peut maintenant consulter la page.");
      if(!r.error){ g("invEmail").value = ""; liste(); }
    });
  })();
  if(moi.role !== "gestionnaire") return;
  var b = document.getElementById("btnEquipe"); b.hidden = false;
  var m = document.getElementById("equipeModal");
  function $(i){ return document.getElementById(i); }
  function dire(t){ $("eqMsg").textContent = t || ""; }
  async function lister(){
    var r = await sb.from("scr_equipe").select("email,role").order("role").order("email");
    if(r.error){ dire("Lecture impossible."); return; }
    $("eqList").textContent = "";
    r.data.forEach(function(p){
      var li = document.createElement("li"), s = document.createElement("span"), r2 = document.createElement("em");
      s.textContent = p.email; r2.textContent = p.role === "gestionnaire" ? "gestionnaire" : "éditeur"; li.append(s, r2);
      if(p.role === "editeur"){
        var x = document.createElement("button"); x.type = "button"; x.className = "btn"; x.textContent = "Retirer";
        x.addEventListener("click", async function(){
          if(!confirm("Retirer " + p.email + " des éditeurs ?")) return;
          var d = await sb.from("scr_equipe").delete().eq("email", p.email);
          dire(d.error ? "Retrait refusé." : p.email + " retiré."); lister();
        });
        li.append(x);
      }
      $("eqList").append(li);
    });
  }
  b.addEventListener("click", function(){ m.classList.add("on"); dire(""); lister(); });
  $("eqClose").addEventListener("click", function(){ m.classList.remove("on"); });
  $("eqForm").addEventListener("submit", async function(ev){
    ev.preventDefault();
    var e = $("eqEmail").value.trim().toLowerCase();
    if(!e.endsWith("@groupe-pec.com")){ dire("Adresse @groupe-pec.com uniquement."); return; }
    var r = await sb.from("scr_equipe").insert({email:e, role:"editeur", ajoute_par:moi.email});
    dire(r.error ? (r.error.code === "23505" ? "Déjà dans la liste." : "Ajout refusé.") : e + " ajouté comme éditeur.");
    if(!r.error){ $("eqEmail").value = ""; lister(); }
  });
});
