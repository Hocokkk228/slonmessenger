(() => {
  window.fixtureErrors = [];
  addEventListener('error',e=>{if (e.message) window.fixtureErrors.push(e.message);});
  const names=['Маша','Алексей','Даша','Стас','Катя','Андрей','Настя','Полина','Даня','Дима','Аня','Артём','Миша','Олег','Саша','Игорь','Тимур'];
  const phrases=['Встретимся после семи?', 'Скинь потом фотографии с прогулки', 'Сейчас дослушаю альбом и приду', 'На связи', 'Уже здесь!', 'Где собираемся сегодня?'];
  const chats = {ai:[]}, users = {};
  for (let i=0;i<names.length;i++) {
    const pid='peer'+i;
    users[pid]=names[i];
    chats[pid]=Array.from({length:40},(_,j)=>({
      sender:j%3?'inc':'me',senderId:pid,name:names[i],id:pid+'_'+j,
      text:phrases[(j+i)%phrases.length],ts:Date.now()-((40-j)*300000+i*40000),
      time:'13:45',readSent:true,status:'read',pinned:!i && j===10
    }));
  }
  localStorage.setItem('sl_username',JSON.stringify('demo'));
  localStorage.setItem('sl_u_demo_names',JSON.stringify(users));
  localStorage.setItem('sl_u_demo_chats',JSON.stringify(chats));
  localStorage.setItem('sl_u_demo_legal','2026-09-27');
  // Данные старой версии, в которой существовали обои.
  localStorage.setItem('sl_u_demo_chatWall',JSON.stringify('souls'));
  localStorage.setItem('sl_u_demo_profWp',JSON.stringify('souls'));
  localStorage.setItem('sl_glass','max');
  localStorage.setItem('sl_winter','off');
})();
