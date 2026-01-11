// script.js — rewritten with safer patterns, persistence, accessibility & fixes
// Using ES module style. Assumes index.html loaded with type="module".

// == Utilities ==
const storage = {
  get(key, def = null) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return def;
      return JSON.parse(raw);
    } catch (e) {
      console.warn('storage.get parse failed for', key);
      return def;
    }
  },
  set(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      console.warn('storage.set failed', e);
    }
  },
  remove(key){ localStorage.removeItem(key); }
};

function el(q) { return document.querySelector(q); }
function elAll(q) { return Array.from(document.querySelectorAll(q)); }
function safeNumber(v, fallback = 0){ const n = Number(v); return Number.isFinite(n) ? n : fallback; }

// Simple toast (non-blocking)
const toastContainer = document.getElementById('toastContainer');
function toast(message, opts = {}) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = message;
  toastContainer.appendChild(t);
  const timeout = opts.timeout ?? 3000;
  setTimeout(() => { t.style.opacity = '0'; t.addEventListener('transitionend', () => t.remove(), { once: true }); }, timeout);
}

// Debounce helper
function debounce(fn, ms = 250) {
  let id;
  return (...args) => {
    clearTimeout(id);
    id = setTimeout(() => fn(...args), ms);
  };
}

// == App state & defaults ==
const DEFAULT_HABITS = [
  { id: 1700000000001, text: "Yatağını Topla", completed: false },
  { id: 1700000000002, text: "2 Bardak Su İç", completed: false },
  { id: 1700000000003, text: "15 Dk Kitap Oku", completed: false },
  { id: 1700000000004, text: "Meditasyon Yap", completed: false },
  { id: 1700000000005, text: "Günü Planla", completed: false }
];

const monthNames = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
const dayNamesShort = ["Paz","Pzt","Sal","Çar","Per","Cum","Cmt"];

let state = {
  habits: storage.get('dopaHabits', DEFAULT_HABITS),
  meals: storage.get('dopaMeals', { breakfast:[], lunch:[], dinner:[] }),
  events: storage.get('dopaEventsObj', {}),
  activityHistory: storage.get('dopaActivityHistory', {}),
  activity: storage.get('dopaActivity', { steps:0, kCal:0, km:0 }),
  workouts: storage.get('dopaWorkouts', []),
  settings: storage.get('dopaSettings', { name:"Dopa Üyesi", height:'', weight:'', bodyFat:'', stepGoal:10000, calGoal:500, profilePic:null, theme:'dark' }),
  streak: safeNumber(storage.get('dopaStreak', 0), 0),
  dailyWater: 0,
  currentCalendarDate: new Date(),
  currentView: storage.get('dopaCalView','month'),
  selectedDateKey: null,
  pendingWorkoutScheduleName: null
};

// audio feedback (play safely)
const successSound = (() => {
  try { const s = new Audio("https://assets.mixkit.co/active_storage/sfx/2000/2000-preview.mp3"); s.volume = 0.35; return s; }
  catch(e){ return null; }
})();

// == Helpers for UI persistence ==
function persistAll() {
  storage.set('dopaHabits', state.habits);
  storage.set('dopaMeals', state.meals);
  storage.set('dopaEventsObj', state.events);
  storage.set('dopaActivityHistory', state.activityHistory);
  storage.set('dopaActivity', state.activity);
  storage.set('dopaWorkouts', state.workouts);
  storage.set('dopaSettings', state.settings);
  storage.set('dopaStreak', state.streak);
}

// == Initialization ==
document.addEventListener('DOMContentLoaded', () => {
  applyTheme(state.settings.theme || 'dark');
  setupMenu();
  setupWaterControls();
  setupNutritionControls();
  setupRoutineControls();
  setupModals();
  initCharts();
  renderAll();
  attachGlobalShortcuts();
  // Persist small UI settings
  elAll('.menu-item').forEach(it => { if(it.dataset.tab === (storage.get('dopaSelectedTab') || 'home')) it.setAttribute('aria-selected','true'); });
  switchTab(storage.get('dopaSelectedTab') || 'home');
});

// == Theme ==
function applyTheme(name){
  if(name === 'system'){
    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  } else {
    document.documentElement.setAttribute('data-theme', name);
  }
  storage.set('dopaSettings', state.settings);
}

// == Menu & Tab logic (fixed event usage) ==
function setupMenu(){
  elAll('.menu-item').forEach(item => {
    item.addEventListener('click', (ev) => {
      const tab = item.dataset.tab;
      switchTab(tab, item);
    });
    item.addEventListener('keydown', (ev) => {
      if(ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); item.click(); }
    });
  });
}

function switchTab(tabName, element){
  // hide all sections
  elAll('.page-section').forEach(sec => sec.hidden = true);
  const target = document.getElementById(`section-${tabName}`);
  if(target) target.hidden = false;

  // menu selection
  elAll('.menu-item').forEach(mi => mi.setAttribute('aria-selected','false'));
  if(element) element.setAttribute('aria-selected','true');

  // title & quote
  const titles = { home:"Ana Sayfa", nutrition:"Beslenme Günlüğü", routine:"Günlük Rutin", workout:"Antrenman Merkezi", activity:"Aktivite", calendar:"Takvim", coin:"Dopa+Cüzdan", squad:"Dopa+Squad", ai:"Dopa+ AI Asistan", settings:"Ayarlar" };
  const quotes = {
    home: "Büyük işler, küçük adımlarla başlar.",
    nutrition: "Yediğin her şey ya hastalıkla savaşır ya da onu besler.",
    routine: "Motivasyon başlatır, alışkanlık devam ettirir.",
    workout: "Acı geçicidir, vazgeçmenin pişmanlığı sonsuzdur.",
    activity: "Hareket et, hayatın ritmini yakala.",
    calendar: "Zamanı yöneten, hayatı yönetir.",
    coin: "Disiplin en büyük yatırımdır.",
    squad: "Yalnız hızlı gidersin, birlikte uzağa gidersin.",
    ai: "Bilgi güçtür, doğru kullan.",
    settings: "Kendi hayatının mimarı sensin."
  };
  el('#pageTitle').innerText = titles[tabName] || "DopaPlus";
  el('#quoteText').innerText = `"${quotes[tabName] || 'Harekete geç!'}"`;

  storage.set('dopaSelectedTab', tabName);
  // update home quick stats when switching to home
  if(tabName === 'home') {
    el('#dashSteps').innerText = state.activity.steps || 0;
    el('#dashCals').innerText = state.activity.kCal || 0;
    const completed = state.habits.filter(h=>h.completed).length;
    const p = state.habits.length ? Math.round((completed/state.habits.length)*100) : 0;
    el('#dashboardTank').innerText = p;
  }
}

// == Water logic ==
function setupWaterControls(){
  // load saved water for today
  const savedDate = storage.get('dopaWaterDate', '');
  const today = new Date().toISOString().split('T')[0];
  if(savedDate !== today) { state.dailyWater = 0; storage.set('dopaWaterDate', today); }
  else { state.dailyWater = safeNumber(storage.get('dopaWater', 0), 0); }
  updateWaterUI();

  // buttons
  elAll('.water-adj-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const delta = safeNumber(btn.dataset.adjust, 0);
      changeWater(delta);
    });
  });

  el('#waterTotalInput').addEventListener('change', () => {
    const v = safeNumber(el('#waterTotalInput').value, state.dailyWater);
    state.dailyWater = Math.max(0, v);
    saveWater();
  });
}

function changeWater(amount){
  state.dailyWater = Math.max(0, safeNumber(state.dailyWater, 0) + safeNumber(amount, 0));
  saveWater();
}

function saveWater(){
  storage.set('dopaWater', state.dailyWater);
  storage.set('dopaWaterDate', new Date().toISOString().split('T')[0]);
  updateWaterUI();
  if(state.dailyWater >= 2500) { triggerConfetti(); if(successSound) try{ successSound.play().catch(()=>{}); } catch(_){} toast('Tebrikler! Su hedefini tamamladın 🎉'); }
}
function updateWaterUI(){
  el('#waterTotalInput').value = state.dailyWater;
  const percent = Math.min((state.dailyWater / 2500) * 100, 100);
  el('#waterLevelFill').style.height = percent + '%';
}

// == Nutrition logic ==
function setupNutritionControls(){
  elAll('.modern-add-btn').forEach(b => {
    b.addEventListener('click', () => {
      const type = b.dataset.add;
      addMeal(type);
    });
  });
  renderMeals();
}

function addMeal(type){
  const inputMap = { breakfast: '#inputBreakfast', lunch: '#inputLunch', dinner: '#inputDinner' };
  const amountMap = { breakfast: '#amountBreakfast', lunch: '#amountLunch', dinner: '#amountDinner' };
  const unitMap = { breakfast: '#unitBreakfast', lunch: '#unitLunch', dinner: '#unitDinner' };
  const input = el(inputMap[type]);
  const amount = el(amountMap[type]);
  const unit = el(unitMap[type]);
  if(!input) return;
  const text = (input.value || '').trim();
  const amt = (amount && amount.value) ? String(amount.value).trim() : '';
  if(!text){ toast('Lütfen yiyecek adı girin'); return; }
  if(!state.meals[type]) state.meals[type] = [];
  const finalText = amt ? `${text} (${amt} ${unit.value})` : text;
  state.meals[type].push({ id: Date.now(), text: finalText });
  storage.set('dopaMeals', state.meals);
  input.value = ''; if(amount) amount.value = '';
  renderMeals();
  toast('Yemek kaydedildi');
}

function renderMeals(){
  ['breakfast','lunch','dinner'].forEach(type => {
    const list = el(`#list${type.charAt(0).toUpperCase()+type.slice(1)}`);
    if(!list) return;
    list.innerHTML = '';
    (state.meals[type] || []).forEach(item => {
      const row = document.createElement('div');
      row.className = 'meal-item';
      row.innerHTML = `<span>${item.text}</span><i class="fa-solid fa-trash" style="color:#ff4444;cursor:pointer" title="Sil"></i>`;
      row.querySelector('i').addEventListener('click', (ev) => {
        ev.stopPropagation();
        deleteMeal(type, item.id);
      });
      list.appendChild(row);
    });
  });
}

function deleteMeal(type, id){
  state.meals[type] = (state.meals[type] || []).filter(m => m.id !== id);
  storage.set('dopaMeals', state.meals);
  renderMeals();
  toast('Öğe silindi');
}

// == Routine / Habits ==
function setupRoutineControls(){
  el('#btnAddRoutine').addEventListener('click', addNewHabit);
  el('#inputRoutine').addEventListener('keydown', (ev) => { if(ev.key === 'Enter') addNewHabit(); });
  renderHabits();
}

function renderHabits(){
  const list = el('#routineList');
  if(!list) return;
  list.innerHTML = '';
  let completed = 0;
  state.habits.forEach(h => {
    if(h.completed) completed++;
    const item = document.createElement('div');
    item.className = `task-item ${h.completed ? 'completed' : ''}`;
    item.tabIndex = 0;
    item.innerHTML = `<span>${h.text}</span><div style="display:flex;gap:10px;align-items:center"><i class="fa-solid fa-trash" title="Sil" style="color:#666;cursor:pointer"></i><div class="check-circle" aria-hidden="true"></div></div>`;
    item.addEventListener('click', () => toggleHabit(h.id));
    item.querySelector('.fa-trash').addEventListener('click', (ev) => { ev.stopPropagation(); deleteHabit(h.id); });
    item.addEventListener('keydown', (ev) => { if(ev.key === 'Enter') toggleHabit(h.id); });
    list.appendChild(item);
  });
  updateProgress(completed);
}

function addNewHabit(){
  const input = el('#inputRoutine');
  if(!input) return;
  const txt = (input.value || '').trim();
  if(!txt){ toast('Rutin boş olamaz'); return; }
  state.habits.push({ id: Date.now(), text: txt, completed: false });
  storage.set('dopaHabits', state.habits);
  input.value = '';
  renderHabits();
  toast('Rutin eklendi');
}

function toggleHabit(id){
  const h = state.habits.find(x => x.id === id);
  if(!h) return;
  h.completed = !h.completed;
  storage.set('dopaHabits', state.habits);
  if(h.completed){ triggerConfetti(); if(successSound){ try{ successSound.play().catch(()=>{}); } catch(_){} } }
  renderHabits();
}

function deleteHabit(id){
  if(!confirm('Silmek istiyor musun?')) return;
  state.habits = state.habits.filter(h => h.id !== id);
  storage.set('dopaHabits', state.habits);
  renderHabits();
}

function updateProgress(completed){
  const p = state.habits.length ? Math.round((completed / state.habits.length) * 100) : 0;
  const fill = el('#liquidFill');
  if(fill) fill.style.height = `${p}%`;
  const pt = el('#progressText'); if(pt) pt.innerText = `%${p}`;
}

// == Modals, cropper & accessibility ==
let cropper = null;
function setupModals(){
  // open/close handlers for elements with data-close attribute
  elAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => {
      const modal = btn.closest('.modal');
      if(modal) closeModal(modal.id);
    });
  });

  // modal close on ESC
  document.addEventListener('keydown', (ev) => {
    if(ev.key === 'Escape'){
      elAll('.modal').forEach(m => { if(m.style.display === 'flex') closeModal(m.id); });
    }
  });

  // file input for cropping (if present)
  const fileInput = document.getElementById('fileInput');
  if(fileInput){
    fileInput.addEventListener('change', (ev) => {
      const f = ev.target.files[0];
      if(!f) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = el('#imageToCrop');
        img.src = e.target.result;
        openModal('cropModal');
        // create cropper
        if(cropper){ cropper.destroy(); cropper = null; }
        cropper = new Cropper(img, { aspectRatio:1, viewMode:1, autoCropArea:1, guides:false, background:false });
      };
      reader.readAsDataURL(f);
      fileInput.value = '';
    });
  }

  // save crop
  const saveCropBtn = el('#saveCropBtn');
  if(saveCropBtn){
    saveCropBtn.addEventListener('click', () => {
      if(!cropper) { toast('Resim hazır değil'); return; }
      const canvas = cropper.getCroppedCanvas({ width:300, height:300 });
      // compress to reduce localStorage usage
      const compressed = canvas.toDataURL('image/jpeg', 0.7);
      state.settings.profilePic = compressed;
      storage.set('dopaSettings', state.settings);
      updateProfilePicUI(compressed);
      closeModal('cropModal');
      toast('Profil fotoğrafı kaydedildi');
    });
  }

  // modal save event button (if exists)
  const saveEventBtn = el('#saveEventBtn');
  if(saveEventBtn) saveEventBtn.addEventListener('click', saveEventFromModal);
}

function openModal(id){
  const modal = el(`#${id}`);
  if(!modal) return;
  modal.style.display = 'flex';
  modal.setAttribute('aria-hidden', 'false');
  // focus first focusable element
  setTimeout(() => {
    const first = modal.querySelector('input, button, textarea, select, [tabindex]');
    if(first) first.focus();
  }, 50);
}

function closeModal(id){
  const modal = document.getElementById(id);
  if(!modal) return;
  modal.style.display = 'none';
  modal.setAttribute('aria-hidden', 'true');
}

// profile picture UI update
function updateProfilePicUI(src){
  if(!src) return;
  const pic = document.getElementById('settingsProfilePic');
  if(pic) pic.src = src;
  const squadPic = document.getElementById('squadUserPic');
  if(squadPic) squadPic.src = src;
}

// == Calendar & events (kept simpler & robust) ==
function openDayModal(dateKey){
  state.selectedDateKey = dateKey;
  el('#modalDateText').innerText = dateKey.split('-').reverse().join('.');
  el('#modalTitle').value = '';
  el('#modalStartTime').value = '';
  el('#modalEndTime').value = '';
  openModal('eventModal');
  renderDayEvents(dateKey);
}

function saveEventFromModal(){
  const title = (el('#modalTitle').value || '').trim();
  const start = el('#modalStartTime').value || '';
  const end = el('#modalEndTime').value || '';
  const priority = el('#modalPriority').value || 'low';
  if(!title){ toast('Lütfen plan başlığı girin'); return; }
  if(!state.selectedDateKey){ toast('Tarih seçilmedi'); return; }
  if(!state.events[state.selectedDateKey]) state.events[state.selectedDateKey] = [];
  state.events[state.selectedDateKey].push({ id: Date.now(), title, startTime: start, endTime: end, priority });
  storage.set('dopaEventsObj', state.events);
  closeModal('eventModal');
  toast('Plan eklendi');
  renderCalendar();
}

// day events list rendering (used inside modal)
function renderDayEvents(dateKey){
  const list = el('#dayEventList');
  if(!list) return;
  const plans = state.events[dateKey] || [];
  list.innerHTML = '';
  if(plans.length === 0) { list.innerHTML = '<p style="color:#666; font-style:italic;">Plan yok.</p>'; return; }
  plans.sort((a,b) => (a.startTime || '00:00').localeCompare(b.startTime || '00:00'));
  plans.forEach(ev => {
    const div = document.createElement('div');
    div.className = 'event-item';
    const icon = ev.priority === 'high' ? '🔴' : ev.priority === 'medium' ? '🟡' : '🟢';
    const times = ev.startTime ? `<span class="time-badge">${ev.startTime} - ${ev.endTime}</span>` : '';
    div.innerHTML = `<div style="display:flex;align-items:center;gap:10px">${icon}<div><div style="font-weight:600">${ev.title}</div>${times}</div></div><i class="fa-solid fa-trash" style="cursor:pointer;color:#666"></i>`;
    div.querySelector('.fa-trash').addEventListener('click', () => {
      deleteEvent(dateKey, ev.id);
    });
    list.appendChild(div);
  });
}

function deleteEvent(d, id){
  if(!confirm('Etkinliği silmek istiyor musunuz?')) return;
  state.events[d] = (state.events[d] || []).filter(e => e.id !== id);
  storage.set('dopaEventsObj', state.events);
  renderCalendar();
  toast('Etkinlik silindi');
}

// Basic calendar render (month view)
function renderCalendar(){
  const grid = el('#calendarGrid');
  if(!grid) return;
  const view = state.currentView || 'month';
  storage.set('dopaCalView', view);
  // For simplicity implement month rendering
  const date = new Date(state.currentCalendarDate);
  const year = date.getFullYear(), month = date.getMonth();
  el('#calMonthSelect')?.value = month;
  el('#calYearSelect')?.value = year;

  grid.innerHTML = '';
  // headers
  grid.innerHTML = `<div class="calendar-day-header">Pzt</div><div class="calendar-day-header">Sal</div><div class="calendar-day-header">Çar</div><div class="calendar-day-header">Per</div><div class="calendar-day-header">Cum</div><div class="calendar-day-header">Cmt</div><div class="calendar-day-header">Paz</div>`;

  // first day offset
  let firstDayIndex = new Date(year, month, 1).getDay();
  firstDayIndex = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
  for(let i=0;i<firstDayIndex;i++){ const cell = document.createElement('div'); cell.className='calendar-cell other-month'; grid.appendChild(cell); }
  const daysInMonth = new Date(year, month+1, 0).getDate();
  const todayKey = new Date().toISOString().split('T')[0];
  for(let d=1; d<=daysInMonth; d++){
    const dateKey = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const cell = document.createElement('div');
    cell.className = 'calendar-cell';
    if(dateKey === todayKey) cell.classList.add('today-cell');
    // dots for events
    const dots = (state.events[dateKey] || []).map(ev => {
      const color = ev.priority === 'high' ? '#ff0000' : ev.priority === 'medium' ? '#ffbb33' : '#00c851';
      return `<span class="dot" style="background-color:${color}"></span>`;
    }).join('');
    cell.innerHTML = `<span style="font-weight:bold">${d}</span>${dots ? `<div class="event-dots">${dots}</div>` : ''}`;
    cell.addEventListener('click', () => openDayModal(dateKey));
    grid.appendChild(cell);
  }
}

// == Charts ==
let miniChart = null;
function initCharts(){
  try{
    const ctx = document.getElementById('miniWeeklyChart')?.getContext('2d');
    if(!ctx) return;
    const labels = [];
    const dataPoints = [];
    const today = new Date();
    for(let i=6;i>=0;i--){
      const d = new Date(); d.setDate(today.getDate() - i);
      labels.push(dayNamesShort[d.getDay()]);
      const key = d.toISOString().split('T')[0];
      dataPoints.push((state.activityHistory[key] && state.activityHistory[key].steps) || 0);
    }
    const gradient = ctx.createLinearGradient(0,0,0,400);
    gradient.addColorStop(0,'rgba(0,255,136,0.45)'); gradient.addColorStop(1,'rgba(0,255,136,0)');
    miniChart = new Chart(ctx, {
      type:'line',
      data:{ labels, datasets:[{ data:dataPoints, borderColor:'#00ff88', backgroundColor:gradient, tension:0.4, fill:true, pointRadius:3 }] },
      options:{ responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}} }
    });
  }catch(e){ console.warn('mini chart init fail', e); }
}

// update mini chart after activity changes
const updateMiniChart = debounce(()=> {
  if(!miniChart) return;
  const today = new Date();
  const labels = []; const dataPoints = [];
  for(let i=6;i>=0;i--){
    const d=new Date(); d.setDate(today.getDate()-i); labels.push(dayNamesShort[d.getDay()]); const key = d.toISOString().split('T')[0];
    dataPoints.push((state.activityHistory[key] && state.activityHistory[key].steps) || 0);
  }
  miniChart.data.labels = labels;
  miniChart.data.datasets[0].data = dataPoints;
  miniChart.update();
}, 300);

// == Activity ==
function updateActivityFromInput(value){
  const val = safeNumber(value, 0);
  state.activity.steps = val;
  state.activity.kCal = Math.round(state.activity.steps * 0.045);
  state.activity.km = Number((state.activity.steps * 0.00076).toFixed(2));
  const todayKey = new Date().toISOString().split('T')[0];
  state.activityHistory[todayKey] = { ...state.activity };
  storage.set('dopaActivityHistory', state.activityHistory);
  storage.set('dopaActivity', state.activity);

  // update UI basics if available
  const ds = el('#displaySteps'); if(ds) ds.innerText = state.activity.steps;
  const dc = el('#displayCals'); if(dc) dc.innerText = state.activity.kCal;
  const dd = el('#displayDist'); if(dd) dd.innerText = state.activity.km;
  updateMiniChart();
  triggerConfetti();
  toast('Aktivite kaydedildi');
}

// == Misc ==
function triggerConfetti(){ confetti({ particleCount:100, spread:70, origin:{ y: 0.6 }, colors:['#00ff88','#ffffff'] }); }

// render all UI components that are present
function renderAll(){
  // basic summaries
  el('#streakCount') && (el('#streakCount').innerText = state.streak);
  el('#dashStreak') && (el('#dashStreak').innerText = state.streak);
  el('#dashSteps') && (el('#dashSteps').innerText = state.activity.steps || 0);
  el('#dashCals') && (el('#dashCals').innerText = state.activity.kCal || 0);
  el('#dashboardName') && (el('#dashboardName').innerText = state.settings.name || 'Dopa Üyesi');
  elAll('.dashGoalSteps').forEach(x => x.innerText = state.settings.stepGoal || 10000);

  renderMeals();
  renderHabits();
  renderCalendar();
  updateProfilePicUI(state.settings.profilePic);
  updateMiniChart();
}

// Basic keyboard shortcuts & accessibility niceties
function attachGlobalShortcuts(){
  // close modals on click outside content
  elAll('.modal').forEach(mod => {
    mod.addEventListener('click', (ev) => {
      if(ev.target === mod) closeModal(mod.id);
    });
  });

  // Example: Press 'n' to open nutrition tab quickly
  document.addEventListener('keydown', (ev) => {
    if(ev.key === 'n' && !ev.metaKey && !ev.altKey && !ev.ctrlKey){
      switchTab('nutrition');
      ev.preventDefault();
    }
  });
}

// Expose some functions to window for debugging / simple UI bindings
window.Dopa = {
  state,
  addMeal,
  changeWater,
  updateActivityFromInput,
  openDayModal,
  renderCalendar,
  saveEventFromModal,
  triggerConfetti
};

// Save periodically (in case user forgets)
setInterval(() => { persistAll(); }, 15000);