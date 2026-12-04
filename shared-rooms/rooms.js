/* 공용실 예약 현황: data/schedule.json 을 읽어 방별 시간표를 그린다 */
(function(){
  const PX = 120;                 // 1시간 폭(px)
  const ROOMS = window.ROOMS || [];
  const ICON = {packing:'▣', dry:'◌', wet:'≋'};
  const DAYS = ['일','월','화','수','목','금','토'];
  let data = {open:'06:00', close:'24:00', cleanMin:0, bookings:[]};
  let cur = new Date(); cur.setHours(0,0,0,0);
  let room = 'all';
  let demo = /[?&]demo=1/.test(location.search);

  const $ = s => document.querySelector(s);
  const pad = n => String(n).padStart(2,'0');
  const ymd = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const toMin = t => { const [h,m] = t.split(':').map(Number); return h*60+m; };
  const fmt = m => pad(Math.floor(m/60))+':'+pad(m%60);
  const esc = s => String(s||'').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  function demoBookings(date){
    const d = ymd(date);
    return [
      {date:d, room:'wet', start:'08:00', end:'09:30', unit:'○호실', memo:'채소 세척 (예시)'},
      {date:d, room:'wet', start:'10:00', end:'11:00', unit:'○호실', memo:'해동 (예시)'},
      {date:d, room:'dry', start:'09:00', end:'10:30', unit:'○호실', memo:'가루 계량 (예시)'},
      {date:d, room:'packing', start:'13:00', end:'15:00', unit:'○호실', memo:'박스 포장 (예시)'},
      {date:d, room:'packing', start:'16:00', end:'17:00', unit:'○호실', memo:'출고 준비 (예시)'}
    ];
  }

  function render(){
    $('#dateLabel').textContent = cur.getFullYear()+'년 '+(cur.getMonth()+1)+'월 '+cur.getDate()+'일 · '+DAYS[cur.getDay()]+'요일';
    document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', t.dataset.room===room ? 'true':'false'));
    const open = toMin(data.open), close = toMin(data.close), clean = data.cleanMin ?? 0;   // 0 = 세척은 예약 시간 안에
    const day = ymd(cur);
    const all = (demo ? demoBookings(cur) : data.bookings).filter(b => b.date===day);
    const list = ROOMS.filter(r => room==='all' || r.id===room);
    const total = all.filter(b => room==='all' || b.room===room).length;
    $('#count').textContent = '공간 '+list.length+'개 · 예약 '+total+'건';
    const now = new Date(); const isToday = ymd(now)===day; const nowMin = now.getHours()*60+now.getMinutes();
    let html = demo ? '<div class="demo">예시 화면입니다. 실제 예약이 아닙니다. <a href="./">실제 현황 보기</a></div>' : '';
    list.forEach(r => {
      const bs = all.filter(b => b.room===r.id).sort((a,b)=>toMin(a.start)-toMin(b.start));
      const W = (close-open)/60*PX;
      let tl = '';
      for(let m=open; m<=close; m+=30){
        const x = (m-open)/60*PX;
        if(m%60===0 && m<close) tl += '<div class="tl-h" style="left:'+x+'px">'+fmt(m)+'</div>';
        else tl += '<div class="tl-t'+(m%60?' half':'')+'" style="left:'+x+'px"></div>';
      }
      bs.forEach(b => {
        const s = toMin(b.start), e = toMin(b.end);
        tl += '<div class="blk" style="left:'+((s-open)/60*PX+2)+'px;width:'+Math.max(((e-s)/60*PX-4),20)+'px" title="'+esc(b.unit+' '+b.start+'–'+b.end+' '+(b.memo||''))+'">'+esc(b.unit)+' · '+b.start+'–'+b.end+'<small>'+esc(b.memo||'')+'</small></div>';
        if(clean>0) tl += '<div class="blk clean" style="left:'+((e-open)/60*PX+2)+'px;width:'+(clean/60*PX-4)+'px" title="세척·소독 '+clean+'분"></div>';
      });
      if(isToday && nowMin>=open && nowMin<=close) tl += '<div class="now" style="left:'+((nowMin-open)/60*PX)+'px" aria-label="지금"></div>';
      const thumb = r.img ? '<img src="../'+r.img+'" alt="'+esc(r.img_alt)+'" loading="lazy">' : '<span class="ico" aria-hidden="true">'+ICON[r.id]+'</span>';
      html += '<article class="rcard" aria-label="'+esc(r.name)+' 시간표">'
        + '<div class="rtop"><div class="thumb">'+thumb+'</div><div><div class="rname">'+esc(r.name)+'</div>'
        + '<div class="rchips">'+r.chips.map(c=>'<span>'+esc(c)+'</span>').join('')+'</div><div class="ruse">'+esc(r.use)+'</div></div></div>'
        + '<div class="tl" data-scroll><div class="tl-in" style="width:'+(W+40)+'px">'+tl+'</div></div>'
        + (bs.length ? '' : '<p class="empty">이날 등록된 예약이 없습니다. 카카오톡으로 예약해 주세요.</p>')
        + '</article>';
    });
    $('#list').innerHTML = html;
    // 지금 시각(오늘) 또는 첫 예약/08시 근처로 가로 스크롤
    document.querySelectorAll('[data-scroll]').forEach((el,i) => {
      const r = list[i]; const mine = all.filter(b=>b.room===r.id);
      const first = mine.map(b=>toMin(b.start)).sort((a,b)=>a-b)[0];
      const live = mine.filter(b=>toMin(b.end)>nowMin).map(b=>toMin(b.start)).sort((a,b)=>a-b)[0];  // 아직 안 끝난 예약
      const target = isToday ? Math.max(Math.min(nowMin, live!=null ? live : nowMin)-30, open) : (first!=null ? first-30 : 8*60);
      const hour = Math.floor(target/60)*60;   // 시각 글자가 잘리지 않게 정각에 맞춘다
      el.scrollLeft = Math.max(0,(hour-open)/60*PX);
    });
  }

  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => { room = t.dataset.room; render(); }));
  $('#prev').addEventListener('click', () => { cur.setDate(cur.getDate()-1); render(); });
  $('#next').addEventListener('click', () => { cur.setDate(cur.getDate()+1); render(); });
  $('#today').addEventListener('click', () => { cur = new Date(); cur.setHours(0,0,0,0); render(); });

  fetch('../data/schedule.json', {cache:'no-store'}).then(r => r.ok ? r.json() : null).then(j => {
    if(j) data = Object.assign(data, j);
    if(!demo && !(data.bookings||[]).length){
      $('#dataNote').insertAdjacentHTML('beforeend', ' <a href="?demo=1">예약이 있는 날은 이렇게 보입니다(예시)</a>');
    }
    if(data.updated) $('#dataNote').insertAdjacentHTML('afterbegin', '<b>현황 갱신 '+esc(data.updated)+'</b> · ');
    render();
  }).catch(render);
  render();
})();
