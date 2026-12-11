/* Attente estimée d'une demande de screening. La tâche cloud « Demandes » passe vers h 06 (quelques minutes de décalage possibles),
   de 8 h à 20 h (heure de Paris), 10 fiches au plus par passage, environ 2 minutes par fiche.
   À ajuster si le rythme de la tâche change. */
window.PEC_ATTENTE = (function(){
  "use strict";
  var fmtP = new Intl.DateTimeFormat("fr-FR",{timeZone:"Europe/Paris",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  var fmtJ = new Intl.DateTimeFormat("fr-FR",{timeZone:"Europe/Paris",day:"2-digit",month:"2-digit"});
  function hm(t){ var o={}; fmtP.formatToParts(new Date(t)).forEach(function(p){o[p.type]=p.value;}); return {h:+o.hour, m:+o.minute}; }
  function passage(t){                       // premier passage de la tâche après l'instant t
    var x = Math.floor(t/60000)*60000 + 60000;
    for(var i=0;i<1500;i++, x+=60000){ var p=hm(x); if(p.m===6 && p.h>=8 && p.h<=20) return x; }
    return x;
  }
  function estimer(demande, rang, maintenant){
    var t = Date.parse(demande); if(isNaN(t)) return null;
    var p = passage(t);
    for(var k=0;k<Math.floor(rang/10);k++) p = passage(p);
    return p + 2*60000*((rang%10)+1);
  }
  function texte(demande, rang){
    var now = Date.now(), fin = estimer(demande, rang, now); if(fin===null) return "";
    var p = hm(fin), h = p.h+" h "+("0"+p.m).slice(-2);
    var jour = fmtJ.format(fin)===fmtJ.format(now) ? "" : " le "+fmtJ.format(fin);
    var reste = Math.round((fin-now)/60000);
    if(reste < -15) return "En retard (attendu"+jour+" vers "+h+") : la tâche automatique a peut-être échoué (voir le bandeau Synchronisation)";
    if(reste <= 2) return "En cours : résultat attendu d'un instant à l'autre";
    var duree = reste<60 ? reste+" min" : Math.floor(reste/60)+" h "+("0"+(reste%60)).slice(-2);
    return "Résultat attendu"+jour+" vers "+h+" (dans environ "+duree+")";
  }
  /* rang = nombre de demandes plus anciennes encore en attente */
  function rang(rows, iso){
    return rows.filter(function(r){ return r.demandeScreening && r.demandeScreening>(r.screeningTraiteLe||"") && r.demandeScreening<iso; }).length;
  }
  function span(iso, r){ return '<span data-attente="'+iso+'" data-rang="'+r+'">'+texte(iso,r)+'</span>'; }
  setInterval(function(){
    Array.prototype.forEach.call(document.querySelectorAll("[data-attente]"),function(e){ e.textContent=texte(e.dataset.attente, +e.dataset.rang); });
  }, 20000);
  return {texte:texte, rang:rang, span:span};
})();
