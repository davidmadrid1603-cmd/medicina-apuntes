const path=require('path');const M=process.env.HOME+'/.cache/medslides/node_modules/';
const React=require(M+'react'),RDS=require(M+'react-dom/server');
const L={gi:require(M+'react-icons/gi'),fa:require(M+'react-icons/fa6')};
const fs=require('fs');const OUT=process.argv[2];
const C={p:'#7A1F2E',p2:'#4A1220',s:'#D2697A',a:'#E8A33D',ink:'#2A1418',bg:'#FBF4F1',em:'#C62828',soft:'#5C4448'};
function ic(name,x,y,s,fill){const lib=L[name.slice(0,2).toLowerCase()];let m=RDS.renderToStaticMarkup(React.createElement(lib[name],{}));
 m=m.replace(/ (fill|stroke|height|width|style|color|stroke-width)="[^"]*"/g,(a,k)=>m.indexOf(a)<m.indexOf('>')?'':a);
 const head=m.slice(0,m.indexOf('>')).replace(/ (fill|stroke|height|width|style|color|stroke-width)="[^"]*"/g,'');m=head+m.slice(m.indexOf('>'));
 return m.replace('<svg',`<svg x="${x}" y="${y}" width="${s}" height="${s}" fill="${fill}" color="${fill}"`);}
const T=(x,y,txt,o={})=>`<text x="${x}" y="${y}" font-family="Inter, DejaVu Sans, sans-serif" font-size="${o.s||24}" font-weight="${o.w||500}" fill="${o.f||C.ink}" text-anchor="${o.a||'start'}">${txt}</text>`;
const lines=(x,y,arr,o={})=>arr.map((t,i)=>T(x,y+i*(o.lh||((o.s||24)*1.25)),t,o)).join('');
const defs=`<defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.p}"/></marker>
<marker id="arg" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.soft}"/></marker>
<pattern id="stri" width="14" height="10" patternUnits="userSpaceOnUse"><rect width="14" height="10" fill="#F3C9CE"/><rect width="5" height="10" fill="#EBB3BA"/></pattern>
<radialGradient id="cyto" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#FBEFF0"/><stop offset="1" stop-color="#F1CDD3"/></radialGradient>
<linearGradient id="caps" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7E2BC"/><stop offset="1" stop-color="#EBC88E"/></linearGradient></defs>`;
// espiral de la larva
function spiral(cx,cy,sx,sy,turns,r0,r1,rot=0){let d='';const N=260;for(let i=0;i<=N;i++){const th=i/N*turns*2*Math.PI;const r=r0+(r1-r0)*i/N;const x=cx+Math.cos(th+rot)*r*sx,y=cy+Math.sin(th+rot)*r*sy;d+=(i?'L':'M')+x.toFixed(1)+','+y.toFixed(1);}return d;}
function nurse(cx,cy,k=1,opt={}){ // célula nodriza completa, escala k (base: cápsula 460x290)
 const W=230*k,H=145*k;const lemon=`M${cx-W},${cy} C${cx-W*0.72},${cy-H*1.35} ${cx+W*0.72},${cy-H*1.35} ${cx+W},${cy} C${cx+W*0.72},${cy+H*1.35} ${cx-W*0.72},${cy+H*1.35} ${cx-W},${cy} Z`;
 const cell=`M${cx-W*1.12},${cy} C${cx-W*0.8},${cy-H*1.62} ${cx+W*0.8},${cy-H*1.62} ${cx+W*1.12},${cy} C${cx+W*0.8},${cy+H*1.62} ${cx-W*0.8},${cy+H*1.62} ${cx-W*1.12},${cy} Z`;
 let g='';
 // red de capilares alrededor
 let cap='';for(let i=0;i<16;i++){const a=i/16*2*Math.PI;const rx=W*1.2,ry=H*1.45;const x=cx+Math.cos(a)*rx,y=cy+Math.sin(a)*ry;const a2=a+Math.PI/16;const x2=cx+Math.cos(a2)*rx*1.08,y2=cy+Math.sin(a2)*ry*1.12;const a3=a+Math.PI/8;const x3=cx+Math.cos(a3)*rx,y3=cy+Math.sin(a3)*ry;cap+=`M${x.toFixed(1)},${y.toFixed(1)} Q${x2.toFixed(1)},${y2.toFixed(1)} ${x3.toFixed(1)},${y3.toFixed(1)} `;
  const xo=cx+Math.cos(a)*rx*1.25,yo=cy+Math.sin(a)*ry*1.25;cap+=`M${x.toFixed(1)},${y.toFixed(1)} L${xo.toFixed(1)},${yo.toFixed(1)} `;}
 g+=`<path d="${cell}" fill="url(#cyto)" stroke="${C.s}" stroke-width="${3*k}"/>`;
 g+=`<path d="${cap}" fill="none" stroke="#C0392B" stroke-width="${5*k}" stroke-linecap="round" opacity=".85"/>`;
 // núcleos agrandados de la célula nodriza
 for(let i=0;i<10;i++){const a=i/10*2*Math.PI+0.3;const x=cx+Math.cos(a)*W*1.06,y=cy+Math.sin(a)*H*1.26;g+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${10*k}" ry="${7*k}" fill="#6B3A86" transform="rotate(${(a*57.3+90).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;}
 g+=`<path d="${lemon}" fill="url(#caps)" stroke="#B9803A" stroke-width="${7*k}"/>`;
 g+=`<path d="${lemon}" fill="none" stroke="#FFF6E6" stroke-width="${2*k}" transform="translate(${cx} ${cy}) scale(.9) translate(${-cx} ${-cy})"/>`;
 const sp=spiral(cx,cy,1.55,1,2.6,10*k,82*k,0.4);
 g+=`<path d="${sp}" fill="none" stroke="${C.p2}" stroke-width="${22*k}" stroke-linecap="round"/>`;
 g+=`<path d="${sp}" fill="none" stroke="#F4E9DA" stroke-width="${16*k}" stroke-linecap="round"/>`;
 g+=`<path d="${sp}" fill="none" stroke="#D9C3A8" stroke-width="${3*k}" stroke-dasharray="${2*k} ${9*k}"/>`;
 return {g,W,H};
}
function fibers(x0,y0,w,h,n){let g='';const fh=h/n;for(let i=0;i<n;i++)g+=`<rect x="${x0}" y="${y0+i*fh+3}" width="${w}" height="${fh-6}" rx="${(fh-6)/2}" fill="url(#stri)" stroke="#E29AA5" stroke-width="2"/>`;return g;}
function eos(x,y){return `<circle cx="${x}" cy="${y}" r="13" fill="#F6A97A" stroke="#C9683A" stroke-width="2"/><circle cx="${x-4}" cy="${y}" r="5" fill="#6B3A86"/><circle cx="${x+5}" cy="${y+1}" r="5" fill="#6B3A86"/>`;}
const lead=(x1,y1,x2,y2)=>`<path d="M${x1},${y1} L${x2},${y2}" stroke="${C.ink}" stroke-width="2"/><circle cx="${x1}" cy="${y1}" r="5" fill="${C.ink}"/>`;

// 1) Modelo rotulado de la célula nodriza
{const Wd=1100,Hd=700;let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wd} ${Hd}" width="${Wd}" height="${Hd}">${defs}<rect width="${Wd}" height="${Hd}" rx="28" fill="#FFFDFC"/>`;
 s+=`<g>`+fibers(250,60,600,580,7)+`</g>`;
 const n=nurse(550,350,0.95);s+=n.g;
 s+=eos(300,180)+eos(330,520)+eos(790,170)+eos(820,540)+eos(270,400);
 // rótulos izquierda
 s+=lead(470,330,215,120)+lines(20,95,['Larva L1 enrollada','(~1 mm, «spiralis»)'],{w:700,s:24});
 s+=lead(343,350,215,300)+lines(20,290,['Cápsula de','colágeno'],{w:700,s:24});
 s+=lead(268,400,215,470)+lines(20,465,['Eosinófilos','(miositis)'],{w:700,s:24});
 s+=lead(330,520,215,600)+lines(20,600,['Fibra estriada','vecina'],{w:700,s:24});
 // derecha
 s+=lead(760,215,890,110)+lines(900,95,['Red de capilares','nuevos (VEGF)'],{w:700,s:24});
 s+=lead(771,401,890,300)+lines(900,290,['Núcleos','agrandados'],{w:700,s:24});
 s+=lead(690,470,890,470)+lines(900,465,['Fibra','reprogramada:','célula nodriza'],{w:700,s:24});
 s+=T(550,690,'Se forma en ~20 días · la larva vive meses o años · luego se calcifica',{a:'middle',s:22,f:C.soft});
 s+='</svg>';fs.writeFileSync(OUT+'/nodriza.svg',s);}
