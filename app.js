// MOOD CUP — 로컬 데모. 외부 요청이나 위치 권한이 필요하지 않습니다.
const $ = s => document.querySelector(s);
const app = $('#app'), modal = $('dialog');
const purposes = ['독서','데이트','모임','공부·작업','디저트'];
const moods = ['조용한','아늑한','미니멀','빈티지','우드톤'];
const areas = ['연남동','연트럴파크','홍대입구역'];
const icon = k => '<svg aria-hidden="true"><use href="#'+k+'"/></svg>';
const action = (key,cls,html) => '<button class="'+cls+'" data-do="'+key+'">'+html+'</button>';
const bar = text => '<div class="bar"><button class="hit" aria-label="뒤로가기" data-do="back">'+icon('back')+'</button>'+text+'</div>';
const photo = (c,k) => '<span class="photo '+k+'" role="img" aria-label="'+c.name+' 공간"></span>';
const empty = (title,desc,extra='') => '<div class="empty">'+icon('cat-search')+'<h2>'+title+'</h2><p>'+desc+'</p>'+extra+'</div>';
const base = {page:'home',area:0,near:true,filters:[],map:false,id:0,listY:0,y:0,query:''};
let state = {...base}, draft = [];
const area = () => areas[state.area];
const tagList = c => '<div class="tags">'+c.tags.map(x=>'<span class="'+(state.filters.includes(x)?'match':'')+'">'+x+'</span>').join('')+'</div>';
// 같은 연남동 내의 예시 검색 범위입니다.
function results(filters, areaIndex=state.area){
 return cafes.filter(c=>[true,[0,1,2].includes(c.id),[1,3,4].includes(c.id)][areaIndex] &&
  filters.every(f=>c.tags.includes(f)))
  .sort((a,b)=>parseFloat(a.distance)-parseFloat(b.distance));
}
function remember(){
 state.y=app.firstElementChild.scrollTop;
 history.replaceState(state,'');
}
function go(change,replace=false){
 if(!replace) remember();
 const next={...state,y:0,...change};
 if(next.page==='listing'){
  // 같은 범위에서만 기존 목록 위치를 복원한다.
  const changed=next.area!==state.area || next.near!==state.near ||
   next.filters.length!==state.filters.length || next.filters.some(f=>!state.filters.includes(f));
  if(changed) next.listY=next.y=0;
  const items=results(next.filters,next.area);
  if(items.length && !items.some(c=>c.id===next.id)) next.id=items[0].id;
 }
 state=next;
 history[replace?'replaceState':'pushState'](state,'');
 render();
}
history.scrollRestoration='manual';
history.replaceState(state,'');
window.onpopstate=e=>{
 modal.close();
 state=e.state||{...base};
 render();
};
function home(){
 app.innerHTML=$('#home').innerHTML;
 $('.location').innerHTML=icon('pin')+area()+icon('next');
 $('.location').dataset.do='search';
 document.querySelectorAll('.tile').forEach((el,i)=>el.dataset.do='purpose:'+i);
 $('.more').dataset.do='near';
 document.querySelectorAll('.card').forEach((el,i)=>el.dataset.do='detail:'+[0,1,1][i]);
}
function suggest(){
 const q=$('input').value.replace(/\s+/g,'');
 state.query=$('input').value;
 const rows=areas.map((a,i)=>a.includes(q)?action('area:'+i,'row','<div>'+(q?a.replace(q,'<mark>'+q+'</mark>'):a)+'<small>서울 마포구</small></div>'+icon('next')):'').join('');
 $('#hint').textContent=q?'검색 결과':'추천 지역';
 $('#suggest').innerHTML=rows||empty('검색 결과가 없어요.','다른 검색어를 입력해 주세요.');
 $('#clear').hidden=!state.query;
}
function search(){
 app.innerHTML='<div class="screen search">'+bar('지역 검색')+'<div class="field">'+icon('find')+
 '<input aria-label="지역 검색" placeholder="동네나 지하철역 검색"><button id="clear" class="hit" data-do="clear" aria-label="검색어 지우기">'+icon('cross')+'</button></div>'+
 action('near','loc',icon('target')+'현재 위치로 주변 카페 찾기')+'<p>위치 권한 없이도 동네를 직접 선택할 수 있어요.</p><h2 id="hint"></h2><div id="suggest" aria-live="polite"></div></div>';
 const input=$('input');input.value=state.query;input.oninput=suggest;suggest();input.focus();
}
function chips(items,selected,mode){
 return '<div class="chips">'+items.map(x=>{
  const on=selected.includes(x);
  return '<span role="button" tabindex="0" aria-pressed="'+on+'" class="'+(on?'sel':'')+'" data-do="'+mode+':'+x+'">'+(x.startsWith('필터')?icon('tune'):'')+x+(mode==='filter'&&on?icon('cross'):'')+'</span>';
 }).join('')+'</div>';
}
// 시트에서는 draft만 바꾼다. 취소와 적용을 분리한다.
function showFilters(){
 draft=[...state.filters];
 filters();
}
function dismiss(){
 modal.close();
 draft=[];
}
modal.addEventListener('cancel',()=>{draft=[]});
function applyFilters(values){
 const selected=[...values];
 dismiss();
 go({filters:selected,y:app.firstElementChild.scrollTop},true);
}
function filters(){
 const count=results(draft).length;
 modal.innerHTML='<div class="sheet"><div class="row"><h2>필터</h2>'+action('close','hit','닫기')+'</div><b>방문 목적</b>'+chips(purposes,draft,'toggle')+'<b>분위기</b>'+chips(moods,draft,'toggle')+
 (count?'':'<p class="notice">조건에 맞는 카페가 없어요. 필터를 줄여 보세요.</p>')+
 '<div class="actions"><span role="button" tabindex="0" data-do="reset">초기화</span><span role="button" tabindex="0" class="primary" aria-live="polite" data-do="apply">카페 '+count+'곳 보기</span></div></div>';
 if(!modal.open) modal.showModal();
}
function listing(){
 const f=state.filters, items=results(f), map=state.map&&items.length;
 const tools=bar('카페 찾기')+action('search','field',icon('find')+(state.near?'현재 위치 · ':'')+area())+chips(f.length?['필터 '+f.length,...f]:['필터'],f,'filter');
 const tabs='<div class="switch">'+['목록 보기','지도 보기'].map((x,i)=>'<span tabindex="0" role="button" aria-pressed="'+(state.map===!!i)+'" data-do="mode:'+i+'" class="'+(state.map===!!i?'active':'')+'">'+icon(i?'map':'list')+x+'</span>').join('')+'</div>';
 let body='';
 if(!items.length) body=empty('조건에 맞는 카페가 없어요','필터를 줄이거나 다른 지역을 검색해 보세요.','<span role="button" tabindex="0" data-do="clearAll" class="primary">필터 초기화</span>');
 else {
  body='<div class="count">카페 '+items.length+'곳'+(!map&&state.near?' · 가까운 순':'')+'</div>';
  if(map){
   const c=items.find(v=>v.id===state.id)||items[0];
   body+='<div class="mapbox">'+$('#map-background').innerHTML+items.map(v=>action('pin:'+v.id,'marker m'+v.id+(v===c?' primary':''),v.name)).join('')+(state.near?'<span class="here">내 위치</span>':'')+'</div>'+
    action('detail:'+c.id,'summary',photo(c,c.photos[0])+'<div><b>'+c.name+'</b><p>연남동'+(state.near?' · '+c.distance:'')+'</p>'+c.tags.slice(0,2).join(' · ')+'</div>'+icon('next'));
  } else body+=items.map(c=>action('detail:'+c.id,'result',photo(c,c.photos[0])+'<div class="row"><b>'+c.name+'</b><p>'+(state.near?'<em>'+c.distance+'</em> · ':'')+'연남동 '+icon('next')+'</p></div>'+tagList(c))).join('');
 }
 app.innerHTML='<div class="screen '+(map?'mapped':'')+'"><div class="sticky">'+tools+(items.length?tabs:'')+'</div>'+body+'</div>';
}
function detail(){
 const c=cafes.find(item=>item.id===state.id);
 app.innerHTML='<div class="screen detail">'+bar('카페 상세')+'<div class="hero"><div class="gallery" tabindex="0" aria-label="사진을 옆으로 넘겨보세요">'+c.photos.map(k=>photo(c,k)).join('')+'</div><span class="number">1 / 3</span></div><div class="name">'+c.name+'</div>'+tagList(c)+
 '<h2>매장 정보</h2><div class="row"><p>주소</p><span>'+c.address+'</span></div><div class="row"><p>영업시간</p><span>'+c.hours+'</span></div><h2>대표 메뉴</h2><div class="row"><span>'+c.menu+'</span><b>'+c.price+'</b></div><h2>좌석 및 편의시설</h2><div class="amenities">'+c.seats.map(s=>'<span>'+s+'</span>').join('')+'</div></div>';
 const g=$('.gallery');
 g.onscroll=()=>$('.number').textContent=(1+Math.round(g.scrollLeft/g.clientWidth))+' / 3';
 g.onclick=()=>g.scrollTo({left:((Math.round(g.scrollLeft/g.clientWidth)+1)%3)*g.clientWidth,behavior:'smooth'});
}
function render(){
 ({home,search,listing,detail})[state.page]();
 app.firstElementChild.scrollTop=state.y;
 app.querySelectorAll('.marker').forEach(pin=>pin.setAttribute('aria-pressed',String(pin.classList.contains('primary'))));
 const summary=app.querySelector('.summary');
 if(summary) summary.setAttribute('aria-live','polite');
}
document.addEventListener('keydown',e=>{
 if(e.target.matches('span[role=button]')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click()}
});
document.addEventListener('click',e=>{
 if(e.target===modal){dismiss();return}
 const el=e.target.closest('[data-do]');if(!el)return;
 const [key,v]=el.dataset.do.split(':');
 switch(key){
 case 'back':history.back();break;
 case 'purpose':go({page:'listing',filters:purposes[v]?[purposes[v]]:[],map:false});break;
 case 'near':go({...base,page:'listing'},state.page==='search');break;
 case 'search':go({page:'search',query:''});break;
 case 'clear':$('input').value='';suggest();$('input').focus();break;
 case 'area':go({page:'listing',area:+v,near:false},true);showFilters();break;
 case 'filter':
  if(state.filters.includes(v))applyFilters(state.filters.filter(x=>x!==v));
  else {showFilters()}
  break;
 case 'toggle':draft=draft.includes(v)?draft.filter(x=>x!==v):[...draft,v];filters();modal.querySelector('[data-do="toggle:'+v+'"]').focus();break;
 case 'reset':draft=[];filters();modal.querySelector('[data-do="reset"]').focus();break;
 case 'close':dismiss();break;
 case 'apply':applyFilters(draft);break;
 case 'clearAll':applyFilters([]);break;
 case 'mode':if(state.map!==!!+v)go({map:!!+v,listY:state.map?state.listY:app.firstElementChild.scrollTop,y:state.map?state.listY||0:0},true);break;
 case 'pin':
  if(state.map && state.id!==+v && results(state.filters).some(c=>c.id===+v)){
   go({id:+v,y:app.firstElementChild.scrollTop},true);
   app.querySelector('.marker.primary').focus({preventScroll:true});
  }
  break;
 case 'detail':go({page:'detail',id:+v});break;
 }
});
render();
