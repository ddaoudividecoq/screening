/* « Ce qui est reproché » : champ reproches = [{type, statut, date, texte, source}] (voir prompts/12-reproches.md). */
window.PEC_REPROCHES = (function(){
  "use strict";
  var TYPES = {judiciaire:"Judiciaire", violences:"Violences", discrimination:"Propos ou discriminations",
    position:"Prise de position", scene:"Comportement en concert", securite:"Supporters et sécurité", deprogrammation:"Déprogrammation"};
  var STATUTS = {accusation:"Accusation", plainte:"Plainte", enquete:"Enquête", mise_en_examen:"Mise en examen",
    condamnation:"Condamnation", classement:"Classement ou relaxe", polemique:"Polémique médiatique",
    position:"Position exprimée", incident:"Incident rapporté", annulation:"Annulation"};
  function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }
  function liste(r){ return Array.isArray(r.reproches) ? r.reproches.filter(function(x){return x && x.texte;}) : []; }
  function quand(s){
    var p = String(s||"").split("-"); if(!p[0]) return "";
    return (p[2]?p[2]+"/":"") + (p[1]?p[1]+"/":"") + p[0];
  }
  function html(r){
    var l = liste(r); if(!l.length) return "";
    return '<ul class="rep">' + l.map(function(x){
      var url = /^https?:\/\//.test(x.source||"") ? x.source : "";
      return '<li><div class="rep-t"><span class="rep-s s-'+esc(x.statut)+'">'+esc(STATUTS[x.statut]||x.statut||"À préciser")+'</span>'
        + '<span class="rep-y">'+esc([TYPES[x.type]||x.type, quand(x.date)].filter(Boolean).join(" · "))+'</span></div>'
        + '<p>'+esc(x.texte)+(url?' <a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">source ↗</a>':'')+'</p></li>';
    }).join("") + '</ul>';
  }
  function entete(x){ return [STATUTS[x.statut]||x.statut||"À préciser", TYPES[x.type]||x.type, quand(x.date)].filter(Boolean).join("  ·  "); }
  return {liste:liste, html:html, entete:entete};
})();
