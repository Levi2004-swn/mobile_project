/* =========================================================
   Calico Admin — shared data layer (demo/front-end only).
   Separate localStorage namespace from the user app.
   Swap AdminStore methods for real PHP/MySQL admin API calls.
   ========================================================= */

const TRACKED_OVERRIDES = { 'Mohinga':142, 'Shan Noodles':98, 'Tea Leaf Salad':87, 'Chicken Curry':76, 'Fried Rice':65, 'Mont Lin Ma Yar':54 };
const POPULAR_OVERRIDES = { 'Shwe Yin Aye':120, 'Myanmar Milk Tea':110, 'Mohinga':105, 'Tea Leaf Salad':95, 'Samosa':80, 'Sugarcane Juice':72 };

const AdminStore = {
  KEY: 'calico_admin_v1',

  seed(){
    const goals = ['lose','maintain','gain'];
    const names = ['Aye Aye Win','Kyaw Kyaw Htun','Su Su Lwin','Zaw Zaw Oo','Thandar Aung','Min Min Naing',
      'Nilar Win','Htet Htet Aung','Aung Aung Myo','Ei Ei Phyo','Kaung Kaung San','Moe Moe Thida',
      'Zin Zin Mar','Phyo Phyo Wai'];
    const users = names.map((n,i)=>({
      id: 1000+i,
      name:n,
      email:n.toLowerCase().replace(/ /g,'.')+'@mail.com',
      goal: goals[i % goals.length],
      joined: CalicoStoreDateOffset(20 - i),
      lastActive: CalicoStoreDateOffset(i % 5),
      status: i === 4 ? 'suspended' : 'active',
      kcalGoal: 1600 + (i%6)*100,
      scans: 3 + (i*2 % 14)
    }));

    const foods = CalicoFoods.map((f,i)=>({
      id: 5000+i, ...f, reports:0,
      trackedCount: TRACKED_OVERRIDES[f.name] ?? ((i*7 % 40) + 4),
      popularityScore: POPULAR_OVERRIDES[f.name] ?? ((i*11 % 45) + 6),
    }));

    const scanLogs = [
      { id:9001, user:'Aye Aye Win', items:['Rice (Steamed)','Chicken Curry','Mixed Vegetables'], confidence:87, date: CalicoStoreDateOffset(0), corrected:false },
      { id:9002, user:'Kyaw Kyaw Htun', items:['Mohinga'], confidence:93, date: CalicoStoreDateOffset(0), corrected:false },
      { id:9003, user:'Su Su Lwin', items:['Fried Rice','Egg Curry'], confidence:71, date: CalicoStoreDateOffset(1), corrected:true },
      { id:9004, user:'Zaw Zaw Oo', items:['Shan Noodles'], confidence:95, date: CalicoStoreDateOffset(1), corrected:false },
      { id:9005, user:'Thandar Aung', items:['Ohn No Khao Swe'], confidence:64, date: CalicoStoreDateOffset(2), corrected:true },
    ];

    const corrections = [
      { id:8001, user:'Su Su Lwin', original:'Fried Rice', corrected:'Coconut Noodles', date: CalicoStoreDateOffset(1), status:'pending' },
      { id:8002, user:'Thandar Aung', original:'Ohn No Khao Swe', corrected:'Shan Noodles', date: CalicoStoreDateOffset(2), status:'pending' },
      { id:8003, user:'Min Min Naing', original:'Samosa', corrected:'E Kya Kway (Fried Dough)', date: CalicoStoreDateOffset(4), status:'approved' },
    ];

    const reports = [
      { id:7001, user:'Nilar Win', food:'Ohn No Khao Swe', reason:'Calorie estimate feels too high for a small bowl', date: CalicoStoreDateOffset(2), status:'open' },
      { id:7002, user:'Htet Htet Aung', food:'Samosa', reason:'Serving size unclear (1 vs 2 pieces)', date: CalicoStoreDateOffset(3), status:'open' },
      { id:7003, user:'Aung Aung Myo', food:'Mohinga', reason:'Protein value seems low', date: CalicoStoreDateOffset(6), status:'resolved' },
    ];

    const feedback = [
      { id:6001, user:'Ei Ei Phyo', message:'Would love more vegetarian Shan dishes in the database.', rating:4, date: CalicoStoreDateOffset(1), status:'new' },
      { id:6002, user:'Kaung Kaung San', message:'The scan feature is great but sometimes slow on older phones.', rating:3, date: CalicoStoreDateOffset(3), status:'new' },
      { id:6003, user:'Moe Moe Thida', message:'Meal planner suggestions are genuinely useful, thank you!', rating:5, date: CalicoStoreDateOffset(5), status:'reviewed' },
    ];

    const recommendationRules = [
      { id:1, trigger:'breakfast', response:'For breakfast within your goal, Paratha with a boiled egg or a bowl of Mont Lin Ma Yar keeps it light.' },
      { id:2, trigger:'dinner', response:'Grilled Fish with steamed rice and vegetables is a solid dinner — filling, balanced, and easy to log.' },
      { id:3, trigger:'weight loss / lose', response:'For weight loss, try Tea Leaf Salad or Grilled Fish with vegetables — high in protein and fibre, lower in oil.' },
      { id:4, trigger:'high protein', response:'Grilled Chicken with vegetables or Chicken Curry are the best high-protein Myanmar options.' },
      { id:5, trigger:'no seafood / allergy', response:"Noted — avoid seafood in suggestions. Chicken Curry with steamed rice or Bean Soup are good alternatives." },
    ];

    return { users, foods, categories: CalicoCategories.filter(c=>c!=='All'), scanLogs, corrections, reports, feedback, recommendationRules };
  },

  load(){
    try{
      const raw = localStorage.getItem(this.KEY);
      if(raw){
        const parsed = JSON.parse(raw);
        if(!parsed.categories) parsed.categories = CalicoCategories.filter(c=>c!=='All');
        return parsed;
      }
    }catch(e){}
    const seeded = this.seed();
    this.save(seeded);
    return seeded;
  },

  save(state){ localStorage.setItem(this.KEY, JSON.stringify(state)); },

  resetDemoData(){ localStorage.removeItem(this.KEY); return this.load(); },

  // ---- users ----
  setUserStatus(id, status){
    const s = this.load();
    s.users = s.users.map(u => u.id === id ? { ...u, status } : u);
    this.save(s); return s;
  },
  removeUser(id){
    const s = this.load();
    s.users = s.users.filter(u => u.id !== id);
    this.save(s); return s;
  },

  // ---- foods ----
  addFood(food){
    const s = this.load();
    s.foods.push({ id: Date.now(), reports:0, ...food });
    this.save(s); return s;
  },
  updateFood(id, changes){
    const s = this.load();
    s.foods = s.foods.map(f => f.id === id ? { ...f, ...changes } : f);
    this.save(s); return s;
  },
  removeFood(id){
    const s = this.load();
    s.foods = s.foods.filter(f => f.id !== id);
    this.save(s); return s;
  },

  // ---- corrections ----
  setCorrectionStatus(id, status){
    const s = this.load();
    s.corrections = s.corrections.map(c => c.id === id ? { ...c, status } : c);
    this.save(s); return s;
  },

  // ---- reports ----
  setReportStatus(id, status){
    const s = this.load();
    s.reports = s.reports.map(r => r.id === id ? { ...r, status } : r);
    this.save(s); return s;
  },

  // ---- feedback ----
  setFeedbackStatus(id, status){
    const s = this.load();
    s.feedback = s.feedback.map(f => f.id === id ? { ...f, status } : f);
    this.save(s); return s;
  },

  // ---- categories ----
  addCategory(name){
    const s = this.load();
    name = name.trim();
    if(!name || s.categories.includes(name)) return { success:false, reason:'Category already exists or is blank.', state:s };
    s.categories.push(name);
    this.save(s);
    return { success:true, state:s };
  },
  renameCategory(oldName, newName){
    const s = this.load();
    newName = newName.trim();
    if(!newName || (s.categories.includes(newName) && newName !== oldName)) return { success:false, reason:'That name is blank or already used.', state:s };
    s.categories = s.categories.map(c => c === oldName ? newName : c);
    s.foods = s.foods.map(f => f.category === oldName ? { ...f, category:newName } : f);
    this.save(s);
    return { success:true, state:s };
  },
  removeCategory(name){
    const s = this.load();
    const inUse = s.foods.some(f => f.category === name);
    if(inUse) return { success:false, reason:'This category still has foods in it — move or delete them first.', state:s };
    s.categories = s.categories.filter(c => c !== name);
    this.save(s);
    return { success:true, state:s };
  },

  // ---- recommendation rules ----
  addRule(rule){
    const s = this.load();
    s.recommendationRules.push({ id: Date.now(), ...rule });
    this.save(s); return s;
  },
  updateRule(id, changes){
    const s = this.load();
    s.recommendationRules = s.recommendationRules.map(r => r.id === id ? { ...r, ...changes } : r);
    this.save(s); return s;
  },
  removeRule(id){
    const s = this.load();
    s.recommendationRules = s.recommendationRules.filter(r => r.id !== id);
    this.save(s); return s;
  },

  // ---- analytics ----
  stats(){
    const s = this.load();
    const totalUsers = s.users.length;
    const activeUsers = s.users.filter(u=>u.status==='active').length;
    const lose = s.users.filter(u=>u.goal==='lose').length;
    const gain = s.users.filter(u=>u.goal==='gain').length;
    const maintain = s.users.filter(u=>u.goal==='maintain').length;
    const avgKcal = Math.round(s.users.reduce((sum,u)=>sum+u.kcalGoal,0) / (totalUsers||1));
    const aiUsage = s.scanLogs.length + s.users.reduce((sum,u)=>sum+u.scans,0);
    const engagement = Math.round((activeUsers/(totalUsers||1))*100);
    return { totalUsers, activeUsers, lose, gain, maintain, avgKcal, aiUsage, engagement };
  },

  mostTrackedFoods(limit){
    // "most tracked" = how often the food is logged/scanned by users
    const s = this.load();
    return [...s.foods].sort((a,b)=> b.trackedCount - a.trackedCount).slice(0, limit||6).map(f => [f.name, f.trackedCount]);
  },

  mostPopularMyanmarFoods(limit){
    // "most popular" = independent popularity ranking (favorites/search interest), distinct from tracking volume
    const s = this.load();
    return [...s.foods].sort((a,b)=> b.popularityScore - a.popularityScore).slice(0, limit||6).map(f => [f.name, f.popularityScore]);
  }
};

/* ---------- Admin auth guard (demo: a simple session flag) ---------- */
const ADMIN_AUTH_KEY = 'calico_admin_authed';
function adminIsAuthed(){ return sessionStorage.getItem(ADMIN_AUTH_KEY) === '1'; }
function adminSetAuthed(v){ if(v) sessionStorage.setItem(ADMIN_AUTH_KEY,'1'); else sessionStorage.removeItem(ADMIN_AUTH_KEY); }
function adminRequireAuth(){
  const file = location.pathname.split('/').pop();
  if(!file.startsWith('admin-') || file === 'admin-login.html') return; // only guard admin-*.html pages, never the login page or user pages that merely use AdminStore for data
  if(!adminIsAuthed()){ window.location.href = 'admin-login.html'; }
}

function CalicoStoreDateOffset(daysAgo){
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0,10);
}

/* ---------- Admin sidebar active-link helper ---------- */
function adminInitNav(){
  adminRequireAuth();
  const file = location.pathname.split('/').pop() || 'admin-dashboard.html';
  document.querySelectorAll('.admin-nav a[data-page]').forEach(el=>{
    el.classList.toggle('is-active', el.dataset.page === file);
  });
  document.querySelectorAll('.admin-sidebar-foot a').forEach(el=>{
    el.addEventListener('click', ()=> adminSetAuthed(false));
  });
}
document.addEventListener('DOMContentLoaded', adminInitNav);