// 2) Versión de cabecera (sin rótulos, cuadrada)
{let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">${defs}<rect width="800" height="800" fill="#FBEDEE"/>`+fibers(-20,40,840,720,6);
 const n=nurse(400,400,1.25);s+=n.g+eos(130,250)+eos(660,560)+eos(150,600)+'</svg>';fs.writeFileSync(OUT+'/larva-cabecera.svg',s);}
// 3) Triquinoscopía (campo de microscopio)
{let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">${defs}<rect width="600" height="600" fill="#F6E1E4"/>`+fibers(-10,0,620,600,5);
 for(const [x,y,k] of [[180,170,.42],[430,250,.38],[250,420,.4],[470,470,.3]]){s+=`<g>${nurse(x,y,k).g}</g>`;}
 s+='</svg>';fs.writeFileSync(OUT+'/triquinoscopia.svg',s);}
// 4) Ciclo de vida
{const Wd=1100,Hd=760;let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wd} ${Hd}" width="${Wd}" height="${Hd}">${defs}<rect width="${Wd}" height="${Hd}" rx="28" fill="#FFFDFC"/>`;
 // círculo animal
 s+=`<circle cx="210" cy="330" r="150" fill="#FBEDEE" stroke="${C.s}" stroke-width="4" stroke-dasharray="14 10"/>`;
 s+=`<path d="M300,210 A150,150 0 0,1 330,420" fill="none" stroke="${C.p}" stroke-width="5" marker-end="url(#ar)"/><path d="M120,450 A150,150 0 0,1 95,240" fill="none" stroke="${C.p}" stroke-width="5" marker-end="url(#ar)"/>`;
 s+=`<circle cx="210" cy="190" r="62" fill="#fff" stroke="${C.p}" stroke-width="4"/>`+ic('GiPig',165,145,90,C.p);
 s+=`<circle cx="210" cy="470" r="62" fill="#fff" stroke="${C.p}" stroke-width="4"/>`+ic('GiRat',165,425,90,C.p);
 s+=T(210,325,'Carnivorismo',{a:'middle',w:800,s:24,f:C.p})+T(210,355,'cerdo ⇄ rata',{a:'middle',s:22,f:C.soft});
 s+=lines(30,50,['Reservorio: el mismo animal es','hospedero definitivo e intermediario'],{s:22,w:700,f:C.p2});
 s+=`<circle cx="95" cy="640" r="40" fill="#fff" stroke="${C.s}" stroke-width="3"/>`+ic('GiBoar',68,613,54,C.s)+lines(150,628,['Ciclo silvestre:','jabalí, oso, caballo'],{s:22,f:C.soft});
 // carne
 s+=`<path d="M365,330 L420,330" stroke="${C.p}" stroke-width="5" marker-end="url(#ar)"/>`;
 s+=`<circle cx="510" cy="330" r="80" fill="${C.p}"/>`+ic('GiSausage',455,275,110,'#FBF4F1');
 s+=lines(510,450,['Carne cruda o','poco cocida con','larvas L1'],{a:'middle',w:700,s:24});
 s+=`<path d="M595,300 C640,250 650,160 690,140" fill="none" stroke="${C.p}" stroke-width="5" marker-end="url(#ar)"/>`;
 // humano: 4 nodos
 const nodes=[['GiStomach','Estómago · horas','pepsina y HCl liberan larvas'],['GiBowels','Intestino · días 1–7','adultos; las hembras paren larvas'],['GiDrop','Linfa y sangre · sem 1–4','migran por todo el cuerpo'],['GiMuscleUp','Músculo · días 15–20','célula nodriza en fibra estriada']];
 s+=`<rect x="690" y="40" width="390" height="610" rx="24" fill="#FBEDEE"/>`+T(885,80,'EN EL HUMANO',{a:'middle',w:800,s:22,f:C.p});
 nodes.forEach(([icn,t1,t2],i)=>{const y=150+i*140;s+=`<circle cx="750" cy="${y}" r="44" fill="${i==3?C.p2:C.p}"/>`+ic(icn,722,y-28,56,'#FBF4F1');
  s+=T(808,y-6,t1,{w:700,s:22,f:C.p2})+T(808,y+24,t2.length>24?t2.slice(0,t2.lastIndexOf(' ',24)):t2,{s:20,f:C.ink})+(t2.length>24?T(808,y+48,t2.slice(t2.lastIndexOf(' ',24)+1),{s:20,f:C.ink}):'');
  if(i<3)s+=`<path d="M750,${y+48} L750,${y+90}" stroke="${C.p}" stroke-width="5" marker-end="url(#ar)"/>`;});
 // callejón sin salida
 s+=`<path d="M750,600 C750,690 640,700 548,697" fill="none" stroke="${C.soft}" stroke-width="4" stroke-dasharray="10 8"/>`;
 s+=`<g stroke="${C.em}" stroke-width="8" stroke-linecap="round"><path d="M500,682 L530,712"/><path d="M530,682 L500,712"/></g>`;
 s+=lines(488,690,['Callejón sin salida:','nadie se come el músculo humano'],{s:22,w:700,f:C.em,a:'end'});
 s+='</svg>';fs.writeFileSync(OUT+'/ciclo.svg',s);}
// 5) Cuerpo: dónde golpea
{const Wd=1100,Hd=860;let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wd} ${Hd}" width="${Wd}" height="${Hd}">${defs}<rect width="${Wd}" height="${Hd}" rx="28" fill="#FFFDFC"/>`;
 const cx=550,b=C.s;
 s+=`<g fill="#F7DCE0" stroke="${b}" stroke-width="5" stroke-linejoin="round">`+
 `<ellipse cx="${cx}" cy="130" rx="68" ry="82"/>`+
 `<path d="M520,205 L580,205 L585,240 C660,245 700,270 712,330 L760,560 C764,580 736,590 730,570 L680,360 L670,470 L680,800 C682,826 640,828 636,800 L600,540 L560,540 L520,540 L464,800 C460,828 418,826 420,800 L430,470 L420,360 L370,570 C364,590 336,580 340,560 L388,330 C400,270 440,245 515,240 Z"/></g>`;
 // marcadores
 const mk=(x,y,n,c)=>`<circle cx="${x}" cy="${y}" r="20" fill="${c}" stroke="#fff" stroke-width="4"/>`+T(x,y+8,n,{a:'middle',w:800,s:22,f:'#fff'});
 // ojos/edema
 s+=`<ellipse cx="525" cy="125" rx="14" ry="8" fill="#fff" stroke="${C.p2}" stroke-width="3"/><ellipse cx="575" cy="125" rx="14" ry="8" fill="#fff" stroke="${C.p2}" stroke-width="3"/>`;
 s+=`<path d="M508,112 Q525,98 542,112 M558,112 Q575,98 592,112" fill="none" stroke="${C.em}" stroke-width="5"/>`;
 // corazón
 s+=ic('GiHeartOrgan',575,270,70,C.em);
 // cerebro
 s+=ic('GiBrain',525,45,50,C.p2);
 // diafragma
 s+=`<path d="M440,375 Q550,330 660,375" fill="none" stroke="${C.p}" stroke-width="7" stroke-linecap="round"/>`;
 // intestino
 s+=`<path d="M500,430 q25,-20 50,0 t50,0 M500,465 q25,-20 50,0 t50,0 M500,500 q25,-20 50,0 t50,0" fill="none" stroke="${C.a}" stroke-width="8" stroke-linecap="round"/>`;
 // deltoides
 s+=`<path d="M425,262 Q400,280 398,320" fill="none" stroke="${C.p}" stroke-width="12" stroke-linecap="round"/><path d="M675,262 Q700,280 702,320" fill="none" stroke="${C.p}" stroke-width="12" stroke-linecap="round"/>`;
 // maseteros
 s+=`<path d="M497,150 Q500,185 520,200 M603,150 Q600,185 580,200" fill="none" stroke="${C.p}" stroke-width="8" stroke-linecap="round"/>`;
 // uñas
 s+=`<path d="M346,575 l-4,14 M354,577 l-4,14 M746,577 l4,14 M754,575 l4,14" stroke="${C.em}" stroke-width="4"/>`;
 // rótulos izquierda

 const L2=(x1,y1,x2,y2,tx,ty,t1,t2,anchor,col)=>lead(x1,y1,x2,y2)+T(tx,ty,t1,{a:anchor,w:800,s:24,f:col})+lines(tx,ty+30,t2,{a:anchor,s:21,f:C.ink,lh:26});
 s+=L2(530,62,330,60,315,48,'SNC',['encefalitis, convulsiones'],'end',C.em);
 s+=L2(510,112,330,140,315,128,'Edema periorbitario',['quemosis, dolor al','mover los ojos'],'end',C.p);
 s+=L2(500,175,330,250,315,238,'Maseteros',['dolor al masticar'],'end',C.p);
 s+=L2(400,300,330,330,315,318,'Deltoides',['sitio de la biopsia'],'end',C.p);
 s+=L2(348,585,330,600,315,588,'Uñas',['hemorragias','en astilla'],'end',C.em);
 // derecha
 s+=L2(630,300,780,260,795,248,'Corazón',['miocarditis: 1.ª causa','de muerte'],'start',C.em);
 s+=L2(655,372,780,380,795,368,'Diafragma',['disnea'],'start',C.p);
 s+=L2(600,465,780,480,795,468,'Intestino (sem 1)',['diarrea, dolor','abdominal'],'start','#9A6516');
 s+=L2(675,700,780,700,795,688,'Músculos de miembros',['mialgias y debilidad'],'start',C.p);
 s+='</svg>';fs.writeFileSync(OUT+'/cuerpo.svg',s);}
console.log('ok');
// 6) Tétrada en rueda
{const Wd=1100,Hd=640;let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wd} ${Hd}" width="${Wd}" height="${Hd}">${defs}<rect width="${Wd}" height="${Hd}" rx="28" fill="#FFFDFC"/>`;
 const cx=550,cy=320;
 const items=[[380,130,C.em,'FaThermometer','Fiebre',['puede ser alta'],'end',265],[720,130,C.p,'GiMuscleUp','Mialgias',['maseteros,','extraoculares,','diafragma'],'start',835],[380,510,C.s,'FaEye','Edema',['periorbitario,','por vasculitis'],'end',265],[720,510,C.a,'FaVial','Eosinofilia',['> 20 %, pico en','semanas 2–4'],'start',835]];
 for(const [x,y,c] of items) s+=`<path d="M${cx},${cy} L${x},${y}" stroke="${c}" stroke-width="10" stroke-linecap="round" opacity=".35"/>`;
 s+=`<circle cx="${cx}" cy="${cy}" r="150" fill="#FBEDEE" stroke="${C.s}" stroke-width="4" stroke-dasharray="12 10"/>`;
 s+=`<circle cx="${cx}" cy="${cy}" r="118" fill="${C.p2}"/>`+T(cx,cy-18,'LA',{a:'middle',w:800,s:30,f:'#F4C7CF'})+T(cx,cy+26,'TÉTRADA',{a:'middle',w:900,s:40,f:'#FFFFFF'})+T(cx,cy+60,'sem 2–6',{a:'middle',w:600,s:22,f:'#F4C7CF'});
 for(const [x,y,c,icn,t,sub,anc,tx] of items){const dark=c===C.a;s+=`<circle cx="${x}" cy="${y}" r="92" fill="#fff"/><circle cx="${x}" cy="${y}" r="80" fill="${c}"/>`+ic(icn,x-40,y-40,80,dark?C.p2:'#FFFFFF');
  s+=T(tx,y-14,t.toUpperCase(),{a:anc,w:900,s:30,f:dark?'#9A6516':c})+lines(tx,y+18,sub,{a:anc,s:22,f:C.ink,lh:28});}
 s+='</svg>';fs.writeFileSync(OUT+'/tetrada.svg',s);}
// 7) Ventana diagnóstica (semanas 0–8)
{const Wd=1100,Hd=700;let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wd} ${Hd}" width="${Wd}" height="${Hd}">${defs}
<linearGradient id="geo" x1="0" x2="1"><stop offset="0" stop-color="${C.a}" stop-opacity=".35"/><stop offset=".18" stop-color="${C.a}"/><stop offset=".45" stop-color="${C.a}"/><stop offset="1" stop-color="${C.a}" stop-opacity=".45"/></linearGradient>
<linearGradient id="gab" x1="0" x2="1"><stop offset="0" stop-color="${C.s}" stop-opacity=".25"/><stop offset=".35" stop-color="${C.s}"/><stop offset="1" stop-color="${C.s}"/></linearGradient>
<rect width="${Wd}" height="${Hd}" rx="28" fill="#FFFDFC"/>`;
 const X0=330,X1=1060,wk=(X1-X0)/8,X=w=>X0+w*wk;
 // rejilla
 for(let w=0;w<=8;w++){s+=`<path d="M${X(w)},70 L${X(w)},610" stroke="#EAD7DA" stroke-width="2"/>`+T(X(w),645,'Sem '+w,{a:'middle',s:20,w:700,f:C.soft});}
 const rows=[['GRUPO','EL PARÁSITO'],['Fase intestinal',0,1,C.p,'adultos'],['Migración',1,4,C.s,'larvas en sangre'],['Enquistada',3,8,C.p2,'célula nodriza →'],['GRUPO','LO QUE MIDO'],['Eosinofilia',0.7,8,'url(#geo)','pico sem 2–4',C.p2],['Anticuerpos ELISA',2,8,'url(#gab)','aparecen sem 2–5 →'],['Biopsia positiva',2.5,8,C.p2,'larvas visibles →'],['GRUPO','EL TRATAMIENTO'],['Antihelmíntico',0,3.5,C.em,'más eficaz']];
 let y=70;for(const r of rows){
  if(r[0]==='GRUPO'){s+=T(20,y+34,r[1],{w:900,s:20,f:C.s});y+=46;continue;}
  const [lab,a,b,col,txt,tc]=r;s+=T(20,y+34,lab,{w:700,s:24,f:C.ink});
  if(lab==='Anticuerpos ELISA'){s+=`<rect x="${X(2)}" y="${y+8}" width="${X(8)-X(2)}" height="38" rx="19" fill="${C.s}" opacity=".3"/><rect x="${X(5)-19}" y="${y+8}" width="${X(8)-X(5)+19}" height="38" rx="19" fill="${C.s}"/>`+T(X(2)+18,y+34,'sem 2–5',{s:20,w:700,f:C.p2})+T(X(5)+8,y+34,'positivos por meses →',{s:20,w:700,f:'#FFFFFF'});y+=54;continue;}
  s+=`<rect x="${X(a)}" y="${y+8}" width="${X(b)-X(a)}" height="38" rx="19" fill="${col}"/>`;
  if(X(b)-X(a)<txt.length*12+36) s+=T(X(b)+12,y+34,txt,{s:20,w:700,f:C.ink}); else s+=T(X(a)+18,y+34,txt,{s:20,w:700,f:tc||'#FFFFFF'});y+=54;}
 // pico de eosinofilia
 s+=`<rect x="${X(2)}" y="64" width="${X(4)-X(2)}" height="546" fill="${C.a}" opacity=".08"/>`;
 // nota de repetir ELISA
 s+=T(X(5),672,'Si la ELISA sale negativa antes de la semana 3–5, repetir',{a:'middle',s:20,w:600,f:C.em}).replace('y="672"','y="685"');
 s+='</svg>';fs.writeFileSync(OUT+'/ventana.svg',s);}
console.log('ok2');
// 8) Embudo diagnóstico
{const Wd=1100,Hd=790;let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wd} ${Hd}" width="${Wd}" height="${Hd}">${defs}<rect width="${Wd}" height="${Hd}" rx="28" fill="#FFFDFC"/>`;
 const cx=450,top=40,H=104,G=10,W0=860,W1=290,N=6;
 const lv=[['SOSPECHA','brote: varias personas, la misma carne','#F2D3D8',C.p2,'GiSausage'],['CLÍNICA','tétrada: fiebre, mialgias, edema, eosinofilia','#E7AEB8',C.p2,'FaThermometer'],['LABORATORIO','eosinofilia > 20 % · CPK y LDH altas','#C96E80','#FFFFFF','FaVial'],['ELISA-ES · DE ELECCIÓN','si es negativa: repetir después','#AD4760','#FFFFFF','FaMicroscope'],['WESTERN BLOT','confirma la ELISA','#7A1F2E','#FFFFFF','FaCheck'],['BIOPSIA','definitiva','#4A1220','#FFFFFF','GiMuscleUp']];
 const w=k=>W0-(W0-W1)*k/N;
 lv.forEach(([t,sub,fill,tc,icn],i)=>{const y=top+i*(H+G),a=w(i)/2,b=w(i+1)/2;
  s+=`<path d="M${cx-a},${y} L${cx+a},${y} L${cx+b},${y+H} L${cx-b},${y+H} Z" fill="${fill}"/>`;
  s+=T(cx,y+46,t,{a:'middle',w:900,s:26,f:tc})+T(cx,y+78,sub,{a:'middle',w:500,s:21,f:tc});});
 // llaves de clasificación (ECDC)
 const br=(y1,y2,x,lab,sub,col)=>`<path d="M${x},${y1} L${x+16},${y1} L${x+16},${y2} L${x},${y2}" fill="none" stroke="${col}" stroke-width="4"/>`+lines(x+32,(y1+y2)/2-30,lab,{w:900,s:26,f:col,lh:30})+lines(x+32,(y1+y2)/2+40,sub,{s:20,f:C.soft,lh:25});
 s+=br(top,top+3*(H+G)-G,900,['Caso','probable'],['clínica +','vínculo con','el brote'],C.s);
 s+=br(top+3*(H+G),top+6*(H+G)-G,900,['Caso','confirmado'],['serología o','biopsia +','clínica'],C.p2);
 s+=T(cx,Hd-24,'Cada nivel es más específico: de lo que sospecho a lo que confirmo',{a:'middle',s:20,w:600,f:C.soft});
 s+='</svg>';fs.writeFileSync(OUT+'/embudo.svg',s);}
console.log('ok3');
