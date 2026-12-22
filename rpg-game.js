(()=>{'use strict';
const SAVE_KEY='tora-rpg-save-v1',OLD_KEY='tora-rpg-save';
const $=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const characters=[
{id:'tora',name:'Тора',role:'Спутница · поддержка и связь',icon:'🐈',bio:'Давняя знакомая Влады. Чувствует колебания света и умеет успокаивать эхо.',skill:'Мурлыканье света'},
{id:'miron',place:'square',combat:true,skillType:'guard',skillCost:1,name:'Мирон',role:'Хранитель фонарей',icon:'🏮',bio:'Строгий на вид хранитель площади. Защищает тех, кто может потерять дорогу.',skill:'Стена фонарей'},
{id:'elian',place:'library',combat:true,skillType:'disrupt',skillCost:2,name:'Элиан',role:'Музыкант',icon:'🎻',bio:'Собирает мелодии из звуков гавани и замечает сбившийся ритм.',skill:'Резонанс'},
{id:'eyra',place:'cottage',name:'Эйра',role:'Хозяйка домика',icon:'☁️',bio:'Создаёт безопасные места для отдыха и восстановления.',skill:'Тихое убежище'},
{id:'sana',place:'garden',combat:true,skillType:'heal',skillCost:2,name:'Сана',role:'Садовница',icon:'🌱',bio:'Умеет возвращать силы живому и растить защитные побеги.',skill:'Живой росток'},
{id:'pun',place:'garden',combat:true,skillType:'expose',skillCost:1,name:'Пунь',role:'Светлячок-разведчик',icon:'✨',bio:'Находит скрытые тропы и слабые места.',skill:'Искра поиска'},
{id:'marta',place:'teahouse',name:'Марта',role:'Хозяйка чайной',icon:'🫖',bio:'Готовит настои и помнит рецепты для трудных дорог.',skill:'Тёплый настой'},
{id:'livia',place:'library',name:'Ливия',role:'Хранительница библиотеки',icon:'📚',bio:'Читает старые записи и помогает понять природу странных явлений.',skill:'Знание эха'},
{id:'yan',place:'shore',combat:true,skillType:'guard',skillCost:1,name:'Ян',role:'Смотритель берега',icon:'🌊',bio:'Знает безопасные пути у воды и не торопит путников.',skill:'Приливный шаг'},
{id:'severin',place:'observatory',combat:true,skillType:'predict',skillCost:1,name:'Северин',role:'Астроном',icon:'🔭',bio:'Предугадывает движение небесных явлений по звёздным картам.',skill:'Предвидение'},
{id:'iva',place:'teahouse',name:'Ива',role:'Пекарь',icon:'🥖',bio:'Готовит дорожную провизию и умеет делиться запасами.',skill:'Провизия'},
{id:'ori',place:'teahouse',name:'Ори',role:'Почтальон',icon:'✉️',bio:'Связывает дальние места письмами и доставляет важные вещи.',skill:'Быстрая доставка'},
{id:'ren',place:'shore',combat:true,skillType:'guard',skillCost:1,name:'Рен',role:'Мастер переправ',icon:'🪵',bio:'Укрепляет мосты и знает цену осторожности.',skill:'Укрепление'},
{id:'sava',place:'cottage',name:'Сава',role:'Мастер света',icon:'🦋',bio:'Ремонтирует фонари и создаёт инструменты.',skill:'Ремонт света'}
];
const items=[
{id:'tea',name:'Мятный настой',icon:'🍵',type:'Расходник',desc:'Восстанавливает 25 здоровья.',price:4,effect:'heal',amount:25},
{id:'berry',name:'Ягодная россыпь',icon:'🍓',type:'Расходник',desc:'Восстанавливает 2 энергии.',price:5,effect:'energy',amount:2},
{id:'charm',name:'Подвеска фонаря',icon:'🏮',type:'Аксессуар',desc:'Памятный знак жителей площади. +5 к максимальному здоровью.',price:9,effect:'maxhp',amount:5},
{id:'lens',name:'Линза наблюдателя',icon:'🔮',type:'Инструмент',desc:'Помогает замечать намерения эха. Сюжетный инструмент.',price:7,effect:'key',amount:1},
{id:'harbor_robe',name:'Мантия лунной гавани',icon:'🥻',type:'Одежда · Мантия',slot:'outfit',desc:'Тёплая ткань с защитной вышивкой. Снижает входящий урон на 2.',price:12,effect:'equipment',defense:2},
{id:'cloud_cape',name:'Плащ облачного странника',icon:'🧥',type:'Одежда · Плащ',slot:'cloak',desc:'Лёгкий плащ Эйры. Снижает входящий урон ещё на 3.',price:18,effect:'equipment',defense:3},
{id:'starlight_gloves',name:'Перчатки звёздного света',icon:'🧤',type:'Одежда · Перчатки',slot:'gloves',desc:'Помогают точнее направлять импульс. +4 к силе атаки.',price:16,effect:'equipment',attack:4},
{id:'night_boots',name:'Сапоги тихой тропы',icon:'🥾',type:'Одежда · Обувь',slot:'boots',desc:'Укрепляют стойку. Снижают входящий урон на 1.',price:10,effect:'equipment',defense:1}
];
const places=[
{id:'square',name:'Площадь фонарей',icon:'🏮',x:19,y:27,unlock:0,desc:'Начало пути. Здесь Мирон следит за огнями.'},
{id:'cottage',name:'Домик над облаками',icon:'☁️',x:47,y:16,unlock:1,desc:'Тихое место отдыха, где живёт Эйра.'},
{id:'garden',name:'Ночной сад',icon:'🌱',x:77,y:30,unlock:1,desc:'Сана и Пунь берегут тропы среди цветов-фонариков.'},
{id:'teahouse',name:'Чайная Марты',icon:'🫖',x:27,y:68,unlock:1,desc:'Здесь готовят настои для дальних дорог.'},
{id:'library',name:'Библиотека',icon:'📚',x:56,y:76,unlock:1,desc:'Ливия хранит записи о странных огнях.'},
{id:'shore',name:'Тихий берег',icon:'🌊',x:83,y:72,unlock:2,desc:'Ян и Рен следят за безопасностью переправ.'},
{id:'observatory',name:'Обсерватория',icon:'🔭',x:65,y:48,unlock:2,desc:'Северин наблюдает за звёздными маршрутами.'}
];
const initial=()=>({schemaVersion:1,runId:'run-'+Date.now(),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),player:{name:'Влада',level:1,xp:0,hp:100,maxHp:100,energy:5,maxEnergy:5,companion:'tora'},currency:{stars:12},inventory:[{id:'tea',qty:1}],quest:{firstEcho:'available',echoResolved:false},relationships:{tora:5,miron:2},relationshipBlocks:{},relationshipEvents:[],met:['tora','miron'],visited:['square'],unlocked:['square'],equipped:['tora'],equipment:{outfit:null,cloak:null,gloves:null,boots:null},battle:null,chronicle:[],purchases:[],flags:{introSeen:false}});
let state=load();if(!Array.isArray(state.met))state.met=['tora','miron'];if(!Array.isArray(state.unlocked))state.unlocked=['square'];if(!Array.isArray(state.visited))state.visited=['square'];if(!state.player.companion)state.player.companion='tora';state.relationships=state.relationships&&typeof state.relationships==='object'?state.relationships:{};state.relationshipBlocks=state.relationshipBlocks&&typeof state.relationshipBlocks==='object'?state.relationshipBlocks:{};state.relationshipEvents=Array.isArray(state.relationshipEvents)?state.relationshipEvents:[];characters.forEach(ch=>{if(!Number.isFinite(Number(state.relationships[ch.id])))state.relationships[ch.id]=state.met.includes(ch.id)?(ch.id==='tora'?5:2):0});state.quest.choiceLedger=Array.isArray(state.quest.choiceLedger)?state.quest.choiceLedger:[];state.quest.relationshipRepairs=state.quest.relationshipRepairs&&typeof state.quest.relationshipRepairs==='object'?state.quest.relationshipRepairs:{};
function validSave(x){return !!(x&&typeof x==='object'&&x.player&&Number.isFinite(x.player.hp)&&x.currency&&Array.isArray(x.inventory)&&Array.isArray(x.visited))}
function normalizeSave(x){const base=initial(),out=Object.assign(base,x);out.player=Object.assign(base.player,x.player||{});out.currency=Object.assign(base.currency,x.currency||{});out.quest=Object.assign(base.quest,x.quest||{});out.flags=Object.assign(base.flags,x.flags||{});out.relationships=Object.assign(base.relationships,x.relationships||{});for(const k of ['inventory','met','unlocked','visited','equipped','chronicle','purchases'])out[k]=Array.isArray(x[k])?x[k]:base[k];out.equipment=Object.assign({outfit:null,cloak:null,gloves:null,boots:null},x.equipment||{});out.schemaVersion=1;return out}
function load(){for(const key of [SAVE_KEY,OLD_KEY]){try{const raw=localStorage.getItem(key);if(!raw)continue;const x=JSON.parse(raw);if(validSave(x))return normalizeSave(x);try{localStorage.setItem(SAVE_KEY+'.backup-invalid',raw)}catch(e){}}catch(e){}}return initial()}
const companionPassives={miron:'−2 входящего урона, пока он активный спутник.',elian:'+3 урона, если враг готовит действие сбора.',sana:'После победы восстанавливает 8 здоровья.',pun:'Усиленная атака по отмеченной слабости: +6 урона.',yan:'На берегу снижает входящий урон на 3.',severin:'Первый сильный удар каждого боя ослаблен на 4.',ren:'После защиты следующий удар получает −3 урона.'};
function relationshipOf(id){return Math.max(-5,Math.min(5,Number(state.relationships?.[id])||0))}
function relationshipLocked(id){return !!state.relationshipBlocks?.[id]||relationshipOf(id)<2}
function relationshipLabel(id){const n=relationshipOf(id);return n>=4?'Преданное доверие':n>=2?'Доверяет':n>=0?'Осторожное знакомство':n>=-2?'Обижен':'Серьёзный конфликт'}
function recordStoryChoice(id,value,chapter){if(!id||state.quest.choiceLedger.some(x=>x.id===id))return false;state.quest.choiceLedger.push({id,value,chapter:chapter||state.quest.chapter||1,at:new Date().toISOString()});persist();return true}
function changeRelationship(id,delta,reason){if(!characters.some(x=>x.id===id))return false;state.relationships[id]=Math.max(-5,Math.min(5,relationshipOf(id)+delta));if(relationshipLocked(id)&&state.player.companion===id)state.player.companion='tora';state.chronicle.push(reason||('Отношения с '+characters.find(x=>x.id===id).name+' изменились.'));persist();return true}
function repairRelationship(id){if(!state.quest.relationshipRepairs[id])return false;delete state.relationshipBlocks[id];state.relationships[id]=Math.max(2,relationshipOf(id));state.quest.relationshipRepairs[id]=false;persist();return true}
function declineCompanion(id,choiceId){const ch=characters.find(x=>x.id===id);if(!ch||!ch.combat)return false;if(choiceId&&!recordStoryChoice(choiceId,'decline:'+id))return false;state.relationshipBlocks[id]=true;state.relationships[id]=Math.min(-2,relationshipOf(id)-2);if(state.player.companion===id)state.player.companion='tora';state.chronicle.push('Влада отказала '+ch.name+' в доверии или совместном пути. Их отношения требуют отдельного примирения.');persist();return true}
function completeRelationshipRepair(id){if(!relationshipLocked(id))return false;state.quest.relationshipRepairs[id]=true;return repairRelationship(id)}
window.ToraRpgStory={recordChoice:recordStoryChoice,changeRelationship,declineCompanion,completeRelationshipRepair,relationshipOf,relationshipLocked};
function companionDamageBonus(b){const id=state.player.companion;if(id==='elian'&&b?.intent==='gather')return 3;if(id==='pun'&&b?.exposed)return 6;return 0}
function companionDefenseBonus(b){const id=state.player.companion;if(id==='miron')return 2;if(id==='yan'&&state.player.location==='shore')return 3;if(id==='severin'&&b?.intent==='surge'&&!b.severinForecastUsed){b.severinForecastUsed=true;return 4}if(id==='ren'&&b?.guard)return 3;return 0}
function grantSharedReward(id,xp,stars){if(window.ToraProgression)window.ToraProgression.award(id,xp,stars);else{state.player.xp+=xp;state.currency.stars+=stars}if(window.ToraProgression)window.ToraProgression.apply(state)}function spendSharedStars(amount){if(window.ToraProgression){const ok=window.ToraProgression.spend(amount);window.ToraProgression.apply(state);return ok}if(state.currency.stars<amount)return false;state.currency.stars-=amount;return true}
function persist(){if(window.ToraProgression){window.ToraProgression.syncWorld(state.visited,state.unlocked);window.ToraProgression.apply(state)}state.updatedAt=new Date().toISOString();try{localStorage.setItem(SAVE_KEY,JSON.stringify(state));window.dispatchEvent(new CustomEvent('tora:game-state-change',{detail:{inventory:state.inventory,equipment:state.equipment,companion:state.player.companion}}))}catch(e){announce('Браузер не смог сохранить прогресс. Проверь свободное место и настройки приватности.')}}
function announce(s){const n=document.querySelector('#tora-rpg-status');if(n)n.textContent=s}
const root=$('div');root.id='tora-rpg-root';root.innerHTML='<header class="rpg-top"><div><div class="rpg-brand">✦ Tora-Universe · RPG</div><small id="tora-rpg-status" class="rpg-muted">Путешествие Влады</small></div><button class="rpg-close" type="button" aria-label="Закрыть игру">✕</button></header><main class="rpg-main"><nav class="rpg-tabs" aria-label="Разделы игры"></nav><section class="rpg-panel" aria-live="polite"></section></main>';
document.body.append(root);
const tabs=[['map','🗺️ Карта'],['hero','🌙 Герой'],['people','♡ Персонажи'],['inventory','🎒 Инвентарь'],['battle','⚔️ Испытание'],['shop','🛍️ Магазин'],['journal','📜 Задания']];
let current='map';
const nav=root.querySelector('.rpg-tabs'),panel=root.querySelector('.rpg-panel');
function button(label,fn,primary=false,disabled=false){const b=$('button','rpg-action'+(primary?' primary':''),label);b.type='button';b.disabled=disabled;b.addEventListener('click',fn);return b}
function title(h,p){panel.replaceChildren();panel.append($('h2','',h));if(p)panel.append($('p','rpg-muted',p))}
function bar(label,value,max){const wrap=$('div','rpg-stat');wrap.append($('div','rpg-row',''));wrap.firstChild.append($('span','',label),$('b','',value+' / '+max));const track=$('div','rpg-track'),fill=$('i');fill.style.width=Math.max(0,Math.min(100,value/max*100))+'%';track.append(fill);wrap.append(track);return wrap}
function open(tab){if(window.ToraProgression)window.ToraProgression.apply(state);current=tab;[...nav.children].forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===tab)));({map:renderMap,hero:renderHero,people:renderPeople,inventory:renderInventory,battle:renderBattle,shop:renderShop,journal:renderJournal}[tab]||renderMap)()}
tabs.forEach(([id,label])=>{const b=$('button','',label);b.dataset.tab=id;b.setAttribute('aria-selected',String(id===current));b.onclick=()=>open(id);nav.append(b)});
root.querySelector('.rpg-close').onclick=()=>root.classList.remove('open');
const launch=$('button','', '✦ Играть');launch.id='tora-rpg-launch';launch.textContent='⚔ Испытание';launch.type='button';window.openToraRpgTab=(tab='hero')=>{root.classList.add('open');open(tab)};launch.onclick=()=>window.openToraRpgTab('map');document.body.append(launch);
function renderMap(){
 const chapter=state.quest.shoreGuardianResolved?'Глава V · Берег, которого нет на карте':state.quest.archiveLogFound?'Глава IV · Архив невозможных воспоминаний':state.quest.teaLetterFound?'Глава IV · Архив невозможных воспоминаний':state.quest.gardenEchoResolved?'Глава III · Чай для тех, кто не спит':state.quest.gardenPuzzleSolved?'Глава II · Рой Эха':state.quest.cottageRiddleSolved?'Глава II · Сад, который растёт против карты':state.quest.echoResolved?'Глава I · Дом, который помнит чужой голос':'Пролог · Зов фонаря';
 const message=state.quest.shoreGuardianResolved?'«Маяк ответил. Но в сигнале три разных голоса — и один из них произносит моё имя так, будто знал меня раньше».':state.quest.archiveLogFound?'«Запись из архива подтверждает: сигнал отправляли с корабля, который исчез за пределами карты. Но кто был на борту — пока неясно».':state.quest.teaLetterFound?'«Письмо привело нас в библиотеку. Ливия и Элиан помогут восстановить запись, но архив не любит чужих вопросов».':state.quest.gardenEchoResolved?'«Семя-память открыло новый маршрут. В его ритме есть что-то знакомое, Влада. Я пока не понимаю почему».':state.quest.gardenPuzzleSolved?'«Сана удерживает защитный круг. Пунь говорит, что рой прячется в корнях. Мы должны защитить семя».':state.quest.cottageRiddleSolved?'«Три искры показали путь в сад. Слышишь? Под землёй будто работает крошечный механизм».':state.quest.echoResolved?'«Эйра ждёт нас в домике над облаками. Она узнала знак на фрагменте, но пока не хочет говорить о нём при всех».':'«Влада, на площади Мирон заметил странность: один из фонарей перестал узнавать дорогу домой. Давай выясним, что сбило его свет».';
 title('Карта Лунной гавани','Семь мест связаны дорогами и общими огнями. Новые истории открываются постепенно.');
 const intro=$('article','rpg-card');intro.append($('div','rpg-row',''));intro.firstChild.append($('b','','🐈 Тора рядом'),$('span','rpg-pill',chapter));intro.append($('p','',message));
 const mission=$('div','rpg-mission');
 let missionText='',missionAction=null,missionLabel='Продолжить историю';
 if(!state.quest.echoResolved){missionText=state.quest.firstEcho==='investigate'?'Мирон ждёт у фонаря. Испытание уже готово — восстанови сигнал.':'Поговори с Мироном на площади: с этого начнётся история.';missionAction=()=>{if(state.quest.firstEcho!=='investigate')talkToMiron();open('battle')};missionLabel=state.quest.firstEcho==='investigate'?'Начать испытание':'К Мирону';}
 else if(!state.quest.cottageRiddleSolved){missionText='Эйра нашла в домике три огня, связанные с металлическим фрагментом. Проверь их последовательность.';missionAction=()=>visit(places.find(p=>p.id==='cottage'));}
 else if(!state.quest.gardenPuzzleSolved){missionText='В Ночном саду Пунь заметил световой узор. Сана ждёт, пока ты разгадаешь последовательность.';missionAction=()=>visit(places.find(p=>p.id==='garden'));}
 else if(!state.quest.gardenEchoResolved){missionText='Рой Эха собрался у семени-памяти. Сана и Пунь готовы помочь в испытании.';missionAction=()=>visit(places.find(p=>p.id==='garden'));}
 else if(!state.quest.teaRecipeSolved){missionText='Семя-память указало на Чайную Марту. Марта, Ива и Ори помогут расшифровать ритм.';missionAction=()=>visit(places.find(p=>p.id==='teahouse'));}
 else if(!state.quest.teaLetterFound){missionText='Настой восстановил сигнал, и Ори нашёл письмо с печатью экспедиции. Вернись в Чайную и прочитай его.';missionAction=()=>visit(places.find(p=>p.id==='teahouse'));}
 else if(!state.quest.archiveRiddleSolved){missionText='Ливия и Элиан нашли в каталоге музыкальный шифр. Восстанови четыре ноты, чтобы открыть архивную полку.';missionAction=()=>visit(places.find(p=>p.id==='library'));}
 else if(!state.quest.archiveGuardianResolved){missionText='Шифр снял печать, но каталог защищает Страж забытых записей. Пройди испытание вместе с Тора и выбранным спутником.';missionAction=()=>visit(places.find(p=>p.id==='library'));}
 else if(!state.quest.archiveLogFound){missionText='Страж отступил. Прочитай восстановленный бортовой журнал и узнай, куда ведёт последний сигнал.';missionAction=()=>visit(places.find(p=>p.id==='library'));}
 else if(!state.quest.shoreRouteChoice){missionText='На Тихом берегу Ян и Рен спорят, как ответить на сигнал. Выбери, кому и как доверить следующий шаг.';missionAction=()=>visit(places.find(p=>p.id==='shore'));}else if(!state.quest.shoreGuardianResolved){missionText='Выбранный способ связи привлёк защитный механизм затонувшего модуля. Заверши испытание и сохрани добытую улику.';missionAction=startShoreBattle;missionLabel='Защитить маяк';}else if(!state.quest.shoreClueFound){missionText='Маяк восстановлен. Вернись к нему и сохрани улику — она определит, какие вопросы можно будет задать в Обсерватории.';missionAction=()=>visit(places.find(p=>p.id==='shore'));}else{missionText='Улика сохранена. Три голоса ведут к Обсерватории — там можно проверить, откуда приходит сигнал.';missionAction=()=>visit(places.find(p=>p.id==='observatory'));}
 mission.append($('span','rpg-pill','ТВОЙ СЛЕДУЮЩИЙ ШАГ'),$('p','',missionText),button(missionLabel,missionAction,true));
 intro.append(mission);panel.append(intro);
 const map=$('div','rpg-map'),svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('class','rpg-map-route');
 const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d','M19 27 Q34 5 47 16 T77 30 Q89 52 83 72 T56 76 Q40 80 27 68 T19 27');path.setAttribute('fill','none');path.setAttribute('stroke','#e8c9ff');path.setAttribute('stroke-width','0.7');path.setAttribute('stroke-dasharray','2 2');svg.append(path);map.append(svg);
 places.forEach(p=>{const unlocked=state.unlocked.includes(p.id),point=$('button','rpg-map-point'+(unlocked?'':' locked'));point.style.left=p.x+'%';point.style.top=p.y+'%';point.disabled=!unlocked;point.append($('strong','',p.icon+' '+p.name),$('small','',unlocked?(state.visited.includes(p.id)?'Знакомое место':'Открыто для посещения'):'Путь пока не найден'));point.onclick=()=>visit(p);map.append(point)});
 panel.append(map);const info=$('div','rpg-card');info.append($('div','rpg-row',''));info.firstChild.append($('b','','⭐ '+state.currency.stars+' звёзд'),$('span','rpg-pill','Уровень '+state.player.level));info.append($('p','rpg-muted','Открыто мест: '+state.unlocked.length+' из '+places.length+'. Следующая история ждёт своего часа.'));panel.append(info);
}
function visit(p){
 if(window.ToraProgression)window.ToraProgression.visitLocation(p.id);
 if(!state.visited.includes(p.id))state.visited.push(p.id);
 state.player.location=p.id;
 characters.filter(ch=>ch.place===p.id).forEach(ch=>{if(!state.met.includes(ch.id)){state.met.push(ch.id);if(!Number.isFinite(Number(state.relationships[ch.id])))state.relationships[ch.id]=1;state.chronicle.push('Влада познакомилась с '+ch.name+'.')}});
 persist();title(p.name,p.desc);
 panel.append($('p','rpg-muted','Место отмечено на карте. Жители могут появляться в своих историях, когда откроется соответствующая глава.'));
 if(p.id==='cottage'&&!state.quest.cottageRiddleSolved){
  const puzzle=$('article','rpg-card');
  puzzle.append($('span','rpg-pill','Глава I · Дом, который помнит чужой голос'),$('h3','','Три огня в окне'),$('p','', 'Эйра напевает подсказку: «Ночь просыпается луной, на небе вспыхивает звезда, и лишь потом загорается фонарь у двери». Повтори три огня по порядку.'),$('p','rpg-muted','Шаг: '+(state.quest.cottageRiddleStep||0)+' / 3'));
  puzzle.append(button('🌙 Луна',()=>solveCottageRiddle('moon')),button('⭐ Звезда',()=>solveCottageRiddle('star')),button('🏮 Фонарь',()=>solveCottageRiddle('lantern')));
  panel.append(puzzle);
 }else if(p.id==='cottage'){
  panel.append($('p','rpg-muted','Эйра доверила Владе старую схему. На металлической кромке Торы заметен едва различимый знак — такой же, как на найденном фрагменте.'));
 }
 if(p.id==='garden'&&!state.quest.gardenPuzzleSolved){
  const puzzle=$('article','rpg-card');
  puzzle.append($('span','rpg-pill','Глава II · Сад, который растёт против карты'),$('h3','','Три искры Пунь'),$('p','', 'Сана замечает, что цветы-фонарики вспыхивают не по сторонам света. Пунь находит подсказку: «Сначала цвет неба перед рассветом, затем первый луч, а последним — свет далёкой звезды». Повтори последовательность.'));
  const row=$('div','rpg-row');
  [['blue','🔹 Синий'],['gold','🌟 Золотой'],['silver','✨ Серебряный']].forEach(([v,l])=>row.append(button(l,()=>gardenPuzzle(v))));
  puzzle.append(row,$('p','rpg-muted','Шаг: '+(state.quest.gardenPuzzleStep||0)+' / 3'));panel.append(puzzle);
 }else if(p.id==='garden'&&!state.quest.gardenEchoResolved){
  panel.append($('p','','Сана удерживает защитный круг, а Пунь замечает движение в корнях. Рой Эха собирается вокруг старого семени.'));
  panel.append(button('⚔ Защитить семя вместе с Саной и Пунем',startGardenBattle,true));
 }else if(p.id==='garden'){
  panel.append($('p','rpg-muted','Сад снова светится ровно. Сана передала Владе семя-память: его знак совпадает с символом на металлическом фрагменте.'));
 }
 if(p.id==='teahouse'&&state.quest.gardenEchoResolved&&!state.quest.teaRecipeSolved){
  const tea=$('article','rpg-card');
  tea.append($('span','rpg-pill','Глава III · Чай для тех, кто не спит'),$('h3','','Настой для тихого сигнала'),
   $('p','','Марта замечает, что после встречи с семенем Тора стала слышать короткий ритм — три ноты, будто кто-то стучит издалека. Ива приносит дорожные ингредиенты, а Ори говорит, что письмо с печатью экспедиции откроется только после того, как сигнал станет ровным.'),
   $('p','rpg-muted','Подсказка Марты: «Сначала успокоим дыхание мятой, затем вспомним ночной сад ягодой и закрепим звук каплей звёздного мёда».'));
  const row=$('div','rpg-row');
  [['mint','🌿 Мята'],['berry','🍇 Лунная ягода'],['honey','🍯 Звёздный мёд']].forEach(([v,l])=>row.append(button(l,()=>solveTeaRecipe(v))));
  tea.append(row,$('p','rpg-muted','Шаг: '+(state.quest.teaRecipeStep||0)+' / 3'));panel.append(tea);
 }else if(p.id==='teahouse'&&state.quest.teaRecipeSolved&&!state.quest.teaLetterFound){
  const letter=$('article','rpg-card');
  letter.append($('span','rpg-pill','Письмо без отправителя'),$('h3','','Печать старой экспедиции'),
   $('p','','Ори осторожно кладёт на стол плотный конверт. Печать совпадает с символом на металлическом фрагменте. На сгибе проступают слова: «Если маяк услышит этот ритм, передайте запись в архив. Не позволяйте ей исчезнуть вместе с кораблём».'),
   $('p','rpg-muted','Тора долго смотрит на печать. «Я знаю этот ритм… но не помню, откуда. И мне страшно, что однажды я вспомню».'));
  letter.append(button('Развернуть письмо',openTeaLetter,true));panel.append(letter);
 }else if(p.id==='teahouse'&&state.quest.teaLetterFound){
  panel.append($('article','rpg-card'));const note=panel.lastChild;
  note.append($('h3','','Что удалось прочитать'),$('p','','В письме упоминается бортовой журнал и архивная копия сигнала. Имя отправителя выгорело, дата повреждена. Но последняя строка читается: «Ищите запись там, где хранятся невозможные воспоминания».'),
   $('p','rpg-muted','Марта просит не торопить Тору. Следующий след ждёт в Библиотеке.'));
  panel.append(button('Отправиться в Библиотеку',()=>visit(places.find(x=>x.id==='library')),true));
 }
 if(p.id==='library'&&state.quest.teaLetterFound&&!state.quest.archiveRiddleSolved){
  const archive=$('article','rpg-card');
  archive.append($('span','rpg-pill','Глава IV · Архив невозможных воспоминаний'),$('h3','','Каталог трёх голосов'),
   $('p','','Ливия узнаёт печать и находит карточку экспедиции. Элиан прикладывает к ней камертон: на полях проступают четыре ноты. «Это не мелодия для концерта, — говорит он. — Так архив проверяет, не перепутали ли запись с чужим воспоминанием».'),
   $('p','rpg-muted','Подсказка: сначала звучит низкая нота, затем две высокие подряд, и в конце снова низкая. Повтори рисунок, не торопясь.'),
   $('p','rpg-muted','Шаг: '+(state.quest.archiveRiddleStep||0)+' / 4'));
  const row=$('div','rpg-row');[['low','🎵 Низкая'],['high','🎶 Высокая']].forEach(([v,l])=>row.append(button(l,()=>solveArchiveRiddle(v))));archive.append(row);panel.append(archive);
 }else if(p.id==='library'&&state.quest.archiveRiddleSolved&&!state.quest.archiveGuardianResolved){
  const archive=$('article','rpg-card');archive.append($('span','rpg-pill','Печать снята'),$('h3','','Страж каталога'),
   $('p','','Полка отходит от стены. Между страницами движется фигура из чернильного света. Страж не злой — он повторяет чужие фразы и не может отличить настоящую запись от подделки. Ливия просит не разрушать его, если получится вернуть ему исходный ритм.'),
   $('p','rpg-muted','Элиан готов сбить защитный такт. Тора предлагает сначала попробовать успокоить эхо.'),button('⚔ Открыть испытание Стража',startArchiveBattle,true));panel.append(archive);
 }else if(p.id==='library'&&state.quest.archiveGuardianResolved&&!state.quest.archiveLogFound){
  const record=$('article','rpg-card');record.append($('span','rpg-pill','Архивная полка открыта'),$('h3','','Бортовой журнал · фрагмент 04'),
   $('p','','Ливия осторожно достаёт тонкую пластину. Элиан восстанавливает последнюю строку: «Корабль вошёл в область обратного света. На борту — экспедиционная группа и хранитель сигнала. Если маяк замолчит, ищите берег, которого нет на карте».'),
   $('p','rpg-muted','В графе экипажа остались только две отметки: одна человеческая подпись выцвела, вторая заменена знаком кошачьей лапы. Тора молчит. Это ещё не ответ — только след.'),
   button('Сохранить запись в летопись',openArchiveLog,true));panel.append(record);
 }else if(p.id==='library'&&state.quest.archiveLogFound){
  const record=$('article','rpg-card');record.append($('h3','','Запись сохранена'),$('p','','Бортовой журнал указывает на Тихий берег — место, которого нет на обычных картах. Ливия передаёт Владе копию сигнала, а Элиан обещает продолжить расшифровку.'),$('p','rpg-muted','Тора просит пока не делать выводов о знаке лапы. Следующая глава начнётся у воды.'));panel.append(record);
 }
 if(p.id==='shore'&&state.quest.archiveLogFound&&!state.quest.shoreRouteChoice){
  const scene=$('article','rpg-card');scene.append($('span','rpg-pill','Глава V · Берег, которого нет на карте'),$('h3','','Три способа ответить'),$('p','','На мокром песке лежит обломок экспедиционного маяка. Ян хочет отправить мощный открытый сигнал: так корабль быстрее услышит зов. Рен возражает — сигнал может разбудить защиту модуля. Из-под обломков доносится слабый стук: возможно, внутри осталась спасательная капсула.'),$('p','rpg-muted','Тора: «Сигнал дрожит. В нём есть пауза, которую я уже слышала… но не здесь».'));
  scene.append(button('Поднять маяк до предела. Пусть ответ услышат далеко.',()=>chooseShoreRoute('open_signal'),true),button('Погасить огни и остаться у обломков. Сначала — тишина.',()=>chooseShoreRoute('quiet_beacon')),button('Разобрать обшивку там, откуда доносится стук.',()=>chooseShoreRoute('rescue_capsule')));panel.append(scene);
 }else if(p.id==='shore'&&state.quest.shoreRouteChoice&&!state.quest.shoreGuardianResolved){
  const labels={open_signal:'Открытый сигнал',quiet_beacon:'Тихий маяк',rescue_capsule:'Спасательная капсула'};panel.append($('article','rpg-card'));panel.lastChild.append($('h3','','Решение принято: '+labels[state.quest.shoreRouteChoice]),$('p','','Ян и Рен поддерживают выбранный план, хотя каждый по-своему оценивает риск. В воде включается древний защитный механизм. Он не понимает, что маяк пытаются восстановить.'),button('⚔ Защитить маяк',startShoreBattle,true));
 }else if(p.id==='shore'&&state.quest.shoreGuardianResolved){
  const clues={open_signal:'В открытом сигнале слышен точный вектор, но ответ приходит с задержкой.',quiet_beacon:'Тихий маяк записал голос, который произносит имя Торы.',rescue_capsule:'В капсуле найден список экипажа и отметка о двух создателях хранительницы.'};panel.append($('article','rpg-card'));panel.lastChild.append($('h3','','Улика с Тихого берега'),$('p','',clues[state.quest.shoreRouteChoice]||'Маяк сохранил фрагмент сигнала.'),$('p','rpg-muted','Эта версия улики останется в хронике и повлияет на то, какие вопросы откроются в Обсерватории.'),button('Сохранить улику и открыть Обсерваторию',openShoreClue,true));
 }
 if(p.id==='shore'&&state.quest.shoreClueFound){
  ['yan','ren'].filter(id=>relationshipLocked(id)&&!state.quest.shoreRepairChoices?.[id]).forEach(id=>{const ch=characters.find(x=>x.id===id),repair=$('article','rpg-card');repair.append($('span','rpg-pill','Личное задание · восстановление доверия'),$('h3','',ch.name+' хочет поговорить'),$('p','',id==='yan'?'Ян не спорит с самим выбором, но хочет понять, почему Влада решила действовать именно так. Он просит не отмахиваться от риска для людей у воды.':'Рен считает, что его предупреждение не услышали. Он готов снова помочь, если Влада признает цену принятого решения.'),button('Выслушать и признать его опасения',()=>resolveShoreRelationship(id,'acknowledge'),true),button('Объяснить свой выбор и взять ответственность',()=>resolveShoreRelationship(id,'explain')));panel.append(repair)});
 }
 panel.append(button('Вернуться к карте',()=>open('map')));
}
function resolveShoreRelationship(id,answer){if(!['yan','ren'].includes(id)||state.quest.shoreRepairChoices?.[id])return;state.quest.shoreRepairChoices=state.quest.shoreRepairChoices||{};state.quest.shoreRepairChoices[id]=answer;recordStoryChoice('chapter-v-repair-'+id,answer,5);state.chronicle.push((id==='yan'?'Ян':'Рен')+' выслушал Владу после решения на берегу. Она '+(answer==='acknowledge'?'признала его опасения.':'объяснила свой выбор и взяла ответственность за последствия.')+' Доверие восстановлено.');completeRelationshipRepair(id);persist();visit(places.find(p=>p.id==='shore'));announce('Разговор завершён. '+(id==='yan'?'Ян':'Рен')+' снова готов помочь.')}
function chooseShoreRoute(choice){if(state.quest.shoreRouteChoice)return;const options={open_signal:{label:'Открытый сигнал',yan:1,ren:-1,enemy:68},quiet_beacon:{label:'Тихий маяк',yan:-1,ren:1,enemy:52},rescue_capsule:{label:'Спасательная капсула',yan:1,ren:1,enemy:60}};const option=options[choice];if(!option)return;state.quest.shoreRouteChoice=choice;recordStoryChoice('chapter-v-shore-route',choice,5);changeRelationship('yan',option.yan,'Ян запомнил решение Влады: '+option.label+'.');changeRelationship('ren',option.ren,'Рен запомнил решение Влады: '+option.label+'.');state.quest.shoreEnemyHp=option.enemy;state.chronicle.push('На Тихом берегу Влада выбрала путь: '+option.label+'. Выбор изменил отношения Яна и Рена и характер сигнала.');persist();visit(places.find(p=>p.id==='shore'));announce('Решение сохранено. Последствия проявятся дальше по истории.')}
function startShoreBattle(){if(!state.quest.shoreRouteChoice||state.quest.shoreGuardianResolved)return;const hp=Number(state.quest.shoreEnemyHp)||60;state.battle={kind:'shore',enemyHp:hp,enemyMaxHp:hp,resolve:2,turn:1,guard:false,intent:'surge',log:['Защитный механизм поднимается из воды. Ян удерживает маяк, Рен закрывает путь от обломков.','Тора: «Он защищает не себя. Он пытается не дать сигналу выйти наружу».'],over:false};persist();open('battle')}
function openShoreClue(){if(!state.quest.shoreGuardianResolved||state.quest.shoreClueFound)return;state.quest.shoreClueFound=true;state.quest.chapter=8;state.quest.shoreClue=state.quest.shoreRouteChoice;state.unlocked=Array.from(new Set([...(state.unlocked||[]),'observatory']));grantSharedReward('rpg:shore-clue:'+state.quest.shoreRouteChoice,30,7);state.chronicle.push('На Тихом берегу Влада сохранила улику: '+({open_signal:'точный вектор сигнала',quiet_beacon:'голос, произнёсший имя Торы',rescue_capsule:'список экипажа и отметку о двух создателях'}[state.quest.shoreRouteChoice])+'.');persist();visit(places.find(p=>p.id==='shore'));announce('Улика сохранена · +7 ⭐ · открыта Обсерватория.')}
function solveArchiveRiddle(answer){
 if(state.quest.archiveRiddleSolved)return;
 const sequence=['low','high','high','low'],step=state.quest.archiveRiddleStep||0;
 if(answer!==sequence[step]){state.quest.archiveRiddleStep=0;persist();visit(places.find(p=>p.id==='library'));announce('Камертон дрогнул. Элиан повторяет рисунок: низкая, высокая, высокая, низкая. Начни сначала.');return}
 state.quest.archiveRiddleStep=step+1;
 if(state.quest.archiveRiddleStep===4){state.quest.archiveRiddleSolved=true;state.quest.chapter=6;state.chronicle.push('Ливия и Элиан помогли Владе восстановить музыкальный шифр каталога. Открыта запечатанная полка экспедиции.');persist();visit(places.find(p=>p.id==='library'));announce('Шифр восстановлен · архивная полка открыта.');}
 else{persist();visit(places.find(p=>p.id==='library'));announce('Нота совпала. Элиан удерживает звучание.');}
}
function startArchiveBattle(){if(!state.quest.archiveRiddleSolved||state.quest.archiveGuardianResolved)return;state.battle={kind:'archive',enemyHp:58,enemyMaxHp:58,resolve:2,turn:1,guard:false,intent:'surge',log:['Страж каталога поднимается из чернильного света. Он повторяет фрагмент сигнала и закрывает путь к журналу.','Элиан: «Не путай громкость с силой. Его ритм сбивается, когда мы отвечаем спокойно».'],over:false};persist();open('battle')}
function openArchiveLog(){if(!state.quest.archiveGuardianResolved||state.quest.archiveLogFound)return;state.quest.archiveLogFound=true;state.quest.chapter=7;state.unlocked=Array.from(new Set([...(state.unlocked||[]),'shore']));grantSharedReward('rpg:archive-log',10,8);state.chronicle.push('В Библиотеке Влада, Ливия и Элиан восстановили фрагмент бортового журнала. След ведёт к Тихому берегу, которого нет на карте.');persist();visit(places.find(p=>p.id==='library'));announce('Запись сохранена · +8 ⭐ · открыт Тихий берег.')}
function solveTeaRecipe(answer){
 if(state.quest.teaRecipeSolved)return;
 const sequence=['mint','berry','honey'],step=state.quest.teaRecipeStep||0;
 if(answer!==sequence[step]){state.quest.teaRecipeStep=0;persist();visit(places.find(p=>p.id==='teahouse'));announce('Настой получился слишком резким. Марта напоминает порядок: мята, лунная ягода, звёздный мёд.');return}
 state.quest.teaRecipeStep=step+1;
 if(state.quest.teaRecipeStep===3){state.quest.teaRecipeSolved=true;state.quest.chapter=5;state.unlocked=Array.from(new Set([...(state.unlocked||[]),'library']));grantSharedReward('rpg:tea-recipe',10,5);state.chronicle.push('В Чайной Марты Влада, Ива и Ори помогли выровнять сигнал Торы. Открыто письмо с печатью старой экспедиции.');persist();visit(places.find(p=>p.id==='teahouse'));announce('Настой готов · +5 ⭐ · открыта Библиотека.')}
 else{persist();visit(places.find(p=>p.id==='teahouse'));announce('Марта кивает: первая нота легла верно.')}
}
function openTeaLetter(){if(state.quest.teaLetterFound)return;state.quest.teaLetterFound=true;state.chronicle.push('Ори передал письмо без отправителя. В нём упоминаются бортовой журнал, архивная копия сигнала и корабль, исчезнувший за горизонтом событий.');persist();visit(places.find(p=>p.id==='teahouse'));announce('Письмо прочитано. Новый след ведёт в Библиотеку.')}
function renderHero(){title('Героиня · Влада','Твоё путешествие начинается с простого снаряжения. Тора всегда рядом, а знакомые жители могут присоединяться к отдельным испытаниям.');const shortcuts=$('section','rpg-profile-shortcuts');shortcuts.append($('div','rpg-profile-shortcuts-head','Быстрый доступ'),$('p','rpg-muted','Все важные разделы путешествия — прямо из профиля.'));const shortcutGrid=$('div','rpg-profile-shortcuts-grid');[['inventory','🎒','Инвентарь'],['shop','🛍️','Магазин'],['people','♡','Персонажи'],['journal','📜','Задания'],['map','🗺️','Карта'],['battle','⚔️','Испытание']].forEach(([tab,icon,label])=>{const b=button(icon+' '+label,()=>open(tab));b.classList.add('rpg-profile-shortcut');shortcutGrid.append(b)});shortcuts.append(shortcutGrid);panel.append(shortcuts);const grid=$('div','rpg-grid'),card=$('article','rpg-card');card.append($('div','rpg-bigicon','',''));card.lastChild.textContent='🌙';card.append($('h3','',state.player.name+' · уровень '+state.player.level),$('p','rpg-muted','Опыт: '+state.player.xp+' / '+(state.player.level*40)));card.append(bar('Здоровье',state.player.hp,state.player.maxHp),bar('Энергия',state.player.energy,state.player.maxEnergy),$('p','rpg-muted','Тора всегда рядом. Активный помощник в испытаниях: '+(characters.find(x=>x.id===state.player.companion)?.name||'Тора')+'.'));grid.append(card);const c=$('article','rpg-card');c.append($('h3','','Снаряжение'),$('p','rpg-muted','Активный спутник: '+(characters.find(x=>x.id===state.player.companion)?.name||'Тора')), $('p','rpg-muted','Одежда: '+Object.values(state.equipment||{}).map(id=>items.find(it=>it.id===id)?.name).filter(Boolean).join(' · '||'') ),$('p','rpg-muted','Защита '+gearBonus('defense')+' · сила импульса +'+gearBonus('attack')));c.append(button('Скачать резервную копию',downloadSave));c.append(button('Отдохнуть в домике · 2 ⭐',()=>{if(state.currency.stars<2){announce('Не хватает звёзд. Выполни задание или найди помощь жителям.');return}if(!spendSharedStars(2)){announce('Не хватает звёзд.');return}state.player.hp=state.player.maxHp;state.player.energy=state.player.maxEnergy;persist();renderHero();announce('Влада отдохнула. Силы восстановлены.')},false,state.currency.stars<2));c.append(button('Новая игра…',newGame));grid.append(c);panel.append(grid)}
function renderPeople(){title('Жители и спутники','Спутник — это не просто кнопка: важны доверие, личная история и то, как вы поступали друг с другом. Тора остаётся рядом всегда.');const grid=$('div','rpg-grid');characters.forEach(ch=>{const card=$('article','rpg-card');card.append($('div','rpg-row',''));card.firstChild.append($('span','rpg-bigicon',''+ch.icon),$('span','rpg-pill',ch.id==='tora'?'Постоянная спутница':ch.combat?'Боевой спутник':'Сюжетный союзник'));card.append($('h3','',ch.name),$('p','rpg-muted',ch.role),$('p','',ch.bio),$('small','rpg-muted','Особый вклад: '+ch.skill));if(ch.id==='tora'){card.append($('p','rpg-muted','Связь: '+relationshipLabel(ch.id)+'. Тора не занимает слот активного помощника.'));card.append(button('Тора всегда рядом',()=>announce('Тора — постоянная спутница и эмоциональный центр команды.'),false,true))}else if(!state.met.includes(ch.id)){card.append($('small','rpg-muted','Знакомство откроется при посещении: '+(places.find(p=>p.id===ch.place)?.name||'позже')))}else{card.append($('p','rpg-muted','Отношения: '+relationshipLabel(ch.id)+' · '+relationshipOf(ch.id)+'/5'));if(ch.combat){if(relationshipLocked(ch.id)){card.append($('p','rpg-muted',state.relationshipBlocks[ch.id]?'Персонаж пока не готов идти с Владой. Сначала нужно исправить отношения в его личной истории.':'Доверия пока недостаточно. Поговори с ним и выполни личное поручение.'));card.append(button('Поговорить и укрепить доверие',()=>{const key='trust-talk:'+ch.id;if(state.relationshipEvents.includes(key))return announce('Вы уже поговорили. Доверие нужно подтвердить поступком в личном задании.');state.relationshipEvents.push(key);changeRelationship(ch.id,1,'Влада нашла время выслушать '+ch.name+'.');renderPeople();announce('Доверие немного выросло. Теперь важно подтвердить его делом.');},false,state.relationshipEvents.includes('trust-talk:'+ch.id)))}else if(state.player.companion===ch.id){card.append(button('✓ Активный спутник',()=>announce(ch.name+' уже путешествует с Владой.'),false,true),button('Отпустить спутника',releaseCompanion))}else{card.append(button('Позвать в команду',()=>selectCompanion(ch.id),true))}}else card.append($('p','rpg-muted','Сюжетная поддержка · '+ch.skill));if(ch.combat)card.append($('p','rpg-muted','Пассивный бонус: '+(companionPassives[ch.id]||'Особая помощь в бою.')),$('small',state.player.companion===ch.id?'rpg-pill rpg-pill-active':'rpg-muted',state.player.companion===ch.id?'Бонус сейчас действует':'Бонус включится, когда позовёшь спутника.'))}grid.append(card)});panel.append(grid)}

