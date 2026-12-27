/* Wishlist templates: the 9 designs, the layout and the image export.
   Each design in D paints its own background for any height, so it grows with the slots.
   Colors of a design: [background, main, text, tint, accent]. */
const W=1080;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const F={qui:'700 1px Quicksand,sans-serif',par:'400 1px Parisienne,cursive',jos:'600 1px "Josefin Sans",sans-serif',forum:'400 1px Forum,serif',gv:'400 1px "Great Vibes",cursive',gae:'700 1px Gaegu,cursive',pix:'600 1px "Pixelify Sans",sans-serif',cor:'italic 600 1px "Cormorant Garamond",serif',bod:'700 1px "Bodoni Moda",serif',cou:'700 1px "Courier Prime",monospace',cou4:'400 1px "Courier Prime",monospace',fig:'800 1px Figtree,sans-serif',fig4:'400 1px Figtree,sans-serif',ins:'400 1px "Instrument Serif",serif',ita:'400 1px Italiana,serif',cas:'500 1px "Libre Caslon Condensed",serif',mon:'800 1px Montserrat,sans-serif',mon6:'600 1px Montserrat,sans-serif',pet:'400 1px "Petit Formal Script",cursive',pin:'400 1px "Pinyon Script",cursive',pla:'italic 500 1px "Playfair Display",serif'};
const cx=document.createElement('canvas').getContext('2d');
const fit=(s,f,max,size)=>{cx.font=F[f].replace('1px','100px');return Math.min(size,max/(cx.measureText(s).width||1)*100)};
const T=(x,y,s,size,f,fill,a='middle',ex='')=>`<text x="${x}" y="${y}" style='font:${F[f].replace('1px',size.toFixed(1)+'px')}' fill="${fill}" text-anchor="${a}" ${ex}>${esc(s)}</text>`;
const FT=(x,y,s,max,size,f,fill,a,ex)=>T(x,y,s,fit(s,f,max,size),f,fill,a,ex);
const R=(x,y,w,h,f,r=0,ex='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${ex}/>`;
const lines=s=>{const w=s.trim().split(/\s+/);if(w.length<2)return[s];let b=1,m=1e9;for(let i=1;i<w.length;i++){const d=Math.abs(w.slice(0,i).join(' ').length-w.slice(i).join(' ').length);if(d<m){m=d;b=i}}return[w.slice(0,b).join(' '),w.slice(b).join(' ')]};
// ornaments
const flower=(x,y,r,c,m)=>[0,72,144,216,288].map(a=>`<ellipse cx="${x}" cy="${y-r*.58}" rx="${r*.36}" ry="${r*.46}" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`).join('')+`<circle cx="${x}" cy="${y}" r="${r*.2}" fill="${m||c}"/>`;
const pts=(x,y,r,n,k,rot=0)=>`<path d="M${Array.from({length:n*2},(_,i)=>{const a=Math.PI*i/n-Math.PI/2+rot,q=i%2?r*k:r;return(x+q*Math.cos(a)).toFixed(1)+' '+(y+q*Math.sin(a)).toFixed(1)}).join('L')}Z"`;
const star=(x,y,r,c,ex='')=>pts(x,y,r,5,.5,.2)+` fill="${c}" stroke-linejoin="round" ${ex}/>`;
const spark=(x,y,r,c)=>`<path d="M${x} ${y-r}Q${x} ${y} ${x+r} ${y}Q${x} ${y} ${x} ${y+r}Q${x} ${y} ${x-r} ${y}Q${x} ${y} ${x} ${y-r}Z" fill="${c}"/>`;
const heart=(x,y,r,ex)=>`<path transform="translate(${x} ${y}) scale(${r/10})" d="M0 9C-14-1-9-10-4-9-1.500-9 0-6 0-5 0-6 1.500-9 4-9 9-10 14-1 0 9Z" ${ex}/>`;
const sprig=(x,y,s,rot,c,fl)=>`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M0 0C20-80-20-160 10-250" fill="none" stroke="${c}" stroke-width="4"/>${[[-35,1],[-75,-1],[-115,1],[-155,-1],[-195,1]].map(([q,d])=>`<path d="M2 ${q}q${d*20}-45 ${d*62}-40q${-d*12} 42 ${-d*62} 40Z" fill="${c}"/>`).join('')}${fl?flower(10,-265,46,fl,c):''}</g>`;
const bow=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"><path d="M0 0C-30-60-120-70-110-10-105 40-35 30 0 0 30-60 120-70 110-10 105 40 35 30 0 0M0 0C-20 40-60 60-50 110M0 0C20 40 60 60 50 110"/></g>`;

// Each design: colors, grid box, card style, title font for sections and a painter
const D=[
{id:'perfil',av:1,n:'Perfil',tf:'cas',m:h=>['#fff',h.v,'#161616',h.t],C:[['#fff','#ef2f7f','#161616','#fbd3e2'],['#fff','#7447c9','#161616','#ded0f6'],['#fff','#2377c9','#161616','#cfe3f7']],
 head:270,foot:70,x:90,w:900,gap:28,r:18,lab:'left',lf:'fig',ls:36,cf:'fig',cf2:'fig4',al:'l',mk:1,
 p(H,c,s,ph){return R(0,0,W,H,c[0])+(ph?`<clipPath id="${s.u}av"><circle cx="165" cy="150" r="75"/></clipPath><image href="${ph}" x="90" y="75" width="150" height="150" preserveAspectRatio="xMidYMid slice" clip-path="url(#${s.u}av)"/>`:`<circle cx="165" cy="150" r="75" fill="${c[3]}"/>`+heart(165,152,30,`fill="${c[1]}"`))+FT(275,188,s.title,715,150,s.f,s.tc||c[1],'start')}},
{id:'janela',av:1,n:'Janela',tf:'fig',m:h=>[h.bt,h.k,h.k,h.t,h.m],C:[['#dfe0e6','#33343a','#33343a','#c9cbd4','#5d86d6'],['#f8dbe5','#5a2438','#5a2438','#f2bccd','#e35c8b'],['#d9d5ee','#362d5c','#362d5c','#c0b8e2','#7d68c9']],
 head:250,foot:80,x:85,w:910,gap:16,r:5,lab:'left',lf:'fig',ls:28,cf:'fig4',cf2:'fig4',al:'l',mk:2,
 p(H,c,s,ph){return R(0,0,W,H,c[0])+R(0,0,W,46,'#fff',0,'opacity=".6"')+heart(38,24,12,`fill="${c[1]}"`)+T(64,32,'wishlist',22,'fig',c[1],'start')+T(1050,32,s.n+' cards',22,'fig4',c[1],'end')
 +R(34,86,1012,H-126,'#fff',22)+`<path d="M34 158V108a22 22 0 0 1 22-22h968a22 22 0 0 1 22 22v50Z" fill="${c[3]}"/>`+[0,1,2].map(i=>heart(74+i*38,122,12,`fill="${i==1?'#fff':c[4]}"`)).join('')
 +R(560,68,500,124,'#fff',26,`stroke="${c[3]}" stroke-width="3"`)+`<circle cx="626" cy="130" r="40" fill="${c[3]}"/>`+(ph?`<clipPath id="${s.u}av"><circle cx="626" cy="130" r="40"/></clipPath><image href="${ph}" x="586" y="90" width="80" height="80" preserveAspectRatio="xMidYMid slice" clip-path="url(#${s.u}av)"/>`:heart(626,131,18,`fill="${c[4]}"`))+FT(684,124,s.title,350,s.f=='fig'?34:44,s.f,s.tc||c[1],'start')+FT(684,160,s.sub,350,26,'fig4',c[1],'start')}},
{id:'xadrez',n:'Xadrez',tf:'fig',m:h=>[h.bt,h.k,h.v,h.t,'#fff'],C:[['#d5cdea','#5b3c86','#6f5196','#b9a7d6','#fff'],['#ffdce7','#c2336d','#c2336d','#f9b3ca','#fff'],['#d6ecdf','#2c6b4c','#2c6b4c','#aad4bd','#fff']],
 head:440,foot:120,x:135,w:810,gap:18,r:14,lab:'center',lf:'mon',ls:32,cf:'mon6',cf2:'mon6',al:'c',
 p(H,c,s){let q='';const f=(x,r)=>(r*135+34*Math.sin(x/W*6.28)-40).toFixed(1);for(let r=0;r<H/135+1;r++)for(let k=0;k<8;k++)if((r+k)%2){const a=k*135,m=a+67.5,b=a+135;q+=`M${a} ${f(a,r)}L${m} ${f(m,r)}L${b} ${f(b,r)}V${f(b,r+1)}L${m} ${f(m,r+1)}L${a} ${f(a,r+1)}Z`}
 return R(0,0,W,H,c[0])+`<path d="${q}" fill="${c[3]}"/>`+FT(540,190,s.title,860,150,s.f,c[1],'middle',`stroke="${c[1]}" stroke-width="34" stroke-linejoin="round"`)+FT(540,190,s.title,860,150,s.f,s.tc||'#fff')+star(110,90,30,c[1])+star(975,235,36,c[1])
 +R(75,320,930,H-395,'#fff',36)+R(190,280,700,84,c[1],42)+FT(540,336,s.sub.toUpperCase(),500,40,'mon','#fff')+star(240,322,18,c[3])+star(840,322,18,c[3])}},
{id:'arco',n:'Arco',tf:'ita',m:h=>[h.b,h.v,h.v,h.t,h.bt],C:[['#e8ebec','#b2554d','#b2554d','#e5c3bd','#edd6d1'],['#eef0e6','#5f7148','#5f7148','#c5d0b3','#dbe2cd'],['#efe9f3','#775391','#775391','#d3c1e0','#e2d6ea']],
 head:600,foot:110,x:140,w:800,gap:22,r:10,st:1,lab:'center',lf:'ita',ls:42,cf:'ins',cf2:'ins',al:'c',
 p(H,c,s){const l=lines(s.title.toUpperCase());return R(0,0,W,H,c[0])+[[40,560,1.2,8],[110,330,1.15,28],[250,170,1,55]].map(([x,y,k,r])=>sprig(x,y,k,r,c[4],c[3])+`<g transform="translate(1080 0) scale(-1 1)">${sprig(x,y,k,r,c[4],c[3])}</g>`).join('')
 +[0,16].map(d=>`<path d="M${80+d} ${H-46}V560C${80+d} 250 290 ${100+d} 540 ${100+d}S${1000-d} 250 ${1000-d} 560V${H-46}Z" fill="${d?'none':c[0]}" stroke="${c[1]}" stroke-width="${d?1.5:4}"/>`).join('')+R(0,H-46,W,46,c[3])
 +l.map((t,i)=>FT(540,l.length>1?300+i*110:350,t,i||l.length<2?660:520,118,s.f,s.tc||c[1])).join('')+FT(540,l.length>1?500:450,s.sub,560,66,'pin',c[1])}},
{id:'jardim',n:'Jardim',tf:'ita',m:h=>[h.bt,h.k,h.k,h.t],C:[['#d7e1c4','#24571b','#24571b','#bfcfa4'],['#f6dbe0','#8e2947','#8e2947','#ecbfc9'],['#d5e4ef','#1f4a74','#1f4a74','#b4cee1']],
 head:580,foot:140,x:150,w:780,gap:16,r:9,st:1,lab:'center',lf:'ita',ls:38,cf:'ins',cf2:'ins',al:'c',
 p(H,c,s){const y=520,b=H-60,a=60,e=1020,n=42,fr=d=>`M${a+n+d} ${y+d}H${e-n-d}A${n} ${n} 0 0 0 ${e-d} ${y+n+d}V${b-n-d}A${n} ${n} 0 0 0 ${e-n-d} ${b-d}H${a+n+d}A${n} ${n} 0 0 0 ${a+d} ${b-n-d}V${y+n+d}A${n} ${n} 0 0 0 ${a+n+d} ${y+d}Z`;
 return R(0,0,W,H,c[0])+[[60,330,1.2,-12],[210,250,.9,20],[1010,360,1.3,10],[860,240,.9,-22],[20,640,1,5],[1060,700,1,-6]].map(z=>sprig(...z,c[3],c[3])).join('')
 +FT(540,250,s.title,840,140,s.f,s.tc||c[1])+`<path d="M330 312H480M600 312H750" stroke="${c[1]}" stroke-width="3"/>`+flower(540,312,34,c[1],c[0])+FT(540,435,s.sub,800,92,'pin',c[1])
 +`<path d="${fr(0)}" fill="#fff" stroke="${c[1]}" stroke-width="5"/><path d="${fr(13)}" fill="none" stroke="${c[1]}" stroke-width="2"/>`+flower(150,b-75,30,c[3],c[1])+flower(930,y+75,30,c[3],c[1])}},
{id:'costura',n:'Costura',tf:'pin',m:h=>[h.b,h.k,h.k,h.tm,'#fff'],C:[['#fdf8fd','#3b4266','#3b4266','#a5abc4','#fff'],['#fff6f8','#8d2f52','#8d2f52','#efa9bf','#fff'],['#fbf7f0','#5e412a','#5e412a','#cfb394','#fff']],
 head:320,foot:110,x:130,w:820,gap:20,r:12,st:1,lab:'side',lf:'ins',ls:38,cf:'ins',cf2:'ins',al:'c',
 p(H,c,s){const f=R(48,215,984,H-260,c[0],6,`stroke="${c[3]}" stroke-width="42"`)+[36,60].map(d=>R(d,203+(d-36),W-2*d,H-236-2*(d-36),'none',4,`stroke="${c[1]}" stroke-width="3" stroke-dasharray="16 11"`)).join('');
 return R(0,0,W,H,c[0])+FT(500,150,s.title,780,150,s.f,s.tc||c[1])+[[55,60,34],[110,130,18],[1020,70,38],[955,40,18]].map(([x,y,r])=>star(x,y,r,c[0],`stroke="${c[3]}" stroke-width="5"`)).join('')+f+`<g transform="rotate(6 920 215)">${R(780,165,270,90,c[1],6)}${R(790,175,250,70,'none',4,'stroke="#fff" stroke-width="2.500" stroke-dasharray="10 7"')}${FT(915,224,s.sub,220,44,'ins','#fff')}</g>`}},
{id:'chat',av:1,n:'Chat',nw:1,o:0,tf:'fig',m:h=>[h.b,h.k,h.k,h.t,h.v],
 head:250,foot:190,x:70,w:940,gap:18,r:18,lab:'left',lf:'fig',ls:30,cf:'fig',cf2:'fig4',al:'l',mk:3,
 p(H,c,s,ph){return R(0,0,W,H,c[0])+R(0,0,W,190,'#fff')+R(0,188,W,3,c[3])+`<path d="M62 68L36 96 62 124" fill="none" stroke="${c[4]}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="160" cy="96" r="60" fill="${c[3]}"/>`
 +(ph?`<clipPath id="${s.u}av"><circle cx="160" cy="96" r="60"/></clipPath><image href="${ph}" x="100" y="36" width="120" height="120" preserveAspectRatio="xMidYMid slice" clip-path="url(#${s.u}av)"/>`:heart(160,98,25,`fill="${c[4]}"`))
 +FT(250,98,s.title,620,62,s.f,s.tc||c[1],'start')+FT(250,144,s.sub,620,32,'fig4',c[4],'start')+heart(1000,96,25,`fill="none" stroke="${c[4]}" stroke-width="3"`)
 +R(0,H-140,W,140,'#fff')+`<circle cx="90" cy="${H-70}" r="38" fill="${c[3]}"/><path d="M72 ${H-70}H108M90 ${H-88}V${H-52}" stroke="${c[4]}" stroke-width="7" stroke-linecap="round"/>`+R(150,H-110,740,80,c[0],40,`stroke="${c[3]}" stroke-width="3"`)+T(190,H-58,s.n+' photocards',32,'fig4',c[1],'start')+`<circle cx="970" cy="${H-70}" r="42" fill="${c[4]}"/><path d="M970 ${H-50}V${H-90}M952 ${H-74}L970 ${H-92} 988 ${H-74}" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`}},
{id:'player',av:1,n:'Player',nw:1,o:7,tf:'fig',m:h=>[h.t,h.k,h.k,h.bt,h.v],
 head:520,foot:110,x:120,w:840,gap:18,r:14,lab:'left',lf:'fig',ls:30,cf:'fig',cf2:'fig4',al:'l',mk:2,
 p(H,c,s,ph){const y=425;return R(0,0,W,H,c[0])+R(60,60,960,H-120,'#fff',56)+R(120,120,200,200,c[3],28)+(ph?`<clipPath id="${s.u}av">${R(120,120,200,200,'#000',28)}</clipPath><image href="${ph}" x="120" y="120" width="200" height="200" preserveAspectRatio="xMidYMid slice" clip-path="url(#${s.u}av)"/>`:heart(220,223,52,`fill="${c[4]}"`))
 +FT(360,215,s.title,510,86,s.f,s.tc||c[1],'start')+FT(360,270,s.sub,510,40,'fig4',c[4],'start')+heart(930,190,28,`fill="${c[4]}"`)
 +R(360,302,600,10,c[3],5)+R(360,302,260,10,c[4],5)+`<circle cx="620" cy="307" r="15" fill="${c[4]}"/><circle cx="540" cy="${y}" r="52" fill="${c[1]}"/><path d="M526 ${y-24}L564 ${y} 526 ${y+24}Z" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>`
 +[1,-1].map(k=>`<g transform="translate(540 ${y}) scale(${k} 1)" fill="${c[1]}"><path d="M110-24L146 0 110 24ZM150-24H159V24H150Z"/></g>`).join('')+`<path d="M130 ${y}H190M130 ${y-18}H210M130 ${y+18}H170" stroke="${c[4]}" stroke-width="8" stroke-linecap="round"/>`+T(960,y+12,s.n+' cards',34,'fig',c[4],'end')+R(120,502,840,2,c[3])}},
{id:'selo',n:'Selo',nw:1,o:1,tf:'forum',m:h=>[h.t,h.k,h.k,h.bt,h.v],
 head:455,foot:150,x:165,w:750,gap:20,r:4,st:1,lab:'center',lf:'forum',ls:40,cf:'ins',cf2:'ins',al:'c',
 p(H,c,s){const x0=60,y0=60,w=960,h=H-120,nx=20,ny=Math.round(h/48);let q='';for(let i=0;i<=nx;i++)for(const y of[y0,y0+h])q+=`<circle cx="${x0+i*w/nx}" cy="${y}" r="15" fill="${c[0]}"/>`;for(let i=1;i<ny;i++)for(const x of[x0,x0+w])q+=`<circle cx="${x}" cy="${y0+i*h/ny}" r="15" fill="${c[0]}"/>`;
 return R(0,0,W,H,c[0])+R(x0,y0,w,h,'#fff')+q+R(110,110,860,H-220,'none',0,`stroke="${c[4]}" stroke-width="4"`)+R(122,122,836,H-244,'none',0,`stroke="${c[4]}" stroke-width="1.500"`)
 +`<g fill="none" stroke="${c[4]}" stroke-width="4" opacity=".35"><circle cx="850" cy="205" r="76"/><circle cx="850" cy="205" r="56"/>${[-30,-10,10,30].map(d=>`<path d="M560 ${205+d*1.300}q26-20 52 0t52 0 52 0 52 0"/>`).join('')}</g>`+heart(850,207,24,`fill="${c[4]}" opacity=".5"`)
 +FT(165,235,s.sub,380,60,'pin',c[4],'start')+FT(540,392,s.title.toUpperCase(),740,120,s.f,s.tc||c[1])}}
];
const mix=(a,b)=>'#'+[1,3,5].map(i=>Math.round((parseInt(a.substr(i,2),16)+parseInt(b.substr(i,2),16))/2).toString(16).padStart(2,'0')).join('');
const HU=[['Chiclete','#a81a60','#ee5fa0','#f9bfd9','#fef0f6'],['Cereja','#94162b','#dd4f65','#f3bcc4','#fdeef0'],['Pêssego','#97421c','#ea8656','#f9cdb4','#fef2ea'],['Amarelo','#6f5200','#c9961a','#f6dd8c','#fdf7e0'],['Menta','#1f6350','#43a383','#b5e0d0','#ecf8f3'],['Azul-noite','#25306b','#5c6bc0','#bfc7ea','#eef0fb'],['Uva','#55308a','#8f66cc','#d3c0ee','#f4eefb'],['Céu','#1f5688','#4a97d1','#b9daf2','#ecf5fc'],['Café','#5a3a28','#a67c5f','#dcc5b3','#f7f0ea'],['Rosa-antigo','#7b3a4b','#bf7c8d','#e8c6ce','#fbf2f4'],['Preto','#222222','#77777c','#d3d3d6','#f4f4f5']].map(([n,k,m,t,b])=>({n,k,m,t,b,v:mix(k,m),bt:mix(b,t),tm:mix(t,m)}));
for(const d of D){const o=d.o||0,h=[...HU.slice(o),...HU.slice(0,o)];d.N=[...(d.C||[]).map((_,i)=>'Original '+(i+1)),...h.map(q=>q.n)];d.C=[...(d.C||[]),...h.map(d.m)]}
const TF=[['cas','Caslon'],['ita','Italiana'],['forum','Forum'],['ins','Instrument'],['cor','Cormorant'],['fig','Figtree'],['mon','Montserrat'],['qui','Quicksand'],['jos','Josefin'],['par','Parisienne'],['gae','Gaegu'],['pix','Pixel'],['pin','Pinyon'],['gv','Great Vibes']];

/* ---------- layout ---------- */
const MARKS={t:'Tenho',c:'A caminho',p:'Prio'};
const design=b=>D.find(d=>d.id===b.d)||D[0];
const colorsOf=(b,d)=>{const c=[...(d.C[b.col]||d.C[0])];return c};
function layout(d,b,secs,c){
 const side=d.lab=='side'?62:0,gw=d.w-side,cw=Math.min(262,(gw-d.gap*(c-1))/c)*(b.cs||1),ch=cw*1.55,fs=Math.max(14,Math.min(25,cw*.165))*(b.ts||1);
 const n=(b.cap?1:0)+(b.mem?1:0),top=b.era?fs*1.5:0,bot=n?fs*(1.15*n+.45):0,rh=ch+top+bot+d.gap,ls=d.ls*(b.ts||1),lh=side?0:ls*1.75;let h=0,e=0;
 for(const s of secs){const r=Math.ceil(s.slots.length/c);h+=(s.n?lh:0)+r*rh+34;e+=r*c-s.slots.length}
 return{side,gw,cw,ch,fs,top,rh,lh,ls,c,h,e,H:Math.max(1500,d.head+h+d.foot+(b.leg?100:0))}}
function bestLayout(d,b,secs){
 if(b.cols)return layout(d,b,secs,b.cols);
 let r,m=1e9;for(let c=3;c<=10;c++){const l=layout(d,b,secs,c),k=Math.abs(l.H-1750)+Math.max(0,l.H-1920)*2+Math.min(l.e,12)*45;if(k<m){m=k;r=l}}return r}
function clip(s,f,max,size){let z=Math.max(size*.85,fit(s,f,max,size));if(fit(s,f,max,z)<z-.01){let t=s;while(t.length>1&&fit(t+'…',f,max,z)<z-.01)t=t.slice(0,-1);s=t.trimEnd()+'…'}return[s,z]}
const markHeart=(x,y,r,m,c)=>heart(x,y,r,`fill="${m=='t'?c[2]:m=='c'?c[3]:'#fff'}" stroke="${c[2]}" stroke-width="1.8"`);

/* b = wishlist, pi = page, o = {edit, sel, slot(ref) -> {url, era, name, mem, mark}, pic} */
let rid=0;
function render(b,pi,o){
 const d=design(b),c=colorsOf(b,d),u='r'+(++rid),secs=b.pages[pi].secs,L=bestLayout(d,b,secs),H=Math.round(L.H),foot=d.foot+(b.leg?100:0);
 const n=secs.reduce((a,s)=>a+s.slots.length,0),sc=b.sc||null,tc=b.xc||c[2];
 let g=d.p(H,c,{u,n,f:b.tf||d.tf,tc:b.tc||null,title:b.title||' ',sub:b.sub||' '},o.pic),y=d.head+Math.max(0,(H-d.head-foot-L.h)/2);
 secs.forEach((s,si)=>{
  const cnt=s.slots.length,name=s.n,x0=d.x+L.side,rows=Math.ceil(cnt/L.c),gridW=Math.min(cnt,L.c)*(L.cw+d.gap)-d.gap,full=L.c*(L.cw+d.gap)-d.gap,left=d.al=='l',gx=left?x0+Math.max(0,(L.gw-full)/2)*(b.cs&&b.cs<1?1:0):x0,ax=left?gx:x0+(L.gw-gridW)/2;
  if(name){
   if(d.lab=='side'){const my=y+(rows*L.rh-d.gap)/2,z=fit(name,d.lf,Math.max(120,rows*L.rh-20),L.ls);g+=T(0,0,name,z,d.lf,sc||c[2],'middle',`transform="translate(${Math.max(d.x+20,ax-26)} ${my}) rotate(-90)"`)}
   else if(d.mk==3){const z=fit(name,d.lf,d.w-80,L.ls);cx.font=F[d.lf].replace('1px',z+'px');const w=cx.measureText(name).width+56;g+=`<path d="M${d.x} ${y-14}h${w-28}a28 28 0 0 1 0 56h${-w+56}a28 28 0 0 1-28-28Z" fill="${c[4]}"/>`+T(d.x+26,y+25,name,z,d.lf,sc||'#ffffff','start')}
   else if(d.lab=='left')g+=(d.mk==1?spark(d.x+15,y+L.ls*.62,19,c[1]):heart(d.x+8,y+L.ls*.66,9,`fill="${c[4]}"`))+FT(d.x+(d.mk==1?46:28),y+L.ls,name,d.w-60,L.ls,d.lf,sc||(d.mk==1?c[1]:c[2]),'start');
   else g+=FT(x0+L.gw/2,y+L.ls,/mon|ita|forum/.test(d.lf)?name.toUpperCase():name,d.w-30,L.ls,d.lf,sc||c[2]);
   y+=L.lh}
  for(let i=0;i<cnt;i++){
   const r=Math.floor(i/L.c),inRow=Math.min(L.c,cnt-r*L.c),off=left?gx:x0+(L.gw-(inRow*(L.cw+d.gap)-d.gap))/2,x=off+(i%L.c)*(L.cw+d.gap),yy=y+r*L.rh+L.top,a=Math.min(d.r,L.cw*.09),ta=left?'start':'middle',tx=left?x:x+L.cw/2,key=si+'.'+i,v=s.slots[i]&&o.slot(s.slots[i]);
   if(v&&v.url)g+=`<clipPath id="${u}c${si}_${i}">${R(x,yy,L.cw,L.ch,'#000',a)}</clipPath><image href="${esc(v.url)}" x="${x}" y="${yy}" width="${L.cw}" height="${L.ch}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${u}c${si}_${i})"/>`;
   else{g+=R(x,yy,L.cw,L.ch,c[3],a)+R(x,yy,L.cw,L.ch,'#ffffff',a,`opacity="${v?.2:.35}"`);if(o.edit&&!v)g+=`<path d="M${x+L.cw/2} ${yy+L.ch/2-L.cw*.11}v${L.cw*.22}M${x+L.cw*.39} ${yy+L.ch/2}h${L.cw*.22}" stroke="${c[1]}" stroke-width="${L.cw*.035}" stroke-linecap="round" opacity=".55"/>`;else if(!v)g+=heart(x+L.cw/2,yy+L.ch*.5,L.cw*.13,`fill="${c[1]}" opacity=".4"`)}
   if(d.st)g+=R(x,yy,L.cw,L.ch,'none',a,`stroke="${c[2]}" stroke-width="2.5"`);
   if(v){
    const line=(t,yl,f)=>{if(!t)return'';const[q,z]=clip(String(t),f,L.cw,L.fs);return T(tx,yl,q,z,f,tc,ta)};
    if(b.era)g+=line(v.era,yy-L.fs*.45,d.cf2);
    let k=1.2;if(b.mem){g+=line(v.mem,yy+L.ch+L.fs*k,d.cf);k+=1.15}if(b.cap)g+=line(v.name,yy+L.ch+L.fs*k,b.mem?d.cf2:d.cf);
    if(b.leg&&MARKS[v.mark]){const q=L.cw*.14,mx=x+L.cw-q*1.15,my=yy+q*1.15;g+=`<circle cx="${mx}" cy="${my}" r="${q}" fill="#ffffff"/>`+markHeart(mx,my+q*.06,q*.62,v.mark,c)}}
   if(o.edit){if(o.sel==key)g+=R(x-7,yy-7,L.cw+14,L.ch+14,'none',a+7,'stroke="#C93B72" stroke-width="9"')+(v?`<circle cx="${x+L.cw/2}" cy="${yy+L.ch/2}" r="${L.cw*.27}" fill="#C93B72"/><path d="M${x+L.cw*.4} ${yy+L.ch/2-L.cw*.1}l${L.cw*.2} ${L.cw*.2}m0 ${-L.cw*.2}l${-L.cw*.2} ${L.cw*.2}" stroke="#ffffff" stroke-width="${L.cw*.055}" stroke-linecap="round" fill="none"/>`:'');g+=`<rect data-s="${key}" x="${x-d.gap/2}" y="${yy-L.top}" width="${L.cw+d.gap}" height="${L.rh}" fill="transparent"/>`}}
  y+=rows*L.rh+34});
 if(b.leg){const ly=H-d.foot-28,z=32;let w=0;const it=Object.entries(MARKS).map(([k,t])=>{cx.font=F[d.lf].replace('1px',z+'px');const q=cx.measureText(t).width+36;const r=[k,t,w];w+=q+58;return r});w-=58;const sx=540-w/2+22;it.forEach(([k,t,q])=>{g+=markHeart(sx+q,ly-10,22,k,c)+T(sx+q+36,ly,t,z,d.lf,c[2],'start')})}
 return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(b.title)}, ${n} vagas">${g}</svg>`}

/* ---------- image export: draws the same SVG on a canvas (works on iPhone, where SVG images lose fonts and photos) ---------- */
const loadFonts=()=>Promise.all(Object.values(F).map(f=>document.fonts.load(f.replace('1px','20px')).catch(()=>{})));
async function toCanvas(svg){
 await loadFonts();
 const root=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement,[,,w,h]=root.getAttribute('viewBox').split(' ').map(Number),k=Math.min(2,Math.sqrt(16e6/(w*h))),cv=document.createElement('canvas');
 cv.width=Math.round(w*k);cv.height=Math.round(h*k);
 const x=cv.getContext('2d');x.scale(k,k);x.imageSmoothingQuality='high';
 const imgs=new Map();
 await Promise.all([...root.querySelectorAll('image')].map(async e=>{const u=e.getAttribute('href');if(imgs.has(u))return;const im=new Image();imgs.set(u,im);im.src=u;await im.decode().catch(()=>imgs.set(u,null))}));
 const N=(e,a)=>+(e.getAttribute(a)||0);
 const path=e=>{const p=new Path2D();switch(e.tagName){
  case'path':return new Path2D(e.getAttribute('d'));
  case'circle':p.arc(N(e,'cx'),N(e,'cy'),N(e,'r'),0,7);return p;
  case'ellipse':p.ellipse(N(e,'cx'),N(e,'cy'),N(e,'rx'),N(e,'ry'),0,0,7);return p;
  case'rect':{const a=N(e,'x'),b=N(e,'y'),c=N(e,'width'),d=N(e,'height'),r=Math.max(0,Math.min(N(e,'rx'),c/2,d/2));p.moveTo(a+r,b);p.arcTo(a+c,b,a+c,b+d,r);p.arcTo(a+c,b+d,a,b+d,r);p.arcTo(a,b+d,a,b,r);p.arcTo(a,b,a+c,b,r);p.closePath();return p}}};
 const walk=(e,st)=>{
  if(e.nodeType!=1||e.tagName=='clipPath')return;
  const s={...st};for(const a of['fill','stroke','stroke-width','stroke-linecap','stroke-linejoin','stroke-dasharray','paint-order','text-anchor'])if(e.hasAttribute(a))s[a]=e.getAttribute(a);
  x.save();
  for(const[,f,v]of(e.getAttribute('transform')||'').matchAll(/(\w+)\(([^)]*)\)/g)){const q=v.trim().split(/[\s,]+/).map(Number);if(f=='translate')x.translate(q[0],q[1]||0);else if(f=='scale')x.scale(q[0],q[1]??q[0]);else if(f=='rotate'){x.translate(q[1]||0,q[2]||0);x.rotate(q[0]*Math.PI/180);x.translate(-(q[1]||0),-(q[2]||0))}}
  if(e.hasAttribute('opacity'))x.globalAlpha*=+e.getAttribute('opacity');
  const t=e.tagName;
  if(t=='image'){const im=imgs.get(e.getAttribute('href')),id=(e.getAttribute('clip-path')||'').match(/#([^)]+)/);if(id){const q=root.querySelector('#'+id[1]);if(q)x.clip(path(q.firstElementChild))}
   if(im){const a=N(e,'width'),b=N(e,'height'),z=Math.max(a/im.naturalWidth,b/im.naturalHeight),sw=a/z,sh=b/z;x.drawImage(im,(im.naturalWidth-sw)/2,(im.naturalHeight-sh)/2,sw,sh,N(e,'x'),N(e,'y'),a,b)}}
  else if(t=='g'||t=='svg')for(const q of e.children)walk(q,s);
  else{
   x.lineWidth=+(s['stroke-width']||1);x.lineCap=s['stroke-linecap']||'butt';x.lineJoin=s['stroke-linejoin']||'miter';x.setLineDash((s['stroke-dasharray']||'').split(/[\s,]+/).filter(Boolean).map(Number));
   const fl=s.fill??'#000',sk=s.stroke&&s.stroke!='none';let F1,S1;
   if(t=='text'){x.font=e.getAttribute('style').replace(/^font:/,'');x.textAlign={middle:'center',end:'right'}[s['text-anchor']]||'left';const a=[e.textContent,N(e,'x'),N(e,'y')];F1=()=>x.fillText(...a);S1=()=>x.strokeText(...a)}
   else{const p=path(e);if(!p){x.restore();return}F1=()=>x.fill(p);S1=()=>x.stroke(p)}
   const df=()=>{if(fl!='none'&&fl!='transparent'){x.fillStyle=fl;F1()}},ds=()=>{if(sk){x.strokeStyle=s.stroke;S1()}};
   if(s['paint-order']=='stroke'){ds();df()}else{df();ds()}}
  x.restore()};
 x.fillStyle='#fff';x.fillRect(0,0,w,h);walk(root,{});
 return cv}
