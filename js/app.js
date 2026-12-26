// The second tap of a double tap must not answer the next question or press what appears under the finger.
(function (options) {
  var last = null;
  document.addEventListener('click', function (e) {
    if (!e.isTrusted || !e.detail) return; // keyboard and scripts
    var quick = last && e.timeStamp - last.time < 400 && Math.abs(e.clientX - last.x) < 30 && Math.abs(e.clientY - last.y) < 30;
    if (quick && (e.target !== last.target || e.target.closest(options))) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    last = { time: e.timeStamp, x: e.clientX, y: e.clientY, target: e.target };
  }, true);
})('#journey .choice, #choice-a, #choice-b');
const PAST_LIFE_TYPES=['knight','scholar','painter','royal','explorer','healer','oracle','pirate'];
// Each choice adds 3, 2 and 1 points. Every life wins 7 to 9 of the 64 possible answer sets.
const PAST_LIFE_ERAS=[
  {id:'egypt',a:{royal:3,knight:2,oracle:1},b:{scholar:3,healer:2,oracle:1}},
  {id:'medieval',a:{knight:3,pirate:2,royal:1},b:{healer:3,scholar:2,painter:1}},
  {id:'renaissance',a:{painter:3,oracle:2,healer:1},b:{explorer:3,royal:2,pirate:1}},
  {id:'exploration',a:{explorer:3,pirate:2,knight:1},b:{scholar:3,oracle:2,painter:1}},
  {id:'industrial',a:{royal:3,explorer:2,painter:1},b:{healer:3,knight:2,royal:1}},
  {id:'modern',a:{pirate:3,painter:2,knight:1},b:{oracle:3,scholar:2,explorer:1}}
];
// The seventh life is told in date order: right after the scene with this index.
const PAST_LIFE_AFTER={scholar:0,oracle:0,healer:0,royal:0,knight:0,painter:1,explorer:2,pirate:2};
// Highest total wins. A tie goes to the life that earned more in the last scene where the tied lives differ.
function rankPastLives(selections){
  const points=(type,i)=>PAST_LIFE_ERAS[i][selections[i]][type]||0;
  const total=type=>selections.reduce((sum,_,i)=>sum+points(type,i),0);
  return[...PAST_LIFE_TYPES].sort((x,y)=>{let d=total(y)-total(x);for(let i=selections.length-1;i>=0&&!d;i--)d=points(y,i)-points(x,i);return d});
}
function readPastLife(selections){
  const[main,second]=rankPastLives(selections),rows=selections.map((side,i)=>({i,era:PAST_LIFE_ERAS[i].id,side,main:PAST_LIFE_ERAS[i][side][main]||0,second:PAST_LIFE_ERAS[i][side][second]||0,missed:PAST_LIFE_ERAS[i][side==='a'?'b':'a'][main]||0}));
  // The turning point gave the result nothing while the other option would have given the most.
  const turn=rows.filter(r=>!r.main).reduce((best,r)=>!best||r.missed>=best.missed?r:best,null);
  const sum=key=>rows.reduce((n,r)=>n+r[key],0),gap=sum('main')-sum('second');
  return{main,second,rows,turn,mainTotal:sum('main'),secondTotal:sum('second'),level:gap===0?'tie':gap<3?'close':'clear'};
}
const pastLifeStages=new Set();
function trackPastLife(name,detail={}){if(pastLifeStages.has(name))return;pastLifeStages.add(name);if(typeof gtag==='function')gtag('event',name,{event_category:'past_life_story',app_language:i18n.getCurrentLanguage(),...detail})}
class PastLifeJourney{
  constructor(){this.index=0;this.selections=[];this.result=null;this.bind();this.reset();trackPastLife('past_life_view')}
  bind(){document.getElementById('start').addEventListener('click',()=>this.start());document.getElementById('next').addEventListener('click',()=>this.next());document.getElementById('retry').addEventListener('click',()=>this.start());document.getElementById('share').addEventListener('click',()=>this.share());document.getElementById('save').addEventListener('click',()=>this.save());document.getElementById('choice-a').addEventListener('click',()=>this.choose('a'));document.getElementById('choice-b').addEventListener('click',()=>this.choose('b'));document.querySelectorAll('[data-target-slug]').forEach(a=>a.addEventListener('click',()=>trackPastLife('past_life_related_click',{target_slug:a.dataset.targetSlug})));document.addEventListener('pastlife:language',()=>{if(document.getElementById('journey').classList.contains('active'))this.renderScene();if(document.getElementById('result').classList.contains('active'))this.renderResult()})}
  reset(){this.index=0;this.selections=[];this.result=null;for(const id of['role-name','role-setting','result-summary','result-level','story','turn','ending','second-name','second-text','score-list'])document.getElementById(id).textContent='';document.getElementById('score').open=false}
  show(id){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active',s.id===id))}
  start(){this.reset();this.show('journey');this.renderScene();trackPastLife('past_life_start')}
  renderScene(){const era=PAST_LIFE_ERAS[this.index],key=`eras.${era.id}`;document.getElementById('progress-label').textContent=i18n.format('journey.progress',{current:this.index+1,total:PAST_LIFE_ERAS.length});document.getElementById('bar').style.width=`${((this.index+1)/PAST_LIFE_ERAS.length)*100}%`;document.getElementById('era-year').textContent=i18n.t(`${key}.year`);document.getElementById('era-title').textContent=i18n.t(`${key}.title`);document.getElementById('scene').textContent=i18n.t(`${key}.scene`);for(const side of['a','b']){const upper=side.toUpperCase(),button=document.getElementById(`choice-${side}`);document.getElementById(`choice-${side}-icon`).textContent=i18n.t(`${key}.choice${upper}Icon`);document.getElementById(`choice-${side}-text`).textContent=i18n.t(`${key}.choice${upper}`);button.disabled=Boolean(this.selections[this.index]);button.classList.toggle('selected',this.selections[this.index]===side)}const next=document.getElementById('next');next.textContent=i18n.t(this.index===PAST_LIFE_ERAS.length-1?'journey.finish':'journey.next');next.classList.toggle('hidden',!this.selections[this.index]);requestAnimationFrame(()=>document.getElementById('scene').focus())}
  choose(side){if(this.selections[this.index])return;this.selections[this.index]=side;this.renderScene()}
  next(){if(!this.selections[this.index])return;if(++this.index<PAST_LIFE_ERAS.length)this.renderScene();else this.complete()}
  complete(){this.result=readPastLife(this.selections);this.show('result');this.renderResult();trackPastLife('past_life_complete');if(typeof GameAds!=='undefined')GameAds.showInterstitial({onComplete:()=>{}})}
  renderResult(){
    const r=this.result,t=key=>i18n.t(key),set=(id,text)=>{document.getElementById(id).textContent=text},name=type=>t(`types.${type}.name`);
    const el=(tag,text,cls)=>{const node=document.createElement(tag);if(cls)node.className=cls;node.textContent=text;return node};
    const choice=row=>`${t(`eras.${row.era}.year`)} · ${t(`eras.${row.era}.choice${row.side.toUpperCase()}`)}`;
    set('role-name',name(r.main));set('role-setting',t(`types.${r.main}.era`));set('result-summary',t(`types.${r.main}.core`));set('result-level',t(`story.${r.level}`));
    const story=document.getElementById('story');story.replaceChildren();
    const part=(label,text,cls)=>{const item=el('li','',cls);item.append(el('strong',label),el('p',text));story.append(item)};
    for(const row of r.rows){part(choice(row),t(`eras.${row.era}.story${row.side.toUpperCase()}`));if(row.i===PAST_LIFE_AFTER[r.main])part(`${t('story.seventh')} · ${name(r.main)}`,t(`types.${r.main}.life`),'seventh')}
    document.getElementById('turn').replaceChildren(el('strong',choice(r.turn)),el('p',t(`eras.${r.turn.era}.turn${r.turn.side.toUpperCase()}`)));
    set('ending',t(`types.${r.main}.ending`));set('second-name',name(r.second));set('second-text',t(`types.${r.second}.second`));
    const points=(a,b)=>`${name(r.main)} ${a} · ${name(r.second)} ${b}`,line=(label,a,b)=>{const item=el('li','');item.append(el('span',label),el('strong',points(a,b)));return item};
    document.getElementById('score-list').replaceChildren(...r.rows.map(row=>line(choice(row),row.main,row.second)),line(t('story.total'),r.mainTotal,r.secondTotal));
  }
  flash(id,key,back){const b=document.getElementById(id);b.textContent=i18n.t(key);clearTimeout(b.flashTimer);b.flashTimer=setTimeout(()=>{b.textContent=i18n.t(back)},1500)}
  async drawCard(){
    const W=1080,H=1350,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
    const c=canvas.getContext('2d'),css=getComputedStyle(document.documentElement),color=role=>css.getPropertyValue(`--t-${role}`).trim(),lang=i18n.getCurrentLanguage(),r=this.result,t=key=>i18n.t(key);
    const font=(size,weight)=>`${weight} ${size}px ${{ja:'"Hiragino Sans","Yu Gothic UI","Noto Sans JP",',zh:'"PingFang SC","Microsoft YaHei","Noto Sans SC",'}[lang]||''}system-ui,-apple-system,"Segoe UI","Noto Sans",sans-serif`;
    // Japanese and Chinese have no spaces: break between characters, never before closing punctuation.
    const units=text=>lang==='ja'||lang==='zh'?text.match(/[A-Za-z0-9]+|[「『（“‘]?[^][、。，．！？：；」』）”’ーっゃゅょッャュョ]*/gu):text.match(/\S+\s*/g);
    const wrap=(text,width)=>{const lines=[];let line='';for(const unit of units(text)){if(line&&c.measureText((line+unit).trimEnd()).width>width){lines.push(line.trimEnd());line=unit}else line+=unit}lines.push(line.trimEnd());return lines};
    const block=(text,y,height,max,weight,role)=>{let size=max,lines;for(;;size-=2){c.font=font(size,weight);lines=wrap(text,W-240);if(size<=24||(lines.length*size*1.45<=height&&lines.every(l=>c.measureText(l).width<=W-240)))break}c.fillStyle=color(role);lines.forEach((l,i)=>c.fillText(l,W/2,y+(height-lines.length*size*1.45)/2+(i+.5)*size*1.45));return y+height};
    c.fillStyle=color('bg');c.fillRect(0,0,W,H);c.fillStyle=color('surface');c.fillRect(56,56,W-112,H-112);
    c.strokeStyle=color('line-strong');c.lineWidth=4;c.strokeRect(56,56,W-112,H-112);c.lineWidth=2;c.strokeRect(70,70,W-140,H-140);
    try{const img=new Image();img.src='/portal/img/domains/fortune/past-life.svg';await img.decode();c.drawImage(img,W/2-200,100,400,300)}catch{/* the card also works without the picture */}
    c.textAlign='center';c.textBaseline='middle';
    let y=block(t('app.shortTitle'),415,55,32,600,'muted');y=block(t(`types.${r.main}.name`),y,115,76,800,'accent-ink');y=block(t(`types.${r.main}.era`),y,75,32,500,'muted');
    y=block(t(`types.${r.main}.core`),y+15,220,40,700,'ink');y=block(t(`types.${r.main}.ending`),y+15,240,34,500,'ink');
    c.fillStyle=color('line-strong');c.fillRect(W/2-60,y+12,120,2);block(t('intro.eyebrow')+' · dopabrain.com',y+20,60,26,600,'muted');
    return canvas;
  }
  async save(){
    if(!this.result)return;
    try{
      const canvas=await this.drawCard(),downloaded=SaveShare.download(SaveShare.png(canvas),'past-life-story.png');
      trackPastLife('past_life_image_save');if(downloaded)this.flash('save','result.saved','result.save');
    }catch(error){console.warn('Save failed:',error?.message||error);this.flash('save','result.saveFailed','result.save')}
  }
  async share(){const lang=i18n.getCurrentLanguage(),url=`https://dopabrain.com/past-life/?lang=${lang}`;try{if(navigator.share)await navigator.share({title:i18n.t('app.shortTitle'),text:i18n.t('share.text'),url});else if(!await SaveShare.copy(url))return;trackPastLife('past_life_share');this.flash('share','result.copied','result.share')}catch(error){if(error?.name!=='AbortError')console.warn('Share failed:',error?.message||error)}}
}
window.addEventListener('DOMContentLoaded',async()=>{await i18n.init();window.pastLifeJourney=new PastLifeJourney();document.getElementById('app-loader')?.remove();if(typeof GameAds!=='undefined')GameAds.init();if('serviceWorker'in navigator)navigator.serviceWorker.register('/past-life/sw.js',{scope:'/past-life/'}).catch(()=>{})});
