// Existing GitHub Pages data feed and embedded fallback share one schema.
function startDashboard(feed) {
const columns=['trade_date','vix7','vix14','vix30','close_0050','vix7_minus_14','vix7_minus_30','fvol_7_14','fvol_14_30','vix7_mode','vix14_mode','vix30_mode','vix7_span','vix14_span','vix30_span','quality_7_14','quality_14_30','source'];
const minus=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)?a-b:null;
const raw={columns,data:feed.d.map((d,i)=>[d,feed.v7[i],feed.v14[i],feed.v30[i],feed.px[i],
 minus(feed.v7[i],feed.v14[i]),minus(feed.v7[i],feed.v30[i]),feed.f7[i],feed.f14[i],
 feed.m7[i],feed.m14[i],feed.m30[i],feed.s7[i],feed.s14[i],feed.s30[i],feed.q7[i],feed.q14[i],feed.source[i]])};
const $=id=>document.getElementById(id), D=raw.data,N=D.length,ok=Number.isFinite,last=N-1;
const colors=['var(--c0)','var(--c1)','var(--c2)','var(--c3)'],days=[7,14,30],names=['VIX 7 天','VIX 14 天','VIX 30 天','0050 收盤'];
const fmt=(v,n=2,s=false)=>!ok(v)?'—':(s&&v>0?'+':'')+v.toFixed(n);
const diff=(a,b)=>ok(a)&&ok(b)?a-b:null,rate=(a,b)=>ok(a)&&b>0?100*(a/b-1):null;
const pct=(x,n=1)=>ok(x)?fmt(x,n)+'%':'—',move=x=>ok(x)?'<span class="'+(x>0?'up':x<0?'down':'mute')+'">'+(x>0?'▲ ':x<0?'▼ ':'')+fmt(Math.abs(x))+'</span>':'—';
const range=(a,b)=>Array.from({length:Math.max(0,b-a+1)},(_,j)=>j+a),mode={exact:'直接',interp:'內插',extrap:'外插',no_bracket:'無合適天期',no_data:'缺值',bad_variance:'無效變異數'};
const path=(d,c,w=2,extra='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linecap="round" stroke-linejoin="round" '+extra+'/>';
const txt=(x,y,s,a='start',more='')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+a+'" '+more+'>'+s+'</text>';
const dot=(x,y,c,r=3)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="var(--panel)" stroke-width="1.6"/>';
const grad=(id,c,o)=>'<defs><linearGradient id="'+id+'" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="'+c+'" stop-opacity="'+o+'"/><stop offset="100%" stop-color="'+c+'" stop-opacity="0"/></linearGradient></defs>';
const svg=(w,h,content,title)=>'<svg role="img" aria-label="'+title+'" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" width="100%" height="100%">'+content+'</svg>';
const table=(header,rows)=>'<table><thead><tr>'+header.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
let idx=last,start=0,period=60,spread=5,px=0,view='home',page=0,visible=[1,1,1],charts=[],filtered=[];
$('date').min=D[0][0];$('date').max=D[last][0];$('asof').textContent='日盤收盤　'+D[last][0].replaceAll('-','.');
$('foot').textContent=D[0][0]+' — '+D[last][0]+'　·　'+N.toLocaleString()+' 個交易日';
$('year').innerHTML='<option value="">全部年度</option>'+[...new Set(D.map(r=>r[0].slice(0,4)))].reverse().map(y=>'<option>'+y+'</option>').join('');
function stat(k,n){
 const values=D.slice(Math.max(0,idx-n+1),idx+1).map(r=>r[k]).filter(ok).sort((a,b)=>a-b);
 const x=D[idx][k],len=values.length;
 if(idx+1<n||!len)return {};
 const mean=values.reduce((a,b)=>a+b,0)/len,sd=Math.sqrt(values.reduce((s,x)=>s+(x-mean)**2,0)/(len-1));
 return {median:(values[Math.floor((len-1)/2)]+values[Math.floor(len/2)])/2,rank:ok(x)?100*values.filter(v=>v<=x).length/len:null,z:ok(x)&&sd>0?(x-mean)/sd:null}
}
function trace(vals,X,Y,c,id,bottom,width,opacity){
 let cur=[],runs=[],bridges='',lastPoint=null;
 vals.forEach((v,i)=>{
  if(!ok(v)){if(cur.length)runs.push(cur);cur=[];return}
  const x=+X(i).toFixed(2),y=+Y(v).toFixed(2);
  if(!cur.length&&lastPoint&&i-lastPoint.i<=6)bridges+=path('M'+lastPoint.xy+' L'+x+','+y,c,1.5,'stroke-dasharray="4 4" opacity=".68"');
  lastPoint={xy:x+','+y,i};cur.push([x,y])
 });
 if(cur.length)runs.push(cur);
 let fill=opacity?grad(id,c,opacity):'',strokes=bridges;
 for(const run of runs){
   if(run.length===1){strokes+=dot(...run[0],c,2.6);continue}
   const p='M'+run.join(' L');
   if(opacity)fill+='<path d="'+p+' L'+run.at(-1)[0]+','+bottom+' L'+run[0][0]+','+bottom+' Z" fill="url(#'+id+')"/>';
   strokes+=path(p,c,width)
 }
 return fill+strokes
}
function metrics(){
 const a=D[idx],old=D[idx-1]||[];
 $('metrics').innerHTML=names.map((name,j)=>{
  const k=j+1,c=colors[j],val=a[k],delta=j===3?rate(val,old[k]):diff(val,old[k]);
  const v=D.slice(Math.max(0,idx-20),idx+1).map(r=>r[k]),z=v.filter(ok);
  const lo=Math.min(...z),hi=Math.max(...z),x=i=>3+i*114/Math.max(v.length-1,1),y=s=>52-44*(s-lo)/(hi-lo||1);
  let spar=trace(v,x,y,c,'spark'+j,62,1.8,.28);
  if(ok(val))spar+=dot(x(v.length-1),y(val),c,3);
  const rank=stat(k,252).rank;
  return '<article style="--tone:'+c+'" class="metric"><div class="line1"><i class="dash"></i>'+name+'</div><div class="value">'+fmt(val)+'<span class="unit">'+(j===3?'元':'%')+'</span></div><div class="change">'+(j===3?move(delta).replace('</span>','%</span>'):move(delta))+'<span class="minor">較前日</span></div><div class="spark">'+svg(120,64,spar,name+' 近 21 日')+'</div><div class="metricFoot"><span>252 日百分位</span><div class="meter"><div style="width:'+(rank||0)+'%"></div></div><b>'+pct(rank,0)+'</b></div></article>'
 }).join('');
}
function term(){
 const a=D[idx],v=a.slice(1,4),[x,y,z]=v,back=+$('compare').value;
 const cmp=days.map((n,j)=>back===252?stat(j+1,252).median:(D[idx-back]||[])[j+1]);
 const shape=!v.every(ok)?'資料不足':x===z&&y===x?'持平':x<=y&&y<=z?'正價差 ↗':x>=y&&y>=z?'倒掛 ↘':y>Math.max(x,z)?'中段偏高':'中段偏低';
 $('shape').textContent=shape;$('shape').style.setProperty('--tone',shape.includes('倒掛')?'var(--red)':shape.includes('正價差')?colors[0]:colors[2]);
 const w=$('curve').clientWidth,h=$('curve').clientHeight,l=35,r=w-27,b=h-28,t=30;
 const all=[...v,...cmp].filter(ok),min=Math.min(...all),max=Math.max(...all),pad=Math.max(.65,(max-min)*.14),lo=min-pad,hi=max+pad;
 const X=i=>l+(r-l)*(days[i]-7)/23,Y=n=>b-(b-t)*(n-lo)/(hi-lo);
 let chart='';
 days.forEach((n,i)=>{chart+=path('M'+X(i)+' '+(t-7)+'V'+b,'var(--line)',1,'stroke-dasharray="2 5"')+txt(X(i),h-6,n+' 天','middle')});
 for(let j=0;j<=2;j++){
  const yy=t+j*(b-t)/2;chart+=path('M'+l+' '+yy+'H'+r,'var(--line)',1)+txt(l-8,yy+4,fmt(hi-(hi-lo)*j/2,1),'end')
 }
 if(v.every(ok))chart+=grad('fillcurve',colors[0],.2)+'<path fill="url(#fillcurve)" d="M'+l+' '+b+v.map((n,j)=>' L'+X(j)+' '+Y(n)).join('')+' L'+r+' '+b+'Z"/>';
 [cmp,v].forEach((vv,s)=>{
  const col=s?colors[0]:'var(--mut)';
  vv.forEach((n,i)=>{if(ok(n)&&i&&ok(vv[i-1]))chart+=path('M'+X(i-1)+' '+Y(vv[i-1])+'L'+X(i)+' '+Y(n),col,s?2.5:1.5,s?'':'stroke-dasharray="5 5"')});
  vv.forEach((n,i)=>{if(ok(n))chart+=dot(X(i),Y(n),col,s?4.6:3)})
 });
 v.forEach((n,i)=>{if(ok(n)){let yy=Y(n)-12;if(ok(cmp[i])&&cmp[i]>n&&Y(n)-Y(cmp[i])<21&&Y(n)<b-18)yy=Y(n)+19;
 chart+=txt(X(i),yy,fmt(n),i===0?'start':'middle','style="fill:var(--text);font-weight:600;font-size:12px;paint-order:stroke;stroke:var(--panel);stroke-width:4"')}});
 $('curve').innerHTML=svg(w,h,chart,'觀察日與對照期限曲線')+'<div class="tip" hidden></div>';
 const tip=$('curve').lastElementChild;
 $('curve').onpointermove=e=>{const ax=e.clientX-$('curve').getBoundingClientRect().left,j=[0,1,2].sort((p,q)=>Math.abs(X(p)-ax)-Math.abs(X(q)-ax))[0];tip.innerHTML='<strong>'+days[j]+' 天</strong><br>觀察日　'+fmt(v[j])+'<br>對照值　'+fmt(cmp[j])+'<br>差額　　'+fmt(diff(v[j],cmp[j]),2,true);tip.hidden=false;tip.style.left=(ax>w/2?0:w-tip.offsetWidth)+'px';tip.style.top='10px'};
 $('curve').onpointerleave=()=>tip.hidden=true;
 const f=[x,a[7],a[8]],terms=['1–7 天','8–14 天','15–30 天'];
 $('terms').innerHTML=terms.map((m,j)=>'<div class="term '+(f.every(ok)&&f[j]===Math.max(...f)?'hot':'')+'">'+m+'<b>'+fmt(f[j])+'</b></div>').join('');
 const q={ok:'',shared:'共用內插端點',missing:'缺少天期',extrap:'含外插',invalid:'無效變異數',wide:'內插跨度較大'};
 $('quality').textContent=[a[15],a[16]].map((s,k)=>q[s]?terms[k+1]+' '+q[s]:'').filter(Boolean).join(' · ')||'各分段由相鄰天期的總變異數推算';
}
function drawPlot(id,series,bar=false){
 const el=$(id),w=el.clientWidth,h=el.clientHeight,large=id==='mainPlot',L=w>490?41:35,R=w-12,T=14,B=h-27,n=idx-start+1;
 const vals=series.flatMap(s=>s.v.filter(ok));
 el.onpointermove=el.onpointerleave=el.onclick=null; if(!vals.length){el.innerHTML='<div class="small" style="padding:45px 0">這段期間沒有可用數值</div>';return}
 const min=Math.min(...vals,bar?0:Infinity),max=Math.max(...vals,bar?0:-Infinity);
 const rawStep=(max-min||1)/(large?5:3.5),power=10**Math.floor(Math.log10(rawStep)),step=power*[1,1.5,2,2.5,3,4,5,6,8,10].find(x=>x>=rawStep/power);
 let lo=Math.floor(min/step)*step,hi=Math.ceil(max/step)*step;
 if(hi===lo){lo-=step;hi+=step}
 const pad=bar?Math.min(9,(R-L)/(2*n)):0;
 const X=i=>n===1?(L+R)/2:L+pad+(R-L-2*pad)*i/(n-1),Y=v=>B-(v-lo)*(B-T)/(hi-lo);
 let s='';
 const digits=step<.1?3:step<1?2:step%1!==0?1:0;
 for(let v=lo;v<=hi+step*.01;v+=step)s+=path('M'+L+' '+Y(v)+'H'+R,bar&&Math.abs(v)<1e-6?'var(--mut)':'var(--line)',1,bar?'':'stroke-dasharray="2 4"')+txt(L-9,Y(v)+4,fmt(Math.abs(v)<1e-7?0:v,digits),'end');
 const nx=Math.min(n,Math.max(2,Math.floor((R-L)/(n>250?92:78))+1));
 for(let j=0;j<nx;j++){
  const i=Math.round(j*(n-1)/Math.max(1,nx-1)),date=D[start+i][0];
  s+=txt(X(i),h-5,n>250?date.slice(0,7):date.slice(5).replace('-','/'),nx===1?'middle':j===0?'start':j===nx-1?'end':'middle')
 }
 const gap=series.some(a=>a.v.some(v=>!ok(v)));
 if(bar){
  const width=Math.min(20,(R-L)/n*.7);
  series[0].v.forEach((v,i)=>{if(ok(v))s+='<rect x="'+(X(i)-width/2)+'" y="'+Math.min(Y(0),Y(v))+'" width="'+width+'" height="'+Math.abs(Y(v)-Y(0))+'" rx="'+Math.min(2,width/2)+'" fill="'+(v>=0?'var(--red)':colors[0])+'" opacity=".83"/>'})
 }else{
  for(const a of [...series].reverse()){
   s+=trace(a.v,X,Y,a.c,'gradient'+id+a.k,B,n>350?1.25:a.k===1?2.35:1.85,a===series[0]?.2:0);
   const v=a.v[n-1];if(ok(v))s+=dot(X(n-1),Y(v),a.c,3.7)
  }
 }
 s+='<g class="cross"></g>';
 el.innerHTML=svg(w,h,s,large?'固定天期隱含波動率':bar?'隱含波動率價差':'0050 走勢')+'<div class="tip" hidden></div>';
 el.classList.add('chart');charts.push({el,X,Y,B,T,series,bar,w});
 const locate=e=>n===1?0:Math.max(0,Math.min(n-1,Math.round((e.clientX-el.getBoundingClientRect().left-L-pad)*(n-1)/(R-L-2*pad))));
 el.onpointermove=e=>hover(locate(e),el);el.onpointerleave=clearCross;
 el.onclick=e=>{if(e.pointerType!=='touch')jump(start+locate(e))};
 if(large&&gap)$('dates').innerHTML+='<span>虛線跨接短缺口</span>'
}
function clearCross(){for(const a of charts){a.el.querySelector('.cross').innerHTML='';a.el.lastElementChild.hidden=true}}
function hover(i,host){
 const row=D[start+i];
 for(const {el,X,Y,T,B,series,bar,w} of charts){
  const x=X(i),tip=el.lastElementChild;
  let s=path('M'+x+' '+T+'V'+B,'var(--sub)',1,'stroke-dasharray="4 4"');
  for(const a of series)if(ok(a.v[i]))s+=dot(x,Y(a.v[i]),bar&&a.v[i]>0?'var(--red)':a.c,4);
  el.querySelector('.cross').innerHTML=s;
  tip.hidden=host!==el;
  if(tip.hidden)continue;
  tip.innerHTML='<strong>'+row[0]+'</strong>'+series.map(a=>'<div class="row"><span style="color:'+(bar&&a.v[i]>0?'var(--red)':a.c)+'">'+a.name+'</span><b>'+(ok(a.v[i])?fmt(a.v[i])+(a.unit||''):'缺值')+'</b></div>').join('')+(el.id==='mainPlot'?'<div class="row"><span>0050</span><b>'+fmt(row[4])+'</b></div>':'');
  tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,x+tip.offsetWidth+16<w?x+12:x-tip.offsetWidth-12))+'px';tip.style.top='2px'
 }
}
function draw(){
 if(view!=='home')return;
 charts=[];const a=D[idx],sub=D.slice(start,idx+1);
 $('dates').innerHTML='<b>'+D[start][0]+'　–　'+a[0]+'</b><span class="stripe"></span>'+sub.length+' 個交易日';
 $('legend').innerHTML=names.slice(0,3).map((t,j)=>'<button type="button" data-k="'+j+'" aria-pressed="'+!!visible[j]+'"><i style="--tone:'+colors[j]+'"></i>'+t+' <strong>'+fmt(a[j+1])+'</strong></button>').join('');
 $('legend').querySelectorAll('button').forEach(btn=>btn.onclick=()=>{const k=+btn.dataset.k;if(!visible[k]||visible.reduce((s,x)=>s+x)>1){visible[k]=1-visible[k];draw()}});
 drawPlot('mainPlot',days.map((n,j)=>({name:n+' 天',k:j+1,c:colors[j],v:sub.map(r=>r[j+1]),unit:'%'})).filter((a,j)=>visible[j]));
 const back=sub.filter(r=>r[spread]>0).length,valid=sub.filter(r=>ok(r[spread])).length;
 $('spreadInfo').innerHTML='<b>'+fmt(a[spread],2,true)+' 點</b><span class="badge" style="--tone:'+(a[spread]>0?'var(--red)':colors[0])+'">'+(!ok(a[spread])?'缺值':a[spread]>0?'倒掛':a[spread]<0?'正價差':'持平')+'</span><span class="stripe"></span>倒掛 '+back+' / '+valid+' 日';
 const px0=sub.find(r=>ok(r[4]))?.[4],ret=rate(a[4],px0);
 $('priceInfo').innerHTML='<b>'+fmt(a[4])+' 元</b><span class="stripe"></span>區間漲跌 <span class="'+(ret>0?'up':'down')+'">'+(ok(ret)?fmt(ret,2,true)+'%':'—')+'</span><span class="minor">已還原分割</span>';
 drawPlot('spread',[{name:spread===5?'7D − 14D':'7D − 30D',c:colors[0],v:sub.map(r=>r[spread])}],true);
 drawPlot('price',[{name:'0050',c:colors[3],k:4,v:sub.map(r=>px?rate(r[4],px0):r[4]),unit:px?'%':' 元'}]);
 term()
}
function renderStats(){
 const a=D[idx];
 $('stats').innerHTML=table(['固定天期','收盤','1 日變化','5 日變化','60 日 Z 分數','252 日百分位','252 日中位數','計算方式','內插跨度'],days.map((n,j)=>{
 const k=j+1,v=a[k],h=stat(k,252);
 return ['<b style="color:'+colors[j]+'">VIX '+n+' 天</b>',fmt(v),move(diff(v,D[idx-1]?.[k])),move(diff(v,D[idx-5]?.[k])),fmt(stat(k,60).z,2,true),pct(h.rank),fmt(h.median),mode[a[9+j]]||'—',ok(a[12+j])?a[12+j]+' 天':'—']
 }));
 $('note').textContent=(a[17]==='public_daily'?'本日使用公開日表。':'')+'變化以波動率點數計。內插跨度越長，估算越依賴期限之間的假設。';
 $('recent').innerHTML=details(range(Math.max(start,idx-4),idx).reverse());
}
function details(ii){return table(['交易日','7 天','14 天','30 天','7 − 14','7 − 30','第 8–14 天','第 15–30 天','0050 收盤'],ii.map(i=>{const r=D[i];return ['<button class="dateLink" data-i="'+i+'">'+r[0]+'</button>',...[1,2,3,5,6,7,8,4].map(k=>k===5||k===6?'<span class="'+(!ok(r[k])?'mute':r[k]>0?'up':'down')+'">'+fmt(r[k],2,true)+'</span>':fmt(r[k]))]}))}
function list(){
 const y=$('year').value,f=$('filter').value;
 filtered=range(0,idx).reverse().filter(i=>{const r=D[i];return r[0].startsWith(y)&&({all:true,back:r[6]>0,mixed:r[5]*r[6]<0,missing:r.slice(1,4).some(x=>!ok(x)),extra:r.slice(9,12).includes('extrap')})[f]});
 const count=filtered.length;
 $('count').textContent='截至 '+D[idx][0]+'　·　'+count+' 筆　·　第 '+(page+1)+' / '+Math.max(1,Math.ceil(count/20))+' 頁';
 $('records').innerHTML=count?details(filtered.slice(page*20,page*20+20)):'<p class="fine">所選觀察日之前沒有符合條件的資料。</p>';
 $('older').disabled=(page+1)*20>=count;$('newer').disabled=page===0;$('download').disabled=!count
}
function jump(j){
 idx=Math.max(0,Math.min(last,j));page=0;
 const first23=D.findIndex(a=>a[0]>='2023-01-01');
 if(idx<first23&&period===2023)period=0;
 start=period===2023?first23:period===0?0:Math.max(0,idx-period+1);
 $('date').value=$('ds').textContent=D[idx][0];$('latest').disabled=$('next').disabled=idx===last;$('prev').disabled=idx===0;
 $('download').disabled=false;$('download').title=view==='history'?'匯出所有符合條件的交易日':'匯出圖表期間的數據';
 $('range').querySelectorAll('button').forEach(b=>{b.disabled=+b.dataset.r===2023&&idx<first23;b.setAttribute('aria-pressed',+b.dataset.r===period)});
 if(view==='home'){metrics();draw();renderStats()}else if(view==='history')list()
}
function switchTo(t,j=idx){
 $('principal').classList.remove('fullscreen');view=t;
 for(const b of $('nav').children){const active=b.dataset.view===view;b.setAttribute('aria-current',active);$(b.dataset.view).hidden=!active}
 $('title').textContent=({home:'台指選擇權波動率',history:'波動率歷史數據',about:'計算說明'})[view];
 document.querySelector('.titleBar .tools').hidden=t==='about';
 jump(j);window.scrollTo(0,0)
}
$('nav').onclick=e=>{if(e.target.dataset.view)switchTo(e.target.dataset.view)};
$('allRows').onclick=()=>{ $('year').value='';$('filter').value='all';switchTo('history')};
$('year').onchange=$('filter').onchange=()=>{page=0;list()};$('older').onclick=()=>{page++;list()};$('newer').onclick=()=>{page--;list()};
document.addEventListener('click',e=>{if(e.target.dataset.i!==undefined)switchTo('home',+e.target.dataset.i)});
$('prev').onclick=()=>jump(idx-1);$('next').onclick=()=>jump(idx+1);$('latest').onclick=()=>jump(last);
$('date').onchange=()=>{let v=$('date').value;if(!v)return jump(idx);const j=D.findIndex(r=>r[0]>v);jump(j===-1?last:j-1)};
$('range').onclick=e=>{if(e.target.dataset.r){period=+e.target.dataset.r;jump(idx)}};
$('compare').onchange=term;
for(const id of ['sp','px'])$(id).onclick=e=>{
 if(e.target.tagName!=='BUTTON')return;
 for(const b of $(id).children)b.setAttribute('aria-pressed',e.target===b);
 if(id==='sp')spread=+e.target.dataset.s;else px=+e.target.dataset.p;draw()
};
$('expand').onclick=()=>{$('principal').classList.toggle('fullscreen');draw()};
document.onkeydown=e=>{if(e.key==='Escape'&&$('principal').classList.contains('fullscreen'))$('expand').click()};
$('download').onclick=()=>{
 const ii=view==='history'?filtered:range(start,idx);
 if(!ii.length)return;
 const csv=[raw.columns.join(','),...ii.slice().sort((a,b)=>a-b).map(i=>D[i].map(x=>x??'').join(','))].join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));a.download='TXO_VIX_'+D[Math.min(...ii)][0]+'_'+D[Math.max(...ii)][0]+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
};
function theme(light){
 document.documentElement.classList.toggle('light',light);
 $('theme').innerHTML='<svg viewBox="0 0 24 24">'+(light?'<path d="M20 14a9 9 0 0 1-10-11A9.2 9.2 0 1 0 20 14Z"/>':'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>')+'</svg>'
}
$('theme').onclick=()=>theme(!document.documentElement.classList.contains('light'));theme(false);
window.onresize=()=>requestAnimationFrame(draw);
jump(last);

}
function compatible(feed) {
 const keys=['v7','v14','v30','px','m7','m14','m30','s7','s14','s30','f7','f14','q7','q14','source'];
 return feed?.schema==='txo-vix-3' && Array.isArray(feed.d) && feed.d.length>0 &&
   feed.d.at(-1)>=DATA.d.at(-1) && feed.d.every((d,i)=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&(!i||d>feed.d[i-1])) &&
   keys.every(k=>Array.isArray(feed[k])&&feed[k].length===feed.d.length) &&
   keys.slice(0,4).concat(keys.slice(7,12)).every(k=>feed[k].every(x=>x===null||Number.isFinite(x))) &&
   ['m7','m14','m30','q7','q14','source'].every(k=>feed[k].every(x=>typeof x==='string'&&/^[a-z_]*$/.test(x)));
}
async function boot(){
 if(location.protocol==='https:'||location.protocol==='http:'){
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),2500);
   try{
     const res=await fetch('./data.json',{cache:'no-store',signal:ctrl.signal});
     if(res.ok){ const fresh=await res.json(); if(compatible(fresh))DATA=fresh }
   }catch(e){ /* offline: keep the complete embedded snapshot */ }
   finally{clearTimeout(timer)}
 }
 startDashboard(DATA);
}
boot();
