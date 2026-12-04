/* Fichier généré par build_web.py à partir du tableau de bord : ne pas modifier ici. */
window.PEC_PDF = function(list, venueName, scopeLabel){
  "use strict";
  var LVL={anticipation:"Anticipation",vigilance:"Vigilance",connaitre:"À connaître",ras:"RAS",a_screener:"À screener"};
  function lvlOf(r){ return {label:LVL[r.niveau]||"RAS"}; }
  function parseD(s){ if(!s) return null; var d=new Date(s+"T12:00:00"); return isNaN(d)?null:d; }
  function days(s){ var d=parseD(s); if(!d) return null; var t=new Date(); t.setHours(12,0,0,0); return Math.round((d-t)/86400000); }
  function isPast(r){ var d=days(r.dateEvent); return d!==null && d<0; }
  function parisNow(){ var o={}; new Intl.DateTimeFormat("fr-FR",{timeZone:"Europe/Paris",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}).formatToParts(new Date()).forEach(function(p){o[p.type]=p.value;}); return {fr:o.day+"/"+o.month+"/"+o.year, hm:o.hour+":"+o.minute}; }
  function rsStats(r){ return String(r.rsStats||"").split("\n").map(function(l){var p=l.split("|");return p.length>=3?{k:p[0].trim(),n:p[1].trim(),u:p.slice(2).join("|").trim()}:null;}).filter(Boolean); }
  function rsLinks(){ return []; }
  function rsPositions(){ return []; }
  function srcList(r){ var s=r.sources||""; if(Array.isArray(s)) s=s.join("\n"); return String(s).split(/[\s,;]+/).filter(function(x){return /^https?:\/\//i.test(x);}); }
  /* générateur PDF minimal (Helvetica, A4) : aucun service externe */
  function buildPdf(list,venueName,scopeLabel){
    var W=595.28,H=841.89,M=42,FOOT=34,CW=W-2*M;
    var ctx=null; try{ctx=document.createElement("canvas").getContext("2d");}catch(e){ctx=null;}
    var MAP={"•":"•","–":"-","—":"-","’":"'","‘":"'","“":"\"","”":"\"","…":"...","→":"->","≈":"~"," ":" "," ":" "," ":" ","œ":"oe","Œ":"OE","€":"EUR"};
    function clean(t){
      t=String(t==null?"":t).replace(/[\u{1F000}-\u{1FFFF}☀-➿️​-‏]/gu,"");
      return t.replace(/[^\x00-\xFF]|[•–—’‘…]/g,function(c){return MAP[c]!==undefined?MAP[c]:"";});
    }
    function tw(t,size,bold){
      if(ctx){ try{ ctx.font=(bold?"bold ":"")+size+"px Helvetica, Arial, Liberation Sans, sans-serif"; var w=ctx.measureText(t).width; if(w>0) return w; }catch(e){} }
      return t.length*size*(bold?0.56:0.52);
    }
    function wrap(t,size,bold,maxW){
      t=clean(t); var out=[], words=t.split(/\s+/).filter(Boolean), cur="";
      words.forEach(function(w){
        while(tw(w,size,bold)>maxW){
          var k=w.length; while(k>1 && tw(w.slice(0,k),size,bold)>maxW) k--;
          if(cur){ out.push(cur); cur=""; }
          out.push(w.slice(0,k)); w=w.slice(k);
        }
        var test=cur?cur+" "+w:w;
        if(tw(test,size,bold)<=maxW) cur=test; else { if(cur) out.push(cur); cur=w; }
      });
      if(cur) out.push(cur);
      return out.length?out:[""];
    }
    function enc(t){
      return clean(t).replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)")
        .replace(/•/g,String.fromCharCode(0x95));
    }
    var COL={anticipation:[.84,.29,.24],vigilance:[.88,.54,.18],connaitre:[.89,.77,.25],ras:[.72,.76,.8],a_screener:[.86,.88,.91]};
    var INK=[.1,.13,.18],GREY=[.4,.44,.5],BLUE=[.1,.3,.7],ACC=({"adidas arena":[.78,.06,.18],"Bataclan":[.42,.12,.76]})[venueName]||[0,0,.89];
    var pages=[], pg=null, y=0;
    function newPage(){ pg={ops:[],links:[]}; pages.push(pg); y=M; }
    function ensure(h){ if(y+h>H-M-FOOT) newPage(); }
    function col(c){ return c[0]+" "+c[1]+" "+c[2]; }
    function text(t,x,baseY,size,bold,c){
      pg.ops.push("BT /"+(bold?"F2":"F1")+" "+size+" Tf "+col(c)+" rg "+x.toFixed(2)+" "+(H-baseY).toFixed(2)+" Td ("+enc(t)+") Tj ET");
    }
    function rect(x,top,w,h,c){ pg.ops.push(col(c)+" rg "+x.toFixed(2)+" "+(H-top-h).toFixed(2)+" "+w.toFixed(2)+" "+h.toFixed(2)+" re f"); }
    function para(str,size,bold,c,x,maxW,lead,bullet){
      var lines=wrap(str,size,bold,maxW-(bullet?11:0));
      lines.forEach(function(l,i){
        ensure(lead);
        if(bullet && i===0) text("•",x,y+size,size,false,c);
        text(l,x+(bullet?11:0),y+size,size,bold,c);
        y+=lead;
      });
    }
    function label(t){ ensure(26); y+=6; text(t,M,y+7,7.5,true,GREY); y+=13; }
    function bullets(str,size){
      String(str||"").split("\n").forEach(function(l,i,a){
        l=l.trim(); if(!l) return;
        var isB=/^[•\-\*]\s*/.test(l);
        para(l.replace(/^[•\-\*]\s*/,""),size,false,INK,M,CW,size+4.2,isB);
      });
    }
    function fdate(s){ var d=parseD(s); return d?d.toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"}):"date à renseigner"; }

    newPage();
    text(venueName,M,y+20,21,true,ACC); y+=28;
    text("Screening programmation - évaluation des risques",M,y+10,10.5,false,GREY); y+=16;
    var pn=parisNow();
    text("Édité le "+pn.fr+" à "+pn.hm+" (heure de Paris)  |  "+scopeLabel,M,y+9,9,false,INK); y+=14;
    rect(M,y+2,CW,1.2,ACC); y+=10;
    para("Document interne, non contradictoire. Un signal n'est ni un fait établi ni un jugement sur l'artiste : il déclenche une vérification et une décision humaine. Les niveaux sont des appréciations à la date de screening indiquée pour chaque ligne.",8.2,false,GREY,M,CW,11,false);
    y+=4;

    list.forEach(function(r){
      var L=lvlOf(r), d=days(r.dateEvent), past=isPast(r);
      ensure(110); y+=4;
      para(r.artiste,13,true,INK,M,CW,16.5,false);
      // pastille de niveau + date
      ensure(20);
      var lw=tw(L.label,8.5,true)+16, cc=COL[r.niveau]||COL.ras, dark=(r.niveau==="connaitre"||r.niveau==="ras"||r.niveau==="a_screener");
      rect(M,y+1,lw,14,cc); text(L.label,M+8,y+11.2,8.5,true,dark?INK:[1,1,1]);
      text(fdate(r.dateEvent)+(d===null?"":(past?"  (événement passé)":(d===0?"  (aujourd'hui)":"  (dans "+d+" jours)"))),M+lw+9,y+11,9,false,GREY);
      y+=20;
      var meta=[[r.genre,r.nationalite].filter(Boolean).join(" / "),r.mobilisation?"Mobilisation : "+r.mobilisation:"",r.statut?"Statut : "+r.statut:"",r.pilote?"Pilote : "+r.pilote:"","Dernier screening : "+fdate(r.dateScreening)].filter(Boolean).join("   ·   ");
      var rp=window.PEC_REPROCHES.liste(r);
      if(rp.length){
        label("CE QUI EST REPROCHÉ");
        rp.forEach(function(x){
          ensure(40); para(window.PEC_REPROCHES.entete(x),8.5,true,GREY,M,CW,12,false); para(x.texte,9.5,false,INK,M,CW,13.7,false);
          if(/^https?:/.test(x.source||"")) wrap(x.source,7.5,false,CW-10).forEach(function(l){
            ensure(10.4); text(l,M+10,y+7.5,7.5,false,BLUE);
            pg.links.push({x1:M+10,x2:M+10+tw(clean(l),7.5,false),top:y,bottom:y+9,url:x.source}); y+=10;
          });
          y+=4;
        });
      }
      label("NATURE DU SIGNAL");
      var sig=String(r.signal||"").split("\n");
      if(!r.signal){ para("Aucun signal retenu à la date du screening.",9.5,false,INK,M,CW,13.7,false); }
      else{
        para(sig[0],10,true,INK,M,CW,14.2,false);
        bullets(sig.slice(1).join("\n"),9.5);
      }
      var pst=rsStats(r), plk=rsLinks(r);
      if(pst.length||r.rs){
        label("PUBLICATIONS SUR LES RÉSEAUX");
        if(pst.length){
          var gap=8, bw=(CW-2*gap)/3, SOFT=[.93,.945,.97];
          for(var i0=0;i0<pst.length;i0+=3){
            var rowS=pst.slice(i0,i0+3), wr=rowS.map(function(x){return wrap(x.u,7.5,false,bw-16);}), ml=Math.max.apply(null,wr.map(function(a){return a.length;}));
            var bh=50+ml*9+6; ensure(bh+6);
            rowS.forEach(function(x,j){
              var bx=M+j*(bw+gap);
              rect(bx,y,bw,bh,SOFT);
              text(x.k.toUpperCase(),bx+8,y+13,6.8,true,GREY);
              text(x.n,bx+8,y+38,22,true,ACC);
              wr[j].forEach(function(l,k2){ text(l,bx+8,y+50+k2*9+2,7.5,false,GREY); });
            });
            y+=bh+gap;
          }
        }
        if(r.rs) para(String(r.rs),9,false,GREY,M,CW,12.5,false);
      }
      var qa2=String(r.rsAnalyse||"").trim(), qp2=rsPositions(r);
      if(qa2||qp2.length){
        label("LECTURE QUALITATIVE DES RÉSEAUX (ÉCHANTILLON, NON VÉRIFIÉE)");
        var qmx=Math.max.apply(null,qp2.map(function(x){return x.n;}).concat([1]));
        qp2.forEach(function(x){
          ensure(13);
          text(x.k,M,y+8,8.5,false,INK);
          rect(M+250,y+2,150,7,[.93,.94,.96]); rect(M+250,y+2,Math.max(2,150*x.n/qmx),7,ACC);
          text(String(x.n),M+408,y+8,8.5,true,INK);
          y+=12;
        });
        if(qa2) bullets(qa2,9);
      }
      if(plk.length){
        label("PUBLICATIONS CITÉES (CONTENUS PUBLICS NON VÉRIFIÉS)");
        plk.forEach(function(x){
          para(x.t,9,false,INK,M,CW,12.5,false);
          wrap(x.u,7.5,false,CW-10).forEach(function(l){
            ensure(10.4); text(l,M+10,y+7.5,7.5,false,BLUE);
            pg.links.push({x1:M+10,x2:M+10+tw(clean(l),7.5,false),top:y,bottom:y+9,url:x.u}); y+=10;
          });
          y+=2;
        });
      }
      var src=srcList(r);
      if(src.length){
        label("SOURCES");
        src.forEach(function(u){
          var lines=wrap(u,7.5,false,CW-10);
          lines.forEach(function(l,i){
            ensure(10.4);
            text(l,M+10,y+7.5,7.5,false,BLUE);
            pg.links.push({x1:M+10,x2:M+10+tw(clean(l),7.5,false),top:y,bottom:y+9,url:u});
            y+=10;
          });
          y+=1.5;
        });
      }
      y+=8; ensure(6); rect(M,y,CW,.6,[.86,.88,.91]); y+=10;
    });

    var N=pages.length, objs=[];
    function add(sx){ objs.push(sx); return objs.length; }
    add(""); add("");
    add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    var kids=[];
    pages.forEach(function(P,i){
      var foot=[];
      foot.push("BT /F1 7.5 Tf "+col(GREY)+" rg "+M+" "+(FOOT-8)+" Td ("+enc("Groupe PEC - Screening programmation - "+venueName+" - édité le "+parisNow().fr)+") Tj ET");
      var pt="Page "+(i+1)+" / "+N;
      foot.push("BT /F1 7.5 Tf "+col(GREY)+" rg "+(W-M-tw(pt,7.5,false)).toFixed(2)+" "+(FOOT-8)+" Td ("+enc(pt)+") Tj ET");
      var content=P.ops.concat(foot).join("\n");
      var cid=add("<< /Length "+content.length+" >>\nstream\n"+content+"\nendstream");
      var aids=P.links.map(function(k){
        var u=k.url.replace(/[^\x21-\x7E]/g,function(c){return encodeURIComponent(c);}).replace(/\\/g,"%5C").replace(/\(/g,"%28").replace(/\)/g,"%29");
        return add("<< /Type /Annot /Subtype /Link /Rect ["+k.x1.toFixed(1)+" "+(H-k.bottom).toFixed(1)+" "+k.x2.toFixed(1)+" "+(H-k.top).toFixed(1)+"] /Border [0 0 0] /A << /S /URI /URI ("+u+") >> >>");
      });
      kids.push(add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents "+cid+" 0 R"+(aids.length?" /Annots ["+aids.map(function(a){return a+" 0 R";}).join(" ")+"]":"")+" >>"));
    });
    objs[0]="<< /Type /Catalog /Pages 2 0 R >>";
    objs[1]="<< /Type /Pages /Kids ["+kids.map(function(k){return k+" 0 R";}).join(" ")+"] /Count "+N+" >>";
    var out="%PDF-1.4\n", offs=[];
    objs.forEach(function(o,i){ offs.push(out.length); out+=(i+1)+" 0 obj\n"+o+"\nendobj\n"; });
    var xr=out.length;
    out+="xref\n0 "+(objs.length+1)+"\n0000000000 65535 f \n"+offs.map(function(o){return ("0000000000"+o).slice(-10)+" 00000 n \n";}).join("");
    out+="trailer\n<< /Size "+(objs.length+1)+" /Root 1 0 R >>\nstartxref\n"+xr+"\n%%EOF";
    var bytes=new Uint8Array(out.length);
    for(var i=0;i<out.length;i++) bytes[i]=out.charCodeAt(i)&255;
    return new Blob([bytes],{type:"application/pdf"});
  }

  return buildPdf(list,venueName,scopeLabel);
};
