"use strict";
const T=window.__TAURI__||{};
const invoke=T.core?.invoke|| (async()=>null);
const listen=T.event?.listen|| (async()=>()=>{});
const currentWindow=T.window?.getCurrentWindow?.();
const $=id=>document.getElementById(id);
const PATHS={play:'M8 5l11 7-11 7z',pause:'M8 5v14M16 5v14',previous:'M6 5v14M19 5L8 12l11 7z',next:'M18 5v14M5 5l11 7-11 7z',note:'M9 18V5l12-2v13M9 18a3 3 0 1 1-3-3h3M21 16a3 3 0 1 1-3-3h3',search:'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',heart:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8',clock:'M12 8v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',cloud:'M6 18h12a4 4 0 0 0 .7-8 7 7 0 0 0-13.4 0A4 4 0 0 0 6 18',list:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',compass:'M16 8l-3 5-5 3 3-5zM22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',plus:'M12 5v14M5 12h14',minus:'M5 12h14',close:'M6 6l12 12M6 18L18 6',user:'M20 21v-2a7 7 0 0 0-14 0v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',volume:'M11 5L6 9H3v6h3l5 4zM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14',repeat:'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3',more:'M5 12h.01M12 12h.01M19 12h.01',trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',external:'M14 3h7v7M21 3L10 14M10 3H3v18h18v-7'};
function icon(name){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.85');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',PATHS[name]||PATHS.note);svg.append(p);return svg;}
Object.assign(PATHS,{expand:'M6 14l6-6 6 6',collapse:'M6 10l6 6 6-6',queue:'M4 6h16M4 12h10M4 18h10M18 14l4 3-4 3z',sliders:'M4 4v16M12 4v16M20 4v16M1 8h6M9 15h6M17 10h6',shuffle:'M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5',refresh:'M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6',chevronLeft:'M15 18l-6-6 6-6',chevronRight:'M9 18l6-6-6-6',arrowLeft:'M19 12H5M12 19l-7-7 7-7',volumeMute:'M11 5L6 9H3v6h3l5 4zM22 9l-6 6M16 9l6 6',loader:'M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83'});
function setHeartState(btn,active,animate=false){
  if(!btn)return;
  btn.classList.add('favorite-btn');
  const wasActive=btn.classList.contains('active');
  const isActive=!!active;
  btn.classList.toggle('active',isActive);
  btn.setAttribute('aria-pressed',String(isActive));
  const isCurrent=btn.id==='currentFavorite'||btn.id==='npFavorite';
  const label=isActive?(isCurrent?'Bỏ yêu thích bài đang phát':'Bỏ yêu thích trên Nimovay'):(isCurrent?'Yêu thích bài đang phát':'Yêu thích trên Nimovay');
  btn.setAttribute('aria-label',label);
  btn.title=label;
  if(animate&&isActive&&!wasActive&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    btn.classList.remove('heart-pop');
    void btn.offsetWidth;
    btn.classList.add('heart-pop');
    const clear=()=>btn.classList.remove('heart-pop');
    btn.addEventListener('animationend',clear,{once:true});
    setTimeout(clear,260);
  }
}
document.querySelectorAll('[data-icon]').forEach(e=>e.replaceChildren(icon(e.dataset.icon)));
function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function button(label,ico,callback,cls='icon-button'){const b=element('button',cls);b.type='button';b.title=label;b.setAttribute('aria-label',label);if(ico)b.append(icon(ico));else b.textContent=label;b.addEventListener('click',callback);return b;}
function safeUrl(raw,art=false){try{const u=new URL(raw);if(u.protocol!=='https:')return null;return (art ? /(^|\.)sndcdn\.com$/.test(u.hostname) : u.hostname==='soundcloud.com')?u.href:null;}catch{return null;}}
function artwork(track,cls='track-art'){
  const box=element('div',cls);
  const seed=String(track?.id||track?.title||'Nimovay');
  const hue=[...seed].reduce((hash,char)=>(hash*31+char.charCodeAt(0))%360,0);
  box.style.setProperty('--cover-hue',String((hue*137.508)%360));
  box.append(icon('note'));
  const safe=safeUrl(track?.artwork_url,true);
  if(safe){
    const img=new Image();img.alt='';img.loading='lazy';img.decoding='async';
    img.src=safe.replace(/-large(?=\.[a-z]+(?:\?|$))/i,'-t500x500');
    img.addEventListener('error',()=>box.replaceChildren(icon('note')),{once:true});box.replaceChildren(img);
  }
  return box;
}
const fmt=seconds=>{const n=Math.max(0,Math.floor(Number(seconds)||0));return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`;};
let state={queue:[],index:null,current:null,favorites:[],recent:[],playlists:[],playing:false,loading:false,source:'system',volume:.7};
let view='discover',tracks=[],remotePlaylists=[],currentPlaylist=null,query='',hasMore=false,requestVersion=0;
let toastTimer,pollTimer,tickTimer,trackForPlaylist=null,lastPlayerId=null,queueSignature='',stateReceivedAt=performance.now(),seeking=false;
let timerMode='',navigationSignature='',renderedTracksKey='',transportSignature='',refreshPending=null,libraryRefreshPending=false;
let remoteLikes=[],likesUser=null,likesFetchedAt=0,likesHasMore=false,likesOffset=0,favoriteFilter='all',collectionFilter='all',discoverMood='lofi chill';
const discoveryCache=new Map();
function favoriteTracks(){const local=state.favorites,remote=likesUser===state.user?.id?remoteLikes:[];const items=favoriteFilter==='island'?local:favoriteFilter==='soundcloud'?remote:[...local,...remote];return [...new Map(items.map(t=>[t.id,t])).values()];}
function updateFavoriteCount(){textIfChanged('favoriteCount',new Set([...state.favorites,...(likesUser===state.user?.id?remoteLikes:[])].map(t=>t.id)).size);}
function textIfChanged(id,value){const node=$(id);const text=String(value??'');if(node.textContent!==text)node.textContent=text;}
function toast(text){$('toast').textContent=String(text);$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4000);}
function status(text,error=false,retry=false){const box=$('status');box.replaceChildren();box.hidden=!text;box.classList.toggle('error',error);if(text)box.append(document.createTextNode(String(text)));if(retry)box.append(button('Thử lại',null,()=>loadCurrent(),'quiet'));}
function favorite(id){return state.favorites.some(t=>t.id===id);}
async function action(action,args={}){try{const value=await invoke('music_action',{action,trackId:null,ids:null,value:null,name:null,...args});if(value)acceptState(value);return value;}catch(e){toast(String(e));throw e;}}
function fire(action,args={}){actionCall(action,args).catch(()=>{});}
async function actionCall(name,args){return action(name,args);}
function empty(text,actionLabel,callback){const e=element('div','empty');e.append(icon('note'),element('span','',text));if(actionLabel)e.append(button(actionLabel,null,callback,'secondary'));return e;}
function setHeading(eyebrow,title,description){$('sectionEyebrow').textContent=eyebrow;$('sectionTitle').textContent=title;$('sectionDescription').textContent=description;}
function renderLocalNavigation(){
  const key=JSON.stringify([view,currentPlaylist,state.playlists.map(p=>[p.id,p.title,p.tracks?.length,p.tracks?.[0]?.artwork_url])]);if(key===navigationSignature)return;navigationSignature=key;
  const host=$('localPlaylists');host.replaceChildren();
  for(const p of state.playlists){const b=button(p.title,null,()=>navigate('local_playlist',p.id),'nav-item nav-playlist');b.dataset.playlist=p.id;const meta=element('span','nav-playlist-meta');meta.append(element('strong','',p.title),element('small','',`${p.tracks?.length||0} bài hát`));b.replaceChildren(artwork(p.tracks?.[0]||p),meta);b.classList.toggle('active',view==='local_playlist'&&currentPlaylist===p.id);host.append(b);}
}
function renderTracks(){if(view==='discover')renderCollectionCards();renderedTracksKey=JSON.stringify(tracks);const host=$('results');host.className='results';host.replaceChildren();$('playAll').hidden=tracks.length===0;$('heroPlay').disabled=view!=='discover'||!tracks.length;$('loadMore').hidden=!hasMore||!['search','sc_likes','favorites'].includes(view);textIfChanged('resultCount',tracks.length?`${tracks.length} bài`:'');if(!tracks.length){
  if(view==='favorites'){
    if(favoriteFilter==='soundcloud'&&!state.user){host.append(empty('Bạn chưa kết nối tài khoản nhạc. Bạn vẫn nghe được bài đã lưu trên máy; kết nối để đồng bộ bài đã thích.','Kết nối tài khoản nhạc',openAccount));return;}
    if(favoriteFilter!=='all'){host.append(empty('Chưa có bài yêu thích trong bộ lọc này.','Xem tất cả nguồn',()=>{favoriteFilter='all';document.querySelectorAll('[data-favorite-filter]').forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.favoriteFilter==='all')));tracks=favoriteTracks();hasMore=likesHasMore;renderTracks();}));return;}
    host.append(empty('Chưa có bài yêu thích. Bấm hình trái tim ở bất kỳ bài hát nào để lưu lại.','Khám phá nhạc',()=>navigate('discover')));return;
  }
  if(view==='recent'){host.append(empty('Bạn chưa nghe bài nào gần đây.','Khám phá nhạc',()=>navigate('discover')));return;}
  if(view==='local_playlist'){host.append(empty('Playlist này chưa có bài hát.','Tìm bài hát',()=>$('searchInput').focus()));return;}
  if(view==='discover'){host.append(empty('Chưa tải được danh sách đề xuất.','Tải lại',()=>$('reloadView').click()));return;}
  host.append(empty('Chưa có bài hát nào trong mục này.','Khám phá nhạc',()=>navigate('discover')));return;
}
  tracks.forEach((t,i)=>host.append(createTrackRow(t,i,tracks)));
}
function createTrackRow(t,i,collection=tracks,cardMode=false){
  const row=element('div','track-row');row.dataset.track=String(t.id);row.classList.toggle('current',state.current?.id===t.id);row.tabIndex=0;row.setAttribute('role','group');row.setAttribute('aria-label',`Phát ${t.title} — ${t.artist}`);row.addEventListener('click',e=>{if(!e.target.closest('button,a,input'))playTrack(t,false,collection);});row.addEventListener('keydown',e=>{if(e.target===row&&(e.key==='Enter'||e.code==='Space')){e.preventDefault();e.stopPropagation();playTrack(t,false,collection);}});
    const play=button(`Phát ${t.title}`,null,()=>playTrack(t,true,collection));play.className='row-play';play.dataset.position=String(i+1);play.replaceChildren(element('span','track-number',i+1),icon(state.current?.id===t.id&&state.playing?'pause':'play'));
    const meta=element('div','track-meta');const title=button(t.title,null,()=>playTrack(t,false,collection),'track-title');const artist=Number.isSafeInteger(t.artist_id)&&t.artist_id>0?button(t.artist,null,()=>window.openMusicArtist?.(t.artist_id),'track-artist artist-link'):element('span','track-artist',t.artist);meta.append(title,artist);if(t.is_go_plus){const badge=element('span','go-badge','NGHE THỬ');meta.append(badge);}
    const heart=button('Yêu thích trên Nimovay','heart',()=>fire('favorite',{trackId:t.id}));heart.dataset.favorite=String(t.id);setHeartState(heart,favorite(t.id),false);
    const more=button(`Tùy chọn ${t.title}`,'more',event=>openMenu(event,t));
    if(cardMode){const coverStage=element('div','cover-stage');coverStage.append(artwork(t),play);row.append(coverStage,meta,element('span','track-time',fmt(t.duration_ms/1000)),heart,more);}
    else{row.append(play,artwork(t),meta,element('span','track-time',fmt(t.duration_ms/1000)),heart,more);}
    return row;
}

function recommendationSection(title,description,items=[]){
  const section=element('section','recommendation-section');
  const heading=element('div','section-heading');
  const text=element('div');text.append(element('h2','',title),element('p','',description));
  const rail=element('div','discovery-grid recommendation-rail');
  rail.setAttribute('aria-label',title);
  const controls=element('div','section-actions');
  for(const [label,direction] of [['Trước',-1],['Tiếp',1]]){
    const control=button(`${label} · ${title}`,direction<0?'chevronLeft':'chevronRight',()=>rail.scrollBy({left:direction*rail.clientWidth*.8,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
    controls.append(control);
  }
  heading.append(text,controls);section.append(heading,rail);
  items.slice(0,12).forEach((t,i)=>rail.append(createTrackRow(t,i,items,true)));
  return {section,rail};
}
async function loadRecommendations(ticket){
  const host=$('recommendationSections');host.replaceChildren();
  if(view!=='discover'||ticket!==requestVersion)return;
  if(state.recent.length){
    host.append(recommendationSection('Nghe lại những giai điệu quen','Những bài bạn vừa nghe trên Nimovay.',state.recent).section);
  }
  const groups=[
    ['vietnam indie','Một chút Indie Việt','Những giọng ca và câu chuyện gần gũi.'],
    ['chill electronic','Đổi nhịp cùng Electronic','Thêm năng lượng cho khoảng thời gian của bạn.'],
    ['piano ambient','Dịu lại cùng Piano','Không gian nhẹ nhàng để tập trung và nghỉ ngơi.'],
    ['lofi chill','Chậm lại một chút','Lofi & Chill cho những phút thảnh thơi.']
  ];
  for(const [mood,title,description] of groups){
    if(mood===discoverMood)continue;
    if(view!=='discover'||ticket!==requestVersion)return;
    const {section,rail}=recommendationSection(title,description);
    rail.append(empty('Đang tìm giai điệu…'));host.append(section);
    async function fill(){
      rail.setAttribute('aria-busy','true');
      try{
        const cached=discoveryCache.get(mood);
        const result=cached&&Date.now()-cached.at<600000?cached.value:await invoke('music_catalog',{section:'discover',query:mood,offset:0,playlistId:null});
        if(!result)throw new Error('Chưa nhận được đề xuất.');
        discoveryCache.set(mood,{at:Date.now(),value:result});
        if(view==='discover')renderCollectionCards();
        if(view!=='discover'||ticket!==requestVersion||!section.isConnected)return;
        const items=[...new Map((result.tracks||[]).map(t=>[t.id,t])).values()];
        rail.replaceChildren();
        items.slice(0,12).forEach((t,i)=>rail.append(createTrackRow(t,i,items,true)));
        if(!items.length)rail.append(empty('Chưa có bài trong tuyển chọn này.'));
      }catch(error){
        if(view==='discover'&&ticket===requestVersion&&section.isConnected){
          rail.replaceChildren(empty('Chưa tải được tuyển chọn này.','Thử lại',()=>fill()));
        }
      }finally{rail.removeAttribute('aria-busy');}
    }
    await fill();
  }
}
const discoverExtraCache=new Map();
function syncPillIndicator(container,indicatorId,activeSelector){
  const box=typeof container==='string'?$(container):container;
  const pill=$(indicatorId);
  if(!box||!pill)return;
  const active=box.querySelector(activeSelector);
  if(!active||!active.offsetWidth){pill.style.opacity='0';return;}
  pill.style.opacity='1';
  pill.style.width=`${active.offsetWidth}px`;
  pill.style.transform=`translateX(${active.offsetLeft}px)`;
}
function syncGenrePill(){syncPillIndicator($('moodBar')?.querySelector('.genre-chips'),'genrePillIndicator','button[aria-pressed="true"]');}
function renderResumeShelf(){
  const host=$('resumeShelf');
  if(!host)return;
  if(view!=='discover'||!Array.isArray(state.recent)||!state.recent.length){host.hidden=true;host.replaceChildren();return;}
  host.hidden=false;
  host.replaceChildren();
  const heading=element('div','shelf-heading');
  const titleBox=element('div','shelf-title-wrap');
  titleBox.append(element('h3','','Tiếp tục nghe'));
  const actions=element('div','shelf-actions');
  const allBtn=button('Xem tất cả',null,()=>navigate('recent'),'shelf-more');
  const rail=element('div','discover-rail resume-rail');
  rail.setAttribute('aria-label','Tiếp tục nghe');
  const scrollStep=dir=>rail.scrollBy({left:dir*Math.max(220,rail.clientWidth*.75),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  actions.append(allBtn,button('Trước · Tiếp tục nghe','chevronLeft',()=>scrollStep(-1),'icon-button shelf-scroll'),button('Tiếp · Tiếp tục nghe','chevronRight',()=>scrollStep(1),'icon-button shelf-scroll'));
  heading.append(titleBox,actions);
  state.recent.slice(0,12).forEach(t=>{
    const card=element('article','resume-card');
    card.dataset.track=String(t.id);
    card.classList.toggle('current',state.current?.id===t.id);
    const savedPos=Number(state.resume_positions?.[String(t.id)]??(state.last_track_id===t.id?state.last_position_secs:0));
    const shouldResume=Number.isFinite(savedPos)&&savedPos>=3;
    const isCurrentPlaying=state.current?.id===t.id&&state.playing;
    const playLabel=isCurrentPlaying?`Tạm dừng ${t.title}`:(shouldResume?`Tiếp tục phát ${t.title} từ ${fmt(savedPos)}`:`Phát ${t.title}`);
    const primaryBtn=button(playLabel,null,()=>playTrack(t,true,state.recent,shouldResume),'resume-primary');
    const coverWrap=element('div','discover-cover');
    const playBadge=element('span','cover-play-badge');
    playBadge.setAttribute('aria-hidden','true');
    playBadge.append(icon(isCurrentPlaying?'pause':'play'));
    coverWrap.append(artwork(t,'discover-art'),playBadge);
    const copy=element('span','resume-primary-copy');
    copy.append(
      element('span','discover-card-title',t.title),
      shouldResume?element('span','resume-badge',`Tiếp tục · ${fmt(savedPos)}`):element('span','resume-badge resume-badge-play','Phát ngay')
    );
    primaryBtn.replaceChildren(coverWrap,copy);
    const foot=element('div','resume-card-foot');
    if(Number.isSafeInteger(t.artist_id)&&t.artist_id>0){
      const artistBtn=button(t.artist,null,()=>window.openMusicArtist?.(t.artist_id),'resume-artist-btn artist-link');
      artistBtn.setAttribute('aria-label',`Mở trang nghệ sĩ ${t.artist}`);
      artistBtn.title=`Mở trang nghệ sĩ ${t.artist}`;
      foot.append(artistBtn);
    }else{
      foot.append(element('span','resume-artist-text',t.artist||'Nimovay'));
    }
    card.append(primaryBtn,foot);
    rail.append(card);
  });
  host.append(heading,rail);
}
function discoverShelf(title,subtitle,actionLabel,onAction){
  const section=element('section','discover-shelf');
  const heading=element('div','shelf-heading');
  const titleBox=element('div','shelf-title-wrap');
  titleBox.append(element('h3','',title));
  if(subtitle)titleBox.append(element('span','shelf-sub',subtitle));
  const rail=element('div','discover-rail');
  rail.setAttribute('aria-label',title);
  const actions=element('div','shelf-actions');
  if(actionLabel&&onAction)actions.append(button(actionLabel,null,onAction,'shelf-more'));
  const scrollStep=dir=>rail.scrollBy({left:dir*Math.max(240,rail.clientWidth*.8),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  actions.append(button(`Trước · ${title}`,'chevronLeft',()=>scrollStep(-1),'icon-button shelf-scroll'),button(`Tiếp · ${title}`,'chevronRight',()=>scrollStep(1),'icon-button shelf-scroll'));
  heading.append(titleBox,actions);
  section.append(heading,rail);
  return {section,rail};
}
async function cachedCatalog(key,args){
  const hit=discoverExtraCache.get(key);
  if(hit&&Date.now()-hit.at<600000)return hit.value;
  const val=await invoke('music_catalog',args);
  if(val)discoverExtraCache.set(key,{at:Date.now(),value:val});
  return val;
}
async function loadDiscoverShelves(ticket){
  const host=$('discoverShelves');
  if(!host)return;
  host.replaceChildren();
  if(view!=='discover'||ticket!==requestVersion)return;
  const seed=state.favorites[0]||state.recent[0]||null;
  const [playlistsRes,relatedRes,trendingRes,artistsRes]=await Promise.allSettled([
    cachedCatalog(`pl:${discoverMood}`,{section:'discover_playlists',query:discoverMood,offset:0,playlistId:null}),
    seed?cachedCatalog(`rel:${seed.id}`,{section:'related',query:String(seed.id),offset:0,playlistId:seed.id}):Promise.resolve(null),
    cachedCatalog('trending',{section:'trending',query:null,offset:0,playlistId:null}),
    cachedCatalog(`art:${discoverMood}`,{section:'discover_artists',query:discoverMood,offset:0,playlistId:null})
  ]);
  if(view!=='discover'||ticket!==requestVersion||!host.isConnected)return;
  const plVal=playlistsRes.status==='fulfilled'?playlistsRes.value:null;
  if(Array.isArray(plVal?.playlists)&&plVal.playlists.length){
    const {section,rail}=discoverShelf('Playlist theo tâm trạng','Tuyển tập công khai phù hợp với thể loại đang chọn');
    plVal.playlists.slice(0,12).forEach(p=>{
      const card=element('article','discover-card discover-playlist-card card-stack');
      card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label',`Mở playlist ${p.title}`);
      const open=()=>navigate('remote_playlist',p.id);
      card.addEventListener('click',open);
      card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.code==='Space'){e.preventDefault();open();}});
      const cover=element('div','discover-cover');
      cover.append(artwork({id:p.id,artwork_url:p.artwork_url},'discover-art'));
      const meta=element('div','discover-card-meta');
      meta.append(element('strong','discover-card-title',p.title),element('span','discover-card-sub',`${p.track_count||0} bài · ${p.creator||'SoundCloud'}`));
      card.append(cover,meta);rail.append(card);
    });
    host.append(section);
  }
  const relVal=relatedRes.status==='fulfilled'?relatedRes.value:null;
  if(seed&&(relVal?.section==='related'||Number(relVal?.seed_id)===Number(seed.id))&&Array.isArray(relVal?.tracks)&&relVal.tracks.length){
    const relTracks=[...new Map(relVal.tracks.map(t=>[t.id,t])).values()].slice(0,12);
    const {section,rail}=discoverShelf(`Nghe thêm từ "${seed.title}"`,'Bài hát liên quan từ thư viện bạn vừa nghe hoặc đã thích');
    relTracks.forEach(t=>{
      const card=element('article','discover-card discover-track-card');
      card.dataset.track=String(t.id);
      card.classList.toggle('current',state.current?.id===t.id);
      card.tabIndex=0;card.setAttribute('role','group');card.setAttribute('aria-label',`Phát ${t.title} — ${t.artist}`);
      card.addEventListener('click',e=>{if(!e.target.closest('button,a'))playTrack(t,false,relTracks);});
      card.addEventListener('keydown',e=>{if(e.target===card&&(e.key==='Enter'||e.code==='Space')){e.preventDefault();playTrack(t,false,relTracks);}});
      const cover=element('div','discover-cover');
      cover.append(artwork(t,'discover-art'),button(`Phát ${t.title}`,state.current?.id===t.id&&state.playing?'pause':'play',()=>playTrack(t,true,relTracks),'cover-play-btn'));
      const meta=element('div','discover-card-meta');
      meta.append(button(t.title,null,()=>playTrack(t,false,relTracks),'discover-card-title'),element('span','discover-card-sub',t.artist||'SoundCloud'));
      card.append(cover,meta);rail.append(card);
    });
    host.append(section);
  }
  const trVal=trendingRes.status==='fulfilled'?trendingRes.value:null;
  if(trVal?.section==='trending'&&Array.isArray(trVal?.tracks)&&trVal.tracks.length){
    const trTracks=[...new Map(trVal.tracks.map(t=>[t.id,t])).values()].slice(0,12);
    const {section,rail}=discoverShelf('Thịnh hành trên SoundCloud','Bảng xếp hạng công khai đang được nghe nhiều');
    trTracks.forEach(t=>{
      const card=element('article','discover-card discover-track-card');
      card.dataset.track=String(t.id);
      card.classList.toggle('current',state.current?.id===t.id);
      card.tabIndex=0;card.setAttribute('role','group');card.setAttribute('aria-label',`Phát ${t.title} — ${t.artist}`);
      card.addEventListener('click',e=>{if(!e.target.closest('button,a'))playTrack(t,false,trTracks);});
      card.addEventListener('keydown',e=>{if(e.target===card&&(e.key==='Enter'||e.code==='Space')){e.preventDefault();playTrack(t,false,trTracks);}});
      const cover=element('div','discover-cover');
      cover.append(artwork(t,'discover-art'),button(`Phát ${t.title}`,state.current?.id===t.id&&state.playing?'pause':'play',()=>playTrack(t,true,trTracks),'cover-play-btn'));
      const meta=element('div','discover-card-meta');
      meta.append(button(t.title,null,()=>playTrack(t,false,trTracks),'discover-card-title'),element('span','discover-card-sub',t.artist||'SoundCloud'));
      card.append(cover,meta);rail.append(card);
    });
    host.append(section);
  }
  const artVal=artistsRes.status==='fulfilled'?artistsRes.value:null;
  const artistMap=new Map();
  for(const t of [...state.favorites,...state.recent]){
    if(Number.isSafeInteger(t.artist_id)&&t.artist_id>0&&t.artist&&!artistMap.has(t.artist_id)){
      artistMap.set(t.artist_id,{id:t.artist_id,username:t.artist,avatar_url:t.artwork_url,followers_count:0,track_count:0});
    }
  }
  if(Array.isArray(artVal?.artists)){
    for(const a of artVal.artists){
      if(Number.isSafeInteger(a.id)&&a.id>0&&!artistMap.has(a.id))artistMap.set(a.id,a);
    }
  }
  const artists=[...artistMap.values()].slice(0,12);
  if(artists.length){
    const {section,rail}=discoverShelf('Khám phá nghệ sĩ','Mở hồ sơ và những bài nổi bật của nghệ sĩ');
    artists.forEach(a=>{
      const card=button(`Mở nghệ sĩ ${a.username}`,null,()=>window.openMusicArtist?.(a.id),'discover-card discover-artist-card');
      const avatar=artwork({id:a.id,artwork_url:a.avatar_url},'discover-art artist-avatar');
      const name=element('strong','discover-card-title',a.username);
      const sub=element('span','discover-card-sub',a.followers_count?`${Number(a.followers_count).toLocaleString('vi')} theo dõi`:'Nghệ sĩ');
      card.replaceChildren(avatar,name,sub);
      rail.append(card);
    });
    host.append(section);
  }
}
function renderPlaylists(){const host=$('results');host.className='playlist-grid';host.replaceChildren();$('playAll').hidden=true;$('loadMore').hidden=true;if(!remotePlaylists.length){host.append(empty('Chưa có playlist trong tài khoản nhạc.'));return;}for(const p of remotePlaylists){const b=button(p.title,null,()=>navigate('remote_playlist',p.id),'playlist-card');b.replaceChildren(artwork(p),element('h3','',p.title),element('p','',`${p.track_count||0} bài · ${p.creator||'Tài khoản nhạc'}`));host.append(b);}}
const collectionMoods=[['lofi chill','Lofi & Chill'],['vietnam indie','Indie Việt'],['chill electronic','Electronic'],['piano ambient','Piano & Ambient']];
function chooseCollection(mood){discoverMood=mood;document.querySelectorAll('[data-discover]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.discover===mood)));syncGenrePill();navigate('discover');}
function renderCollectionCards(){
  const host=$('collectionCards');host.replaceChildren();
  for(const [mood,title] of collectionMoods){
    const items=discoveryCache.get(mood)?.value?.tracks||[];
    const card=element('article','collection-card');
    const open=button(`Mở tuyển chọn ${title}`,null,()=>chooseCollection(mood),'collection-open');
    const mosaic=element('div','collection-art');
    (items.length?items.slice(0,4):[{id:mood}]).forEach(t=>mosaic.append(artwork(t)));
    open.replaceChildren(mosaic);
    const play=button(`Phát tuyển chọn ${title}`,'play',()=>{if(items[0])playTrack(items[0],false,items);},'collection-play');play.disabled=!items.length;
    const artWrap=element('div','collection-art-wrap');artWrap.append(open,play);
    const meta=button(`Mở tuyển chọn ${title}`,null,()=>chooseCollection(mood),'collection-meta');
    meta.replaceChildren(element('strong','',title),element('small','',items.length?`${items.length} bài · Nimovay tuyển chọn`:'Khám phá tuyển chọn'));
    card.append(artWrap,meta);host.append(card);
  }
}
function renderLibraryCollections(){
  const host=$('results');host.className='playlist-grid';host.replaceChildren();
  const showLocal=collectionFilter==='all'||collectionFilter==='island';
  const showRemote=collectionFilter==='all'||collectionFilter==='soundcloud';
  let shown=0;
  if(showLocal){
    for(const p of state.playlists){const b=button(p.title,null,()=>navigate('local_playlist',p.id),'playlist-card');b.replaceChildren(artwork(p.tracks?.[0]||p),element('h3','',p.title),element('p','',`${p.tracks?.length||0} bài · Trên máy`));host.append(b);shown++;}
  }
  if(showRemote){
    for(const p of remotePlaylists){const b=button(p.title,null,()=>navigate('remote_playlist',p.id),'playlist-card');b.replaceChildren(artwork(p),element('h3','',p.title),element('p','',`${p.track_count||0} bài · Tài khoản nhạc`));host.append(b);shown++;}
  }
  if(showRemote&&!state.user&&collectionFilter==='soundcloud'){
    host.append(empty('Chưa kết nối tài khoản nhạc. Bạn vẫn tạo và phát được playlist trên máy; kết nối để đồng bộ playlist từ tài khoản.','Kết nối tài khoản nhạc',openAccount));
    return;
  }
  if(shown===0){
    if(collectionFilter==='island'){
      host.append(empty('Chưa có playlist trên máy. Hãy tạo playlist đầu tiên của bạn.','Tạo playlist',newPlaylist));
    }else if(collectionFilter==='soundcloud'){
      host.append(empty('Tài khoản nhạc chưa có playlist nào.',null,null));
    }else{
      host.append(empty('Chưa có playlist nào trong thư viện.','Tạo playlist',newPlaylist));
    }
    return;
  }
  if(showLocal){
    const create=button('Tạo playlist','plus',newPlaylist,'playlist-card collection-create');host.append(create);
  }
}
async function navigate(next,id=null){window.closeMusicSettings?.();requestVersion++;view=next;currentPlaylist=id;hasMore=false;$('loadMore').hidden=true;$('playAll').hidden=true;textIfChanged('resultCount','');$('hero').hidden=next!=='discover';$('moodBar').hidden=next!=='discover';document.querySelectorAll('[data-main-rail]').forEach(b=>b.hidden=next!=='discover');$('recommendationSections').hidden=next!=='discover';$('recommendationSections').replaceChildren();$('discoverShelves').hidden=next!=='discover';if(next!=='discover'){$('discoverShelves').replaceChildren();$('resumeShelf').hidden=true;}else{renderResumeShelf();}$('favoriteFilters').hidden=next!=='favorites';$('collectionFilters').hidden=next!=='collections';document.querySelectorAll('[data-nav]').forEach(b=>b.classList.toggle('active',b.dataset.nav===next));renderLocalNavigation();status('');$('content').scrollTop=0;
  document.body.dataset.musicView=next;$('discoveryCollections').hidden=next!=='discover';$('trackListHeading').hidden=['collections','sc_playlists'].includes(next);$('trackListHeading').querySelector('h3').textContent=next==='discover'?'Gợi ý theo thể loại':'Bài hát';if(next==='discover')requestAnimationFrame(syncGenrePill);
  if(next==='collections'){setHeading('THƯ VIỆN','Playlist & album','Quản lý playlist lưu trên máy và bộ sưu tập từ tài khoản nhạc theo bộ lọc nguồn.');tracks=[];renderLibraryCollections();if(state.user&&remotePlaylists.length===0){invoke('music_catalog',{section:'playlists',query:null,offset:0,playlistId:null}).then(r=>{if(view==='collections'&&Array.isArray(r?.playlists)){remotePlaylists=r.playlists;renderLibraryCollections();}}).catch(()=>{});}}
  else if(next==='discover'){setHeading('NIMOVAY','Khám phá','');const ticket=requestVersion+1;await loadCurrent();if(view==='discover'&&ticket===requestVersion){loadDiscoverShelves(ticket);loadRecommendations(ticket);}}
  else if(next==='favorites'){setHeading('THƯ VIỆN CỦA BẠN','Những bài bạn yêu thích','Bài lưu trên Nimovay và bài đã thích từ tài khoản nhạc, trong cùng một nơi.');tracks=favoriteTracks();hasMore=likesHasMore&&favoriteFilter!=='island';renderTracks();if(state.user&&(!likesFetchedAt||likesUser!==state.user.id||Date.now()-likesFetchedAt>300000))await loadCurrent();}
  else if(next==='recent'){setHeading('THƯ VIỆN NIMOVAY','Nghe gần đây','Tiếp tục những giai điệu bạn vừa nghe.');tracks=state.recent;renderTracks();}
  else if(next==='local_playlist'){const p=state.playlists.find(p=>p.id===id);setHeading('PLAYLIST NIMOVAY',p?.title||'Playlist','Playlist lưu trên máy của bạn.');tracks=p?.tracks||[];renderTracks();}
  else if(next==='search'){setHeading('KẾT QUẢ TÌM KIẾM',query,'Kết quả trong Nimovay · Bấm tên để phát.');await loadCurrent();}
  else if(next==='remote_playlist'){setHeading('PLAYLIST CÔNG KHAI','Trong playlist','Playlist công khai trên SoundCloud.');tracks=[];$('results').replaceChildren();await loadCurrent();}
  else{setHeading('THƯ VIỆN KẾT NỐI',next==='sc_likes'?'Bài bạn đã thích':'Playlist & album','Thư viện tài khoản nhạc của bạn.');tracks=[];$('results').replaceChildren();if(!state.user){$('playAll').hidden=true;$('results').append(empty('Kết nối tài khoản nhạc để mở thư viện của bạn.','Kết nối tài khoản nhạc',openAccount));}else await loadCurrent();}
}
async function loadCurrent(append=false){const ticket=++requestVersion;status('Đang tìm giai điệu…');$('loadMore').disabled=true;
  try{let section=view==='discover'?'discover':view==='search'?(/^https:\/\//i.test(query)?'resolve':'search'):['sc_likes','favorites'].includes(view)?'likes':view==='sc_playlists'?'playlists':'playlist';const cached=section==='discover'?discoveryCache.get(discoverMood):null;const result=cached&&Date.now()-cached.at<600000?cached.value:await invoke('music_catalog',{section,query:view==='discover'?discoverMood:view==='search'?query:null,offset:append?(section==='likes'?likesOffset:tracks.length):0,playlistId:view==='remote_playlist'?Number(currentPlaylist):null});if(ticket!==requestVersion)return;if(!result)throw new Error('Không nhận được dữ liệu nhạc.');status('');if(section==='playlists'){remotePlaylists=result.playlists||[];renderPlaylists();}else{if(section==='likes'){likesOffset=(append?likesOffset:0)+(result.tracks||[]).length;remoteLikes=append?[...new Map([...remoteLikes,...(result.tracks||[])].map(t=>[t.id,t])).values()]:result.tracks||[];likesUser=state.user?.id;likesFetchedAt=Date.now();likesHasMore=!!result.has_more;tracks=view==='favorites'?favoriteTracks():remoteLikes;updateFavoriteCount();}else{tracks=append?[...tracks,...(result.tracks||[])]:result.tracks||[];if(section==='discover')discoveryCache.set(discoverMood,{at:Date.now(),value:result});}hasMore=section==='likes'?likesHasMore:!!result.has_more;renderTracks();}}
  catch(error){if(ticket!==requestVersion)return;status(String(error),true,true);if(!append&&view!=='favorites'){tracks=[];renderTracks();}}
  finally{if(ticket===requestVersion)$('loadMore').disabled=false;}
}
async function playTrack(track,toggle=false,collection=tracks,resume=false){
  try{if(state.current?.id===track.id){if(!state.playing||toggle)await action('play_pause');return;}
    const index=collection.findIndex(t=>t.id===track.id),start=Math.max(0,index-30);
    const ids=collection.slice(start,start+200).map(t=>t.id);if(!ids.includes(track.id))ids.unshift(track.id);
    await action('play',{trackId:track.id,ids:ids.slice(0,200),name:resume?'resume':null});
  }catch(error){status(`Không phát được bài: ${String(error)}`,true);}
}
function openMenu(event,t){event.stopPropagation();const menu=$('contextMenu');menu.replaceChildren();const add=(label,ico,cb)=>menu.append(button(label,ico,()=>{menu.hidden=true;cb();}));add('Phát tiếp','next',()=>fire('play_next',{trackId:t.id}));add('Thêm vào hàng đợi','plus',()=>fire('enqueue',{trackId:t.id}));add('Thêm vào playlist','list',()=>{trackForPlaylist=t.id;openAddDialog();});add(favorite(t.id)?'Bỏ yêu thích trên Nimovay':'Yêu thích trên Nimovay','heart',()=>fire('favorite',{trackId:t.id}));
  if(state.user)add(t.liked?'Bỏ thích trong tài khoản nhạc':'Thích trong tài khoản nhạc','cloud',async()=>{try{await invoke('music_like_soundcloud',{trackId:t.id,liked:!t.liked});t.liked=!t.liked;toast('Đã cập nhật thư viện tài khoản');}catch(e){toast(String(e));}});
  const link=safeUrl(t.permalink_url);if(link)add('Mở trang bài hát','external',()=>{invoke('music_open_track',{url:link}).catch(e=>toast(String(e)));});
  menu.hidden=false;const rect=event.currentTarget.getBoundingClientRect();menu.style.left=`${Math.max(8,Math.min(innerWidth-menu.offsetWidth-8,rect.right-menu.offsetWidth))}px`;menu.style.top=`${Math.max(8,Math.min(innerHeight-menu.offsetHeight-116,rect.bottom+5))}px`;menu.querySelector('button')?.focus();}
function openAddDialog(){const box=$('playlistChoices');box.replaceChildren();for(const p of state.playlists){box.append(button(p.title,'list',async()=>{try{await action('add_playlist',{trackId:trackForPlaylist,name:p.id});$('addDialog').close();toast('Đã thêm vào playlist');if(view==='local_playlist')navigate(view,currentPlaylist);}catch{}},'nav-item'));}if(!state.playlists.length)box.append(element('p','','Tạo playlist đầu tiên để lưu bài hát này.'));$('addDialog').showModal();}
function openAccount(){$('accountDialog').showModal();renderAccount();}
function renderAccount(){
  const busy=!!state.auth_busy, connected=!!state.user;
  $('accountName').textContent=state.user?.username||'Kết nối';
  $('account').classList.toggle('connected',connected);
  $('account').setAttribute('aria-label',connected?`Tài khoản ${state.user.username}`:'Kết nối tài khoản nhạc');
  $('accountDialogTitle').textContent=connected?`Xin chào, ${state.user.username}`:'Kết nối với Nimovay';
  $('loginState').textContent=busy?'Đang chờ xác nhận trên trình duyệt. Bạn có thể hủy bên dưới.':connected?'Đã kết nối · Thư viện tài khoản đã sẵn sàng.':'Chưa kết nối · Bạn vẫn có thể khám phá và nghe nhạc.';
  $('loginState').dataset.state=busy?'waiting':connected?'connected':'idle';
  $('login').hidden=connected;$('login').disabled=busy;
  $('login').setAttribute('aria-busy',String(busy));
  $('disconnect').hidden=!connected&&!busy;
  $('disconnect').textContent=busy?'Hủy đăng nhập':'Ngắt kết nối tài khoản';
}

function renderQueue(){const key=JSON.stringify([state.queue.map(t=>[t.id,t.title,t.artist]),state.index]);if(key===queueSignature)return;queueSignature=key;const list=$('queueList');list.replaceChildren();$('queueCount').textContent=String(state.queue.length);state.queue.forEach((t,i)=>{const row=element('div','queue-item');row.classList.toggle('current',i===state.index);const meta=element('div','track-meta');meta.append(button(t.title,null,()=>fire('play_index',{value:i}),'track-title'),element('span','track-artist',t.artist));row.append(artwork(t),meta);if(i!==state.index)row.append(button(`Xóa ${t.title} khỏi hàng đợi`,'close',()=>fire('remove_queue',{value:i})));list.append(row);});if(!state.queue.length)list.append(empty('Hàng đợi đang trống.'));}
function updatePosition(){if(seeking||document.hidden)return;const duration=Number(state.duration)||(state.current?.duration_ms||0)/1000;const pos=Math.max(0,Math.min(duration,(Number(state.position)||0)+(state.playing&&!state.loading?(performance.now()-stateReceivedAt)/1000:0)));textIfChanged('elapsed',fmt(pos));textIfChanged('duration',fmt(duration));const seekValue=String(duration>0?Math.round(pos/duration*1000):0);if($('seek').value!==seekValue)$('seek').value=seekValue;$('seek').disabled=!state.current||!duration;syncNowLyrics(pos);}
function acceptState(value){const old=state.current?.id,wasPlaying=state.playing;state={...state,...value};stateReceivedAt=performance.now();window.syncMusicSettings?.();syncTimers();if(document.hidden){transportSignature='';return;}const visualKey=JSON.stringify([state.current,state.playing,state.loading,state.error,state.quality,state.volume,state.repeat,state.shuffle,state.source,state.user,state.auth_busy]);const transportChanged=visualKey!==transportSignature;transportSignature=visualKey;if(!transportChanged&&!value.queue&&!value.favorites&&!value.recent&&!value.playlists){updatePosition();return;}const t=state.current;renderAccount();if(value.playlists)renderLocalNavigation();if(value.queue||value.index!==undefined)renderQueue();
  if(likesUser!==state.user?.id){remoteLikes=[];likesFetchedAt=0;likesHasMore=false;likesUser=state.user?.id;}
  updateFavoriteCount();$('playbackError').hidden=!state.error;textIfChanged('playbackError',state.error||'');
  textIfChanged('currentTitle',t?.title||'Chưa có bài đang phát');const link=safeUrl(t?.permalink_url);if(link){if($('currentTitle').getAttribute('href')!==link)$('currentTitle').href=link;}else $('currentTitle').removeAttribute('href');textIfChanged('currentArtist',state.loading?'Đang tải nhạc…':t?.artist||'Chọn một bài để bắt đầu');
  if(t?.id!==lastPlayerId){lastPlayerId=t?.id;const art=artwork(t,'cover-placeholder');art.id='currentCover';$('currentCover').replaceWith(art);document.querySelectorAll('.track-row,.resume-card,.discover-track-card').forEach(row=>row.classList.toggle('current',Number(row.dataset.track)===t?.id));}
  const playIcon=state.loading?'loader':(state.playing?'pause':'play');const playBtn=$('playPause');playBtn.dataset.icon=playIcon;playBtn.classList.toggle('is-playing',!state.loading&&!!state.playing);playBtn.classList.toggle('is-loading',!!state.loading);playBtn.disabled=!t||state.loading;playBtn.setAttribute('aria-pressed',String(!state.loading&&!!state.playing));playBtn.setAttribute('aria-busy',String(!!state.loading));playBtn.setAttribute('aria-label',state.loading?'Đang tải bài hát':(state.playing?'Tạm dừng':'Phát'));playBtn.title=playBtn.getAttribute('aria-label');$('currentFavorite').disabled=!t;setHeartState($('currentFavorite'),!!t&&favorite(t.id),!!value.favorites);if($('shuffle')){$('shuffle').setAttribute('aria-pressed',String(!!state.shuffle));$('shuffle').classList.toggle('is-on',!!state.shuffle);}$('repeat').setAttribute('aria-pressed',String(!!state.repeat));$('repeat').classList.toggle('is-on',!!state.repeat);$('volume').value=Math.round((state.volume??.7)*100);$('source').value=state.source;
  $('quality').hidden=!state.quality;textIfChanged('quality',String(state.quality||'').includes('PREVIEW')?'NGHE THỬ 30 GIÂY':state.quality);$('quality').classList.toggle('preview',String(state.quality).includes('PREVIEW'));
  if(transportChanged||old!==t?.id||wasPlaying!==state.playing){
    document.querySelectorAll('.track-row').forEach(row=>{const current=Number(row.dataset.track)===t?.id;row.classList.toggle('current',current);const b=row.querySelector('.row-play');b.replaceChildren(element('span','track-number',b.dataset.position),icon(current&&state.playing?'pause':'play'));});
    document.querySelectorAll('.resume-card,.discover-track-card').forEach(card=>{const current=Number(card.dataset.track)===t?.id;card.classList.toggle('current',current);const b=card.querySelector('.cover-play-btn,.cover-play-badge');if(b)b.replaceChildren(icon(current&&state.playing?'pause':'play'));const p=card.querySelector('.resume-primary');if(p){const tr=state.recent.find(x=>String(x.id)===card.dataset.track);if(tr){const sp=Number(state.resume_positions?.[String(tr.id)]??(state.last_track_id===tr.id?state.last_position_secs:0));const sr=Number.isFinite(sp)&&sp>=3;const lbl=current&&state.playing?`Tạm dừng ${tr.title}`:(sr?`Tiếp tục phát ${tr.title} từ ${fmt(sp)}`:`Phát ${tr.title}`);p.setAttribute('aria-label',lbl);p.title=lbl;}}});
  }
  if(value.favorites)document.querySelectorAll('[data-favorite]').forEach(b=>setHeartState(b,favorite(Number(b.dataset.favorite)),true));
  if(state.error&&state.error!==value._previousError){if(state.error!==acceptState.lastError)toast(state.error);}acceptState.lastError=state.error;
  const nextTracks=view==='favorites'&&(value.favorites||transportChanged)?favoriteTracks():view==='local_playlist'&&value.playlists?(state.playlists.find(p=>p.id===currentPlaylist)?.tracks||[]):view==='recent'&&value.recent?state.recent:null;
  if(nextTracks&&JSON.stringify(nextTracks)!==renderedTracksKey){tracks=nextTracks;renderTracks();}
  if(view==='discover'&&(value.recent||old!==t?.id))renderResumeShelf();
  textIfChanged('navQueueCount',state.queue.length);renderNowPlaying();if(view==='collections'&&value.playlists)renderLibraryCollections();updatePosition();if(old!==t?.id&&view==='recent'&&!value.recent)refresh();
}
async function refresh(full=true){
  if(refreshPending){if(full)libraryRefreshPending=true;return refreshPending;}
  refreshPending=(async()=>{try{const value=await invoke('music_state',{full});if(value)acceptState(value);}catch(e){if(!document.hidden)status(String(e),true);}finally{refreshPending=null;if(libraryRefreshPending){libraryRefreshPending=false;refresh(true);}}})();
  return refreshPending;
}
function syncTimers(){
  const mode=document.hidden?'hidden':state.playing&&!state.loading?'playing':'idle';
  if(mode===timerMode)return;timerMode=mode;clearInterval(pollTimer);clearInterval(tickTimer);
  if(mode!=='hidden')pollTimer=setInterval(()=>refresh(false),mode==='playing'?5000:30000);
  if(mode==='playing')tickTimer=setInterval(updatePosition,500);
}
$('currentTitle').addEventListener('click',event=>{event.preventDefault();toggleNowPlaying(true);});
$('searchForm').addEventListener('submit',event=>{event.preventDefault();query=$('searchInput').value.trim();if(query)navigate('search');});
document.querySelectorAll('[data-query]').forEach(b=>b.addEventListener('click',()=>{$('searchInput').value=b.dataset.query;query=b.dataset.query;navigate('search');}));
document.querySelectorAll('[data-discover]').forEach(b=>b.addEventListener('click',()=>{discoverMood=b.dataset.discover;document.querySelectorAll('[data-discover]').forEach(chip=>chip.setAttribute('aria-pressed',String(chip===b)));syncGenrePill();navigate('discover');}));
document.querySelectorAll('[data-favorite-filter]').forEach(b=>b.addEventListener('click',()=>{favoriteFilter=b.dataset.favoriteFilter;document.querySelectorAll('[data-favorite-filter]').forEach(chip=>chip.setAttribute('aria-pressed',String(chip===b)));tracks=favoriteTracks();hasMore=likesHasMore&&favoriteFilter!=='island';renderTracks();if(favoriteFilter==='soundcloud'&&!state.user)status('Bạn chưa kết nối tài khoản nhạc — bấm Kết nối để xem bài đã thích từ tài khoản.');else status('');}));
document.querySelectorAll('[data-collection-filter]').forEach(b=>b.addEventListener('click',()=>{collectionFilter=b.dataset.collectionFilter;document.querySelectorAll('[data-collection-filter]').forEach(chip=>chip.setAttribute('aria-pressed',String(chip===b)));renderLibraryCollections();}));
document.querySelectorAll('[data-main-rail]').forEach(b=>b.addEventListener('click',()=>$('results').scrollBy({left:Number(b.dataset.mainRail)*$('results').clientWidth*.8,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})));
$('heroPlay').addEventListener('click',()=>{if(tracks[0])playTrack(tracks[0]);});
$('reloadView').addEventListener('click',()=>{const btn=$('reloadView');btn.setAttribute('aria-busy','true');let task;if(view==='discover'){discoveryCache.clear();discoverExtraCache.clear();task=loadCurrent().then(()=>{if(view==='discover')return Promise.all([loadDiscoverShelves(requestVersion),loadRecommendations(requestVersion)]);});}else if(view==='favorites'){likesFetchedAt=0;task=navigate('favorites');}else if(['recent','local_playlist'].includes(view)){task=refresh().then(()=>navigate(view,currentPlaylist));}else if(view==='artist'){task=window.openMusicArtist?.(currentPlaylist);}else task=loadCurrent();Promise.resolve(task).finally(()=>btn.removeAttribute('aria-busy'));});
document.querySelectorAll('[data-nav]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.nav)));
$('loadMore').addEventListener('click',()=>loadCurrent(true));$('playAll').addEventListener('click',()=>{if(tracks[0])fire('play',{trackId:tracks[0].id,ids:tracks.slice(0,200).map(t=>t.id)});});
$('account').addEventListener('click',openAccount);$('login').addEventListener('click',async()=>{if(state.auth_busy)return;state.auth_busy=true;renderAccount();try{await invoke('music_login');await refresh();}catch(e){state.auth_busy=false;renderAccount();toast(String(e));}});$('disconnect').addEventListener('click',async()=>{try{await invoke('music_disconnect');await refresh();toast('Đã ngắt kết nối tài khoản');}catch(e){toast(String(e));}});
$('clearCache').addEventListener('click',()=>action('clear_cache').then(()=>toast('Đã dọn cache; giữ tệp đang phát')).catch(()=>{}));
function newPlaylist(){ $('playlistName').value='';$('playlistDialog').showModal();$('playlistName').focus();}
$('newPlaylist').addEventListener('click',()=>{trackForPlaylist=null;newPlaylist();});$('cancelPlaylist').addEventListener('click',()=>$('playlistDialog').close());$('createForTrack').addEventListener('click',()=>{$('addDialog').close();newPlaylist();});
$('playlistForm').addEventListener('submit',async event=>{event.preventDefault();const name=$('playlistName').value.trim();if(!name)return;try{await action('new_playlist',{name});$('playlistDialog').close();if(trackForPlaylist)openAddDialog();else navigate('local_playlist',state.playlists.at(-1)?.id);}catch{}});
$('currentFavorite').addEventListener('click',()=>{if(state.current)fire('favorite',{trackId:state.current.id});});if($('shuffle'))$('shuffle').addEventListener('click',()=>fire('shuffle'));$('playPause').addEventListener('click',()=>fire('play_pause'));$('previous').addEventListener('click',()=>fire('prev'));$('next').addEventListener('click',()=>fire('next'));$('repeat').addEventListener('click',()=>fire('repeat'));
$('seek').addEventListener('input',()=>{seeking=true;const duration=Number(state.duration)||(state.current?.duration_ms||0)/1000;$('elapsed').textContent=fmt(Number($('seek').value)/1000*duration);});$('seek').addEventListener('change',()=>{const duration=Number(state.duration)||(state.current?.duration_ms||0)/1000;seeking=false;fire('seek',{value:Number($('seek').value)/1000*duration});});
$('volume').addEventListener('change',()=>fire('volume',{value:Number($('volume').value)/100}));$('source').addEventListener('change',()=>fire('source',{name:$('source').value}));
function toggleQueue(force){const show=force??$('queuePanel').hidden;$('queuePanel').hidden=!show;$('toggleQueue').setAttribute('aria-expanded',String(show));}
$('toggleQueue').addEventListener('click',()=>toggleQueue());$('closeQueue').addEventListener('click',()=>toggleQueue(false));
$('close').addEventListener('click',()=>currentWindow?.close());$('minimize').addEventListener('click',()=>currentWindow?.minimize());
$('licenses').addEventListener('click',async()=>{try{$('licenseText').textContent=await(await fetch('music-licenses.txt')).text();$('licenseDialog').showModal();}catch(e){toast(String(e));}});
document.addEventListener('click',e=>{if(!$('contextMenu').contains(e.target))$('contextMenu').hidden=true;});
document.addEventListener('keydown',event=>{if(event.key==='Escape')$('contextMenu').hidden=true;const editable=event.target.closest('input,textarea,select,button,[role="button"],[role="tab"]')||document.querySelector('dialog[open]');if(!editable&&event.key==='/'){event.preventDefault();$('searchInput').focus();}if(!editable&&event.code==='Space'){event.preventDefault();if(state.current)fire('play_pause');}});
document.addEventListener('visibilitychange',()=>{syncTimers();if(!document.hidden)refresh();});
listen('island-music-state',event=>{if(event.payload)acceptState(event.payload);}).catch(()=>{});
refresh().then(()=>navigate('discover'));syncTimers();

const eqNames=['32','64','125','250','500','1k','2k','4k','8k','16k'];
function renderEq(){
  $('eqEnabled').checked=!!state.eq_enabled;
  $('eqBands').replaceChildren();
  const gains=state.eq_gains||Array(10).fill(0);
  eqNames.forEach((label,i)=>{
    const row=element('label','eq-band');const output=element('output','',String(gains[i]||0));
    const slider=element('input');slider.type='range';slider.min='-12';slider.max='12';slider.step='1';slider.value=gains[i]||0;slider.setAttribute('aria-label',`EQ ${label} Hz`);
    slider.addEventListener('input',()=>{output.textContent=slider.value;});slider.addEventListener('change',saveEq);
    row.append(output,slider,element('span','',label));$('eqBands').append(row);
  });
}
async function saveEq(){
  const gains=Array.from($('eqBands').querySelectorAll('input')).map(e=>Number(e.value));
  try{const value=await invoke('music_set_eq',{enabled:$('eqEnabled').checked,gains});if(value)acceptState(value);}catch(e){toast(String(e));renderEq();}
}
$('openEq').addEventListener('click',()=>{renderEq();$('eqDialog').showModal();});
$('eqEnabled').addEventListener('change',saveEq);
$('eqPreset').addEventListener('change',()=>{const presets={flat:[0,0,0,0,0,0,0,0,0,0],bass:[6,5,4,2,0,-1,-1,0,1,1],voice:[-3,-2,-1,0,2,3,4,3,0,-1],bright:[-2,-1,0,0,0,1,2,3,4,4]};const values=presets[$('eqPreset').value];$('eqBands').querySelectorAll('input').forEach((e,i)=>{e.value=values[i];e.parentElement.querySelector('output').textContent=String(values[i]);});saveEq();});

let nowPlayingSignature='',nowLyricsKey='',nowLyricsLines=[],nowLyricsIndex=-2;
const nowLyricsCache=new Map();
function toggleNowPlaying(show){
  $('nowPlaying').hidden=!show;$('openNowPlaying').setAttribute('aria-expanded',String(show));
  if(show){toggleQueue(false);renderNowPlaying();requestAnimationFrame(()=>syncPillIndicator(document.querySelector('.np-tabs'),'npTabIndicator','button[aria-selected="true"]'));$('closeNowPlaying').focus();}
  else $('openNowPlaying').focus();
}
function renderNowPlaying(){
  if($('nowPlaying').hidden)return;
  const t=state.current;
  textIfChanged('npTitle',t?.title||'Chưa có bài đang phát');textIfChanged('npArtist',t?.artist||'Chọn một bài trong Khám phá để bắt đầu');
  textIfChanged('npQuality',state.quality||'');$('npQuality').hidden=!state.quality;
  $('npFavorite').disabled=!t;setHeartState($('npFavorite'),!!t&&favorite(t.id),true);
  const signature=JSON.stringify([t?.id,t?.artwork_url,state.queue,state.index]);
  if(signature!==nowPlayingSignature){
    nowPlayingSignature=signature;$('npCover').replaceChildren(artwork(t));textIfChanged('npQueueCount',state.queue.length);
    const host=$('npQueue');host.replaceChildren();
    state.queue.forEach((track,i)=>{
      const row=element('div','queue-item');row.classList.toggle('current',i===state.index);
      const meta=element('div','track-meta');meta.append(button(track.title,null,()=>fire('play_index',{value:i}),'track-title'),element('span','track-artist',track.artist));
      row.append(artwork(track),meta,element('span','track-time',fmt(track.duration_ms/1000)));host.append(row);
    });
    if(!state.queue.length)host.append(empty('Hàng đợi đang trống.'));
  }
  if(!$('npLyrics').hidden)loadNowLyrics();
}
function selectNowTab(tab){
  const lyrics=tab==='lyrics';$('npLyrics').hidden=!lyrics;$('npQueue').hidden=lyrics;
  $('npLyricsTab').setAttribute('aria-selected',String(lyrics));$('npQueueTab').setAttribute('aria-selected',String(!lyrics));
  requestAnimationFrame(()=>syncPillIndicator(document.querySelector('.np-tabs'),'npTabIndicator','button[aria-selected="true"]'));
  if(lyrics)loadNowLyrics();
}
async function loadNowLyrics(){
  const t=state.current,key=t?`${t.id}|${t.title}|${t.artist}`:'';
  if(key===nowLyricsKey)return;
  nowLyricsKey=key;nowLyricsLines=[];nowLyricsIndex=-2;
  const host=$('npLyrics');host.replaceChildren(element('p','',t?'Đang tìm lời bài hát…':'Chọn một bài hát để xem lời.'));
  if(!t)return;
  let request=nowLyricsCache.get(key);
  if(!request){
    request=invoke('fetch_lyrics_smart',{title:t.title,artist:t.artist,durationSecs:t.duration_ms/1000,forceRefresh:false});
    nowLyricsCache.set(key,request);
    if(nowLyricsCache.size>20)nowLyricsCache.delete(nowLyricsCache.keys().next().value);
  }
  try{
    const result=await request;
    if(nowLyricsKey!==key||`${state.current?.id}|${state.current?.title}|${state.current?.artist}`!==key)return;
    nowLyricsLines=(result?.lines||[]).filter(line=>Number.isFinite(line.time)&&typeof line.text==='string').slice(0,2000).map(line=>({time:Math.max(0,line.time),text:line.text.slice(0,1000)})).sort((a,b)=>a.time-b.time);
    host.replaceChildren();
    if(!nowLyricsLines.length)host.append(element('p','','Chưa tìm thấy lời cho bài hát này. Bạn vẫn có thể nghe nhạc và xem hàng đợi.'));
    nowLyricsLines.forEach((line,i)=>{const p=element('p','',line.text);p.dataset.time=String(line.time);p.tabIndex=0;p.setAttribute('role','button');p.setAttribute('aria-label',`Phát từ ${fmt(line.time)}: ${line.text}`);p.onclick=()=>fire('seek',{value:line.time});p.onkeydown=e=>{if(e.key==='Enter'||e.code==='Space'){e.preventDefault();fire('seek',{value:line.time});}};host.append(p);});
    updatePosition();
  }catch{
    nowLyricsCache.delete(key);if(nowLyricsKey!==key)return;
    host.replaceChildren(element('p','','Chưa tải được lời bài hát.'),button('Thử lại',null,()=>{nowLyricsKey='';loadNowLyrics();},'secondary'));
  }
}
function syncNowLyrics(pos){
  if($('nowPlaying').hidden||$('npLyrics').hidden||!nowLyricsLines.length)return;
  let index=-1;for(let i=0;i<nowLyricsLines.length&&nowLyricsLines[i].time<=pos;i++)index=i;
  if(index===nowLyricsIndex)return;nowLyricsIndex=index;
  $('npLyrics').querySelectorAll('[data-time]').forEach((p,i)=>p.classList.toggle('current',i===index));
  const line=$('npLyrics').querySelector('.current');if(line)$('npLyrics').scrollTo({top:Math.max(0,line.offsetTop-$('npLyrics').offsetTop-$('npLyrics').clientHeight*.4),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
$('openNowPlaying').onclick=()=>toggleNowPlaying(true);$('closeNowPlaying').onclick=()=>toggleNowPlaying(false);
$('npQueueTab').onclick=()=>selectNowTab('queue');$('npLyricsTab').onclick=()=>selectNowTab('lyrics');
[$('npQueueTab'),$('npLyricsTab')].forEach((b,i)=>b.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();selectNowTab(i===0?'lyrics':'queue');(i===0?$('npLyricsTab'):$('npQueueTab')).focus();}}));
$('npFavorite').onclick=()=>{if(state.current)fire('favorite',{trackId:state.current.id});};
$('navQueue').onclick=()=>toggleQueue();$('navAudio').onclick=()=>{renderEq();$('eqDialog').showModal();};
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('nowPlaying').hidden&&!document.querySelector('dialog[open]'))toggleNowPlaying(false);});
// Compact browse order: title, genres, playlist cards, then the track table.
$('content').querySelector('.section-heading').after($('moodBar'));
const npTabsBox=document.querySelector('.np-tabs');if(npTabsBox&&!$('npTabIndicator')){const ind=element('span','tab-pill-indicator');ind.id='npTabIndicator';ind.setAttribute('aria-hidden','true');npTabsBox.prepend(ind);}
requestAnimationFrame(syncGenrePill);
window.addEventListener('resize',()=>{syncGenrePill();syncPillIndicator(npTabsBox,'npTabIndicator','button[aria-selected="true"]');});
