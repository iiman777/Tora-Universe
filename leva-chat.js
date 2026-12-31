(()=>{'use strict';
const endpoint=document.querySelector('meta[name="tora-api-endpoint"]')?.content.trim().replace(/\/$/,'')||'';
const root=document.getElementById('levaChannel');if(!root||!endpoint)return;
const $=id=>document.getElementById(id),log=$('levaChatLog'),field=$('levaChatInput'),send=$('levaChatSend');
const key='tora-leva-chat-v1';let history=[];try{history=JSON.parse(localStorage.getItem(key)||'[]').filter(x=>x&&['user','assistant'].includes(x.role)&&typeof x.content==='string').slice(-10)}catch{}
let busy=false,memories=[];const save=()=>{try{localStorage.setItem(key,JSON.stringify(history.slice(-10)))}catch{}};
async function memoryRequest(method='GET',text='',action='upsert'){const url=endpoint+'/memory?profile=leva';const response=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:method==='POST'?JSON.stringify({profile:'leva',text,action}):undefined,cache:'no-store',signal:AbortSignal.timeout(12000)});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Память Лёвы недоступна');return data}
async function loadMemories(){try{const data=await memoryRequest();memories=Array.isArray(data.memories)?data.memories:[];return memories}catch(error){console.warn(error);return memories}}
function relevantMemory(query){const terms=String(query).toLocaleLowerCase('ru').match(/[а-яёa-z0-9]{3,}/gi)||[];return memories.map(x=>({...x,score:terms.reduce((n,t)=>n+(String(x.text).toLocaleLowerCase('ru').includes(t)?(t.length>5?3:1):0),0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,8).map(x=>x.text)}
function add(role,text){const node=document.createElement('div');node.className='tora-message '+(role==='user'?'guest':'pet');node.textContent=text;log.append(node);log.scrollTop=log.scrollHeight;return node}
function addSearchEvidence(data){
 const meta=data?.webSearch;if(!meta?.attempted)return;
 const box=document.createElement('div');box.className='tora-message pet leva-search-evidence';
 const count=Number(meta.sourceCount)||0;
 const heading=document.createElement('strong');heading.textContent=count?('🔎 Лёва нашёл источники: '+count):'🔎 Лёва попробовал поискать, но источники не загрузились';
 box.append(heading);
 const sources=Array.isArray(data.sources)?data.sources.slice(0,5):[];
 for(const item of sources){
  let url;try{url=new URL(item.url)}catch{continue}
  if(url.protocol!=='https:')continue;
  const link=document.createElement('a');link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.textContent=String(item.title||item.publisher||url.hostname).slice(0,180);
  link.style.cssText='display:block;margin-top:6px;color:#cfe7ff;text-decoration:underline';
  const detail=document.createElement('small');detail.textContent=[item.publisher,item.publishedAt].filter(Boolean).join(' · ');detail.style.cssText='display:block;opacity:.72;font-size:.82em';
  box.append(link);if(detail.textContent)box.append(detail);
 }
 log.append(box);log.scrollTop=log.scrollHeight;
}
for(const item of history)add(item.role,item.content);if(!history.length)add('assistant','Мр-р? Привет, мама! Я тут кое-что исследовал… но, кажется, мне понадобится твоя помощь. 🐾');
async function renderMemories(){const host=$('levaMemoryList');host.replaceChildren();await loadMemories();if(!memories.length){host.textContent='Пока здесь пусто. Скажи «Запомни…», чтобы сохранить важное.';return}for(const item of memories){const row=document.createElement('div');row.className='tora-memory-item';const text=document.createElement('span');text.textContent=item.text;const del=document.createElement('button');del.type='button';del.textContent='Забыть';del.onclick=async()=>{try{await memoryRequest('POST',item.text,'delete');await renderMemories()}catch(error){$('levaMemoryStatus').textContent=error.message}};row.append(text,del);host.append(row)}}
async function sendMessage(event){event?.preventDefault();if(busy)return;const message=field.value.trim();if(!message)return;if(message.length>5000)return;field.value='';history.push({role:'user',content:message});add('user',message);while(history.length>10)history.shift();busy=true;send.disabled=true;try{await loadMemories();const explicit=message.match(/^(?:лёва[,! ]*)?(?:запомни(?:, пожалуйста)?|сохрани в памяти|не забудь)\s*[,:-]?\s*(.+)$/i);if(explicit&&explicit[1].trim().length>=4){await memoryRequest('POST',explicit[1].trim().slice(0,500));await loadMemories();$('levaMemoryStatus').textContent='Лёва сохранил воспоминание ♡'}const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({persona:'leva',profile:'vlada',messages:history,memory:relevantMemory(message)}),signal:AbortSignal.timeout(25000)});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Не удалось получить ответ Лёвы.');if(typeof data.reply!=='string'||!data.reply.trim())throw new Error('Лёва задумался и пока не ответил.');const reply=data.reply.trim().slice(0,2400);history.push({role:'assistant',content:reply});while(history.length>10)history.shift();add('assistant',reply);addSearchEvidence(data);save()}catch(error){add('assistant','Мяу… связь потерялась: '+(error.message||'неизвестная ошибка')+'. Попробуем ещё раз?')}finally{busy=false;send.disabled=false;field.focus()}}
$('levaChatForm').addEventListener('submit',sendMessage);field.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage()}});
$('levaMemoryToggle').addEventListener('click',async()=>{const panel=$('levaMemoryPanel');panel.hidden=!panel.hidden;if(!panel.hidden)await renderMemories()});
})();
