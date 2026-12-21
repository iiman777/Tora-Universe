(()=>{'use strict';
const KEY='tora-shared-progression-v1',RPG_KEY='tora-rpg-save-v1';
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(_){return null}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(_){return false}};
let data=read(KEY);
if(!data||typeof data!=='object'||Array.isArray(data)){const old=read(RPG_KEY),main=Math.max(0,Number(localStorage.getItem('toraStars'))||0),game=Math.max(0,Number(old?.currency?.stars)||12);data={schemaVersion:1,xp:Math.max(0,Number(old?.player?.xp)||0),level:Math.max(1,Number(old?.player?.level)||1),stars:main+game,events:[]}}
else{data.xp=Math.max(0,Number(data.xp)||0);data.level=Math.max(1,Number(data.level)||1);data.stars=Math.max(0,Number(data.stars)||0);data.events=Array.isArray(data.events)?data.events:[]}
function sync(){try{localStorage.setItem('toraStars',String(data.stars))}catch(_){}const save=read(RPG_KEY);if(save?.player&&save?.currency){save.player.xp=data.xp;save.player.level=data.level;save.currency.stars=data.stars;write(RPG_KEY,save)}write(KEY,data)}
function snapshot(){return{xp:data.xp,level:data.level,stars:data.stars,nextLevel:data.level*40,events:data.events.length}}
function award(id,xp=0,stars=0){id=String(id||'').slice(0,180);if(!id||data.events.includes(id))return snapshot();data.events.push(id);if(data.events.length>600)data.events=data.events.slice(-600);data.xp+=Math.max(0,Number(xp)||0);data.stars=Math.max(0,data.stars+Math.max(0,Number(stars)||0));while(data.xp>=data.level*40)data.xp-=data.level++*40;sync();window.dispatchEvent(new CustomEvent('tora:progression-change',{detail:snapshot()}));return snapshot()}
function spend(n){n=Math.max(0,Number(n)||0);if(data.stars<n)return false;data.stars-=n;sync();window.dispatchEvent(new CustomEvent('tora:progression-change',{detail:snapshot()}));return true}
function apply(state){if(state?.player&&state?.currency){state.player.xp=data.xp;state.player.level=data.level;state.currency.stars=data.stars}}
sync();window.ToraProgression={snapshot,award,spend,apply};window.dispatchEvent(new CustomEvent('tora:progression-ready',{detail:snapshot()}))
})();