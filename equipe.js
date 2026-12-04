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