function selectCompanion(id){const ch=characters.find(x=>x.id===id);if(!ch||!ch.combat||!state.met.includes(id)||relationshipLocked(id))return announce('Сначала нужно восстановить доверие этого персонажа.');state.player.companion=id;persist();renderPeople();announce(ch.name+' теперь помогает в испытаниях. Тора остаётся рядом.')}function releaseCompanion(){const current=state.player.companion;if(!current||current==='tora')return announce('Сейчас нет активного боевого спутника. Тора по-прежнему рядом.');const ch=characters.find(x=>x.id===current);state.player.companion='tora';persist();renderPeople();announce((ch?.name||'Спутник')+' вернулся к своей истории. Тора остаётся рядом, боевые бонусы спутника отключены.')}function renderInventory(){title('Рюкзак и гардероб','Расходники помогают в дороге, а одежда даёт постоянные боевые бонусы. Надетые вещи можно заменить в любой момент.');const grid=$('div','rpg-grid');if(!state.inventory.length)grid.append($('div','rpg-empty','Рюкзак пока пуст. Загляни в лавку Марты.'));state.inventory.forEach(entry=>{const it=items.find(x=>x.id===entry.id);if(!it)return;const card=$('article','rpg-card');card.append($('div','rpg-inventory-item',''));card.firstChild.append($('span','',it.icon),$('div','',''));card.firstChild.lastChild.append($('b','',it.name+(it.effect==='equipment'?'':' × '+entry.qty)),$('p','rpg-muted',it.desc));if(it.effect==='heal'||it.effect==='energy')card.append(button('Использовать',()=>useItem(it.id),true,state.player.hp===state.player.maxHp&&it.effect==='heal'||state.player.energy===state.player.maxEnergy&&it.effect==='energy'));if(it.effect==='equipment'){const active=state.equipment[it.slot]===it.id;card.append(button(active?'Снять':'Надеть',()=>toggleEquipment(it),true, false));if(active)card.append($('span','rpg-pill','Надето'))}grid.append(card)});const worn=$('article','rpg-card');worn.append($('h3','','Сейчас надето'),$('p','rpg-muted',Object.entries(state.equipment).map(([slot,id])=>{const it=items.find(x=>x.id===id);return (it?it.name:'—')}).join(' · ')));worn.append($('p','rpg-muted','Защита: '+gearBonus('defense')+' · Сила импульса: +'+gearBonus('attack')));panel.append(worn,grid,$('p','rpg-muted','Звёзды: '+state.currency.stars+' ⭐'))}
function gearBonus(stat){return Object.values(state.equipment||{}).reduce((sum,id)=>{const it=items.find(x=>x.id===id);return sum+(it?.[stat]||0)},0)}
function toggleEquipment(it){if(!it||it.effect!=='equipment')return;state.equipment=state.equipment||{};state.equipment[it.slot]=state.equipment[it.slot]===it.id?null:it.id;persist();renderInventory();announce(state.equipment[it.slot]===it.id?'Надето: '+it.name+'.':'Вещь снята.')}

function useItem(id){const it=items.find(x=>x.id===id),entry=state.inventory.find(x=>x.id===id);if(!it||!entry||entry.qty<1)return;if(it.effect==='heal')state.player.hp=Math.min(state.player.maxHp,state.player.hp+it.amount);if(it.effect==='energy')state.player.energy=Math.min(state.player.maxEnergy,state.player.energy+it.amount);entry.qty--;state.inventory=state.inventory.filter(x=>x.qty>0);persist();renderInventory();announce(it.name+' использован.')}
function renderShop(){title('Лавка Марты','Марта расширила лавку: здесь есть дорожные припасы, полезные инструменты и одежда для разных стилей прохождения. Покупки делаются только за игровые звёзды.');const groups=[['Дорожные припасы',items.filter(it=>it.effect==='heal'||it.effect==='energy')],['Одежда и экипировка',items.filter(it=>it.effect==='equipment')],['Особые вещи',items.filter(it=>!['heal','energy','equipment'].includes(it.effect))]];groups.forEach(([heading,list])=>{if(!list.length)return;panel.append($('h3','rpg-shop-heading',heading));const grid=$('div','rpg-grid');list.forEach(it=>{const entry=state.inventory.find(x=>x.id===it.id),owned=entry?.qty||0,active=it.effect==='equipment'&&state.equipment?.[it.slot]===it.id,unique=it.effect==='equipment'||it.effect==='maxhp';const card=$('article','rpg-card rpg-shop-card');card.append($('div','rpg-row',''));card.firstChild.append($('span','rpg-bigicon',it.icon),$('span','rpg-pill',it.type));card.append($('h3','',it.name),$('p','rpg-muted',it.desc),$('b','','⭐ '+it.price));card.append(button(active?'Надето':unique&&owned?'Уже приобретено':'Купить',()=>buy(it),true,state.currency.stars<it.price||unique&&owned>0));grid.append(card)});panel.append(grid)});panel.append($('p','rpg-shop-balance','В кошельке: '+state.currency.stars+' ⭐'))}
function buy(it){if(!it)return;const unique=it.effect==='equipment'||it.effect==='maxhp';if(unique&&state.inventory.some(x=>x.id===it.id))return announce('Эта вещь уже есть в рюкзаке.');if(state.currency.stars<it.price)return announce('Не хватает звёзд.');if(!spendSharedStars(it.price))return announce('Не хватает звёзд.');const entry=state.inventory.find(x=>x.id===it.id);if(entry)entry.qty++;else state.inventory.push({id:it.id,qty:1});if(it.effect==='maxhp'){state.player.maxHp+=it.amount;state.player.hp+=it.amount}persist();renderShop();announce('Покупка завершена: '+it.name+'.')}
function renderJournal(){
 title('Задания и история','История Влады развивается по главам. Найденные улики и завершённые испытания сохраняются в игровом журнале.');
 const chapters=[
  {name:'Пролог · Фонарь, который забыл дорогу',desc:'Помочь Мирону восстановить сигнал площади.',done:!!state.quest.echoResolved},
  {name:'Глава I · Дом, который помнит чужой голос',desc:'Разгадать световую схему Эйры и открыть Ночной сад.',done:!!state.quest.cottageRiddleSolved,open:!!state.quest.echoResolved},
  {name:'Глава II · Сад, который растёт против карты',desc:'Повторить три искры Пунь, защитить семя-память вместе с Саной.',done:!!state.quest.gardenEchoResolved,open:!!state.quest.cottageRiddleSolved},
  {name:'Глава III · Чай для тех, кто не спит',desc:'Приготовить настой, выровнять сигнал Торы и прочитать письмо экспедиции.',done:!!state.quest.teaLetterFound,open:!!state.quest.gardenEchoResolved},
  {name:'Глава IV · Архив невозможных воспоминаний',desc:'Восстановить музыкальный шифр, пройти испытание Стража и прочитать бортовой журнал.',done:!!state.quest.archiveLogFound,open:!!state.quest.teaLetterFound},
  {name:'Глава V · Берег, которого нет на карте',desc:'Выбрать способ ответа на сигнал, защитить маяк и сохранить свою версию улики.',done:!!state.quest.shoreClueFound,open:!!state.quest.archiveLogFound}
 ];
 chapters.forEach((c,i)=>{const card=$('article','rpg-card');card.append($('span','rpg-pill',c.done?'Завершено':c.open||i===0?'В процессе':'Пока закрыто'),$('h3','',c.name),$('p','rpg-muted',c.desc));card.append($('p','',c.done?'✓ Глава завершена.':c.open||i===0?'○ Продолжай исследование гавани.':'🔒 Эта история откроется после предыдущей главы.'));panel.append(card)});
 const log=$('article','rpg-card');log.append($('h3','','История путешествия'));
 (state.chronicle.length?state.chronicle:['Пока здесь только первая страница.']).slice(-12).reverse().forEach(x=>log.append($('p','rpg-muted',x)));
 panel.append(log);
}
function solveCottageRiddle(answer){
 if(state.quest.cottageRiddleSolved)return;
 const sequence=['moon','star','lantern'],step=state.quest.cottageRiddleStep||0;
 if(answer!==sequence[step]){state.quest.cottageRiddleStep=0;persist();visit(places.find(p=>p.id==='cottage'));announce('Огоньки погасли. Эйра тихо повторяет подсказку: луна, звезда, фонарь. Начни последовательность сначала.');return}
 state.quest.cottageRiddleStep=step+1;
 if(state.quest.cottageRiddleStep===3){state.quest.cottageRiddleSolved=true;state.quest.chapter=2;state.unlocked=Array.from(new Set([...(state.unlocked||[]),'garden']));grantSharedReward('rpg:cottage-riddle',10,3);state.chronicle.push('В домике над облаками Влада разгадала световую схему Эйры. Последовательность луны, звезды и фонаря совпала с символом на металлическом фрагменте. Открыта тропа в Ночной сад.');persist();visit(places.find(p=>p.id==='cottage'));announce('Загадка решена · +3 ⭐ · открыта дорога в Ночной сад.')}
 else{persist();visit(places.find(p=>p.id==='cottage'));announce('Верно. Следующий огонь загорается в окне.')}
}
function gardenPuzzle(answer){
 if(state.quest.gardenPuzzleSolved)return;
 const sequence=['blue','gold','silver'],step=state.quest.gardenPuzzleStep||0;
 if(answer!==sequence[step]){state.quest.gardenPuzzleStep=0;persist();announce('Огоньки погасли и вспыхнули снова. Пунь советует начать с цвета предрассветного неба.');visit(places.find(p=>p.id==='garden'));return}
 state.quest.gardenPuzzleStep=step+1;
 if(state.quest.gardenPuzzleStep===3){state.quest.gardenPuzzleSolved=true;state.quest.chapter=3;grantSharedReward('rpg:garden-puzzle',10,4);state.chronicle.push('В Ночном саду Влада повторила последовательность трёх искр. Пунь нашёл под корнями семя-память, и из глубины ответил незнакомый механический ритм.');persist();visit(places.find(p=>p.id==='garden'));announce('Загадка решена · +4 ⭐ · найдено семя-память.')}
 else{persist();visit(places.find(p=>p.id==='garden'));announce('Верно. Следующий огонёк уже просыпается.')}
}
function startGardenBattle(){
 if(!state.quest.gardenPuzzleSolved||state.quest.gardenEchoResolved)return;
 state.battle={kind:'garden',enemyHp:36,enemyMaxHp:36,phase:1,resolve:2,turn:1,guard:false,intent:'surge',log:['Из-под корней поднимается рой Эха. Сана закрывает семя защитным кругом, а Пунь подсвечивает три мерцающих ядра.','Пунь: «Не бей наугад! Когда рой собирается в плотный шар, его ядро уязвимо».'],over:false};
 persist();open('battle');
}
function talkToMiron(){if(state.quest.firstEcho==='available'){state.quest.firstEcho='investigate';state.flags.introSeen=true;state.chronicle.push('Мирон рассказал о фонаре, который перестал узнавать дорогу. Влада согласилась помочь.');persist();announce('Мирон доверил Владе первое поручение.');}}function startBattle(){if(state.quest.firstEcho!=='investigate')return announce('Сначала поговори с Мироном на площади.');if(state.quest.echoResolved)return announce('Это испытание уже завершено. Новые встречи появятся по мере развития истории.');state.battle={enemyHp:48,enemyMaxHp:48,resolve:2,turn:1,guard:false,intent:'surge',log:['У площади дрогнул фонарь. Из тени отделилось Эхо тропы. Оно не нападает первым — оно пытается заглушить сигнал.'],over:false};persist();open('battle')}
function renderBattle(){
 const battleState=state.battle,garden=battleState?.kind==='garden',archive=battleState?.kind==='archive',shore=battleState?.kind==='shore';
 title(garden?'Ночной сад · Рой Эха':archive?'Библиотека · Страж каталога':shore?'Тихий берег · Защитный механизм':'Испытание · Эхо тропы',garden?'Сражение в две фазы. Сана защищает семя, Пунь отмечает уязвимые ядра.':archive?'Страж закрывает доступ к бортовому журналу. Его можно победить или успокоить, восстановив исходный сигнал.':shore?'Защитный механизм пытается заглушить выбранный сигнал. Его можно остановить силой или успокоить.':'Пошаговое столкновение. Противник заранее показывает намерение; можно сражаться или восстановить сигнал мирным путём.');
 if(!battleState){
  if(state.quest.echoResolved)panel.append($('div','rpg-empty','✨ Фонарь снова светит. Мирон открыл дорогу к Домику над облаками.'));
  else if(state.quest.firstEcho==='investigate'){panel.append($('p','rpg-muted','Мирон показал на фонарь. Тора чувствует, что сигнал можно восстановить силой или тихой мелодией.'));
   panel.append(button('⚔ Начать испытание',startBattle,true));
  }else panel.append($('p','rpg-muted','Сначала поговори с Мироном на площади.'));
  panel.append(button('К карте',()=>open('map')));return;
 }
 if(garden&&state.quest.gardenEchoResolved){panel.append($('div','rpg-empty','🌱 Семя-память спасено. Сад снова дышит ровно.'));panel.append(button('К карте',()=>open('map')));return}
 if(archive&&state.quest.archiveGuardianResolved){panel.append($('div','rpg-empty','📚 Страж каталога успокоен. Бортовой журнал ждёт на открытой полке.'));panel.append(button('Вернуться в Библиотеку',()=>visit(places.find(p=>p.id==='library'))));return}if(shore&&state.quest.shoreGuardianResolved){panel.append($('div','rpg-empty','🌊 Маяк восстановлен. Улика ждёт на Тихом берегу.'));panel.append(button('Вернуться на берег',()=>visit(places.find(p=>p.id==='shore'))));return}
 const b=battleState;
 const arena=$('div','rpg-battle');
 const hero=$('article','rpg-combatant');
 hero.append($('div','portrait','🌙'),$('h3','','Влада и Тора'),bar('Здоровье',state.player.hp,state.player.maxHp),bar('Энергия',state.player.energy,state.player.maxEnergy));
 const enemy=$('article','rpg-combatant');
 enemy.append($('div','portrait',garden?(b.phase===1?'🌫️':'🌑'):archive?'📖':shore?'🌊':'🌫️'),$('h3','',garden?(b.phase===1?'Рой Эха · оболочка':'Сердце роя · фаза II'):archive?'Страж каталога':shore?'Защитный механизм':'Эхо тропы'),bar('Целостность',b.enemyHp,b.enemyMaxHp),$('p','rpg-muted','Намерение: '+(b.intent==='surge'?(garden&&b.phase===2?'Готовит двойной импульс':'Готовит сильную волну'):'Собирает туман')));
 arena.append(hero,enemy);panel.append(arena);
 if(b.over){
  panel.append($('div','rpg-empty',b.result==='defeat'?'Влада отступила. Тора, Сана и Пунь укрыли семя и помогли восстановить силы. Прогресс загадки сохранён.':'Испытание завершено. Награда добавлена в летопись.'));
  if(b.result==='defeat')panel.append(button('Попробовать снова',garden?startGardenBattle:archive?startArchiveBattle:shore?startShoreBattle:startBattle,true));
  panel.append(button('Вернуться на карту',()=>open('map')));return;
 }
 const actions=$('div','');
 actions.append(button('✦ Световой импульс · 1 энергия',()=>heroAttack(),true,state.player.energy<1),button('🐈 Успокоить эхо · 2 энергии',()=>calmEcho(),false,state.player.energy<2),button('✨ Собрать свет · +2 энергии',()=>recoverEnergy(),false,state.player.energy>=state.player.maxEnergy),button('🛡️ Защититься',()=>guard()),button('🍵 Настой',()=>useBattleItem('tea'),false,!state.inventory.some(x=>x.id==='tea'&&x.qty>0)));
 const ally=characters.find(x=>x.id===state.player.companion);
 if(ally&&ally.skillType)actions.append(button('✧ '+ally.skill+' · '+ally.skillCost+' энергии',useCompanionSkill,false,state.player.energy<ally.skillCost));
 panel.append(actions);
 const log=$('div','rpg-log');b.log.slice(-7).forEach(x=>log.append($('p','',x)));panel.append(log);
}
function foeTurn(){const b=state.battle;if(!b||b.over)return;const rawDamage=b.intent==='surge'?(b.guard?(b.kind==='garden'&&b.phase===2?7:5):(b.kind==='garden'&&b.phase===2?16:12)):(b.guard?2:6);const passive=companionDefenseBonus(b);const damage=Math.max(1,rawDamage-gearBonus('defense')-passive);b.guard=false;state.player.hp=Math.max(0,state.player.hp-damage);b.log.push((b.intent==='surge'?'Эхо выпускает импульс: ':'Эхо касается света: ')+damage+' урона.');if(state.player.hp<=0){b.over=true;b.result='defeat';b.log.push('Влада отступает. Спутники укрывают семя; можно восстановиться и повторить бой.');state.player.hp=Math.max(1,Math.ceil(state.player.maxHp*.55));state.player.energy=state.player.maxEnergy}else{b.intent=b.intent==='surge'?'gather':'surge';b.log.push(b.intent==='surge'?'Эхо собирает туман и готовит сильную волну.':'Сигнал выравнивается; следующая помеха будет слабее.')}b.turn++;persist();renderBattle()}
function damageEnemy(amount){const b=state.battle;if(!b||b.over)return false;b.enemyHp=Math.max(0,b.enemyHp-amount);if(b.enemyHp>0)return false;if(b.kind==='garden'&&b.phase===1){b.phase=2;b.enemyHp=30;b.enemyMaxHp=30;b.intent='gather';b.log.push('Первая оболочка рассыпается. Из росы собирается Сердце роя — оно защищает семя и готовит двойной импульс.');persist();renderBattle();return true}winBattle(false);return true}
function heroAttack(){const b=state.battle;if(!b||b.over||state.player.energy<1)return;state.player.energy--;const dmg=(b.exposed?28:18)+gearBonus('attack')+companionDamageBonus(b);b.exposed=false;b.log.push('Влада направляет световой импульс. Эхо теряет '+dmg+' целостности.');if(damageEnemy(dmg))return;persist();foeTurn()}
function guard(){const b=state.battle;if(!b||b.over)return;b.guard=true;b.log.push('Тора подсказывает безопасное положение. Следующая волна будет слабее.');foeTurn()}
function recoverEnergy(){const b=state.battle;if(!b||b.over||state.player.energy>=state.player.maxEnergy)return;const gained=Math.min(2,state.player.maxEnergy-state.player.energy);state.player.energy+=gained;b.log.push('Влада собирает рассеянный свет и восстанавливает '+gained+' энергии.');persist();foeTurn()}
function useCompanionSkill(){const b=state.battle,ally=characters.find(x=>x.id===state.player.companion);if(!b||b.over||!ally?.skillType||state.player.energy<ally.skillCost)return;state.player.energy-=ally.skillCost;if(ally.skillType==='guard'){b.guard=true;b.log.push(ally.name+' создаёт защитный заслон.')}if(ally.skillType==='disrupt'){b.intent='gather';b.log.push(ally.name+' сбивает ритм эха: −14 целостности.');if(damageEnemy(14))return}if(ally.skillType==='heal'){state.player.hp=Math.min(state.player.maxHp,state.player.hp+20);b.log.push(ally.name+' восстанавливает 20 здоровья.')}if(ally.skillType==='expose'){b.exposed=true;b.log.push('Пунь подсветил слабое место. Следующая атака Влады усилена.')}if(ally.skillType==='predict'){b.guard=true;b.intent='gather';b.log.push('Северин предсказал движение эха: следующая волна ослаблена.')}persist();foeTurn()}function calmEcho(){const b=state.battle;if(!b||b.over||state.player.energy<2)return;state.player.energy-=2;b.resolve--;b.log.push('Тора мурлычет знакомую мелодию. Осталось восстановить сигнал: '+b.resolve+'.');if(b.resolve<=0)return winBattle(true);persist();foeTurn()}
function useBattleItem(id){const entry=state.inventory.find(x=>x.id===id&&x.qty>0);if(!entry||state.battle.over)return;entry.qty--;state.player.hp=Math.min(state.player.maxHp,state.player.hp+25);state.battle.log.push('Влада выпивает мятный настой и восстанавливает силы.');persist();foeTurn()}
function winBattle(peaceful=false){
 const b=state.battle;b.over=true;b.enemyHp=0;
 if(b.kind==='garden'){
  state.quest.gardenEchoResolved=true;state.quest.chapter=4;
  state.unlocked=Array.from(new Set([...(state.unlocked||[]),'teahouse']));
  grantSharedReward('rpg:garden-battle',40,10);
  state.player.energy=state.player.maxEnergy;state.player.hp=Math.min(state.player.maxHp,state.player.hp+25);
  state.chronicle.push(peaceful?'Влада, Тора, Сана и Пунь успокоили рой и спасли семя-память.':'Влада, Тора, Сана и Пунь победили Сердце роя и спасли семя-память. В его сердцевине звучал механический ритм.');
  b.log.push('Семя-память раскрывается. Внутри — фрагмент звёздного маршрута и короткий механический сигнал, похожий на сердцебиение.');
 }else if(b.kind==='archive'){
  state.quest.archiveGuardianResolved=true;state.quest.chapter=6;
  grantSharedReward('rpg:archive-battle',45,12);
  state.player.energy=state.player.maxEnergy;state.player.hp=Math.min(state.player.maxHp,state.player.hp+25);
  state.chronicle.push(peaceful?'Влада и Тора восстановили исходный ритм Стража каталога. Ливия открыла доступ к бортовому журналу.':'Влада, Тора и Элиан остановили Стража каталога, не повредив архивную полку.');
  b.log.push(peaceful?'Чернильный свет складывается в ровную ноту. Страж освобождает проход.':'Страж рассыпается на страницы и оставляет полку нетронутой.');
 }else if(b.kind==='shore'){
  state.quest.shoreGuardianResolved=true;state.quest.chapter=8;
  grantSharedReward('rpg:shore-battle',35,6);
  state.player.energy=state.player.maxEnergy;state.player.hp=Math.min(state.player.maxHp,state.player.hp+20);
  state.chronicle.push(peaceful?'Влада, Ян и Рен успокоили защитный механизм и восстановили маяк.':'Влада, Ян и Рен остановили защитный механизм и восстановили маяк.');
  b.log.push('Маяк вспыхивает. В воде отражаются три сигнала, и один из них произносит имя Торы.');
 }else{
  state.quest.echoResolved=true;state.quest.firstEcho='complete';
  state.unlocked=Array.from(new Set([...(state.unlocked||[]),'square','cottage']));
  grantSharedReward('rpg:prologue',30,8);
  state.chronicle.push(peaceful?'Влада и Тора восстановили сигнал, успокоив Эхо тропы.':'Влада защитила фонарь и восстановила сигнал.');
  b.log.push(peaceful?'Эхо растворяется в мягком свете. Фонарь снова узнаёт дорогу.':'Эхо отступает. Фонарь снова узнаёт дорогу.');
 }
 
 if(state.player.companion==='sana')state.player.hp=Math.min(state.player.maxHp,state.player.hp+8);b.result='victory';persist();renderBattle();
 announce(b.kind==='garden'?'Рой рассеян · +10 ⭐ · +40 опыта. Открыта Чайная Марты.':b.kind==='archive'?'Страж успокоен · +12 ⭐ · +45 опыта. Журнал доступен.':b.kind==='shore'?'Маяк восстановлен. Вернись на берег за уликой.':'Испытание завершено · +8 ⭐ · +30 опыта. Открыт Домик над облаками.');
}
function downloadSave(){try{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=$('a');a.href=url;a.download='tora-rpg-save-'+new Date().toISOString().slice(0,10)+'.json';a.click();URL.revokeObjectURL(url);announce('Резервная копия сохранения подготовлена.')}catch(e){announce('Не удалось подготовить копию сохранения.')}}
function newGame(){if(!confirm('Начать новое прохождение? Текущая RPG-сохранёнка будет скачана резервной копией и заменена. Память Торы и старые истории гавани не затрагиваются.'))return;try{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=$('a');a.href=url;a.download='tora-rpg-save-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();URL.revokeObjectURL(url)}catch(e){}state=initial();persist();open('map');announce('Новое прохождение началось. Личная память Торы сохранена.')}
renderMap();
})();