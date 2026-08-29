/* =========================================================
   Calico — shared app logic (demo/front-end only)
   All data is kept in localStorage so the flow feels real
   across pages without a backend. Swap CalicoStore for real
   API calls when the PHP backend is wired up.
   ========================================================= */

const CalicoStore = {
  KEY: 'calico_state_v1',

  defaultState(){
    return {
      profile: null,       // set after onboarding
      lang: 'en',          // 'en' | 'mm'
      meals: {},           // { '2026-08-27': [ {id,name,name_mm,meal,kcal,protein,carbs,fat,qty,emoji,time} ] }
      water: {},           // { '2026-08-27': ml }
      weights: [],         // [{date, kg}]
      exercises: {},       // { '2026-08-27': [{name,mins,kcal}] }
      favoriteFoods: [],   // [foodName, ...]
      favoriteMeals: [],   // [{id,name,meal,items:[...]}]
      favoritePlans: [],   // [{id,name,days,plan:[...]}]
      chat: []
    };
  },

  load(){
    try{
      const raw = localStorage.getItem(this.KEY);
      if(!raw) return this.defaultState();
      return { ...this.defaultState(), ...JSON.parse(raw) };
    }catch(e){ return this.defaultState(); }
  },

  save(state){ localStorage.setItem(this.KEY, JSON.stringify(state)); },

  today(){ return new Date().toISOString().slice(0,10); },

  dateOffset(daysAgo){
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString().slice(0,10);
  },

  addMeal(meal){
    const s = this.load();
    const d = this.today();
    if(!s.meals[d]) s.meals[d] = [];
    s.meals[d].push({ id: Date.now()+Math.random(), time: new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}), ...meal });
    this.save(s);
    return s;
  },

  updateMeal(id, changes){
    const s = this.load();
    const d = this.today();
    s.meals[d] = (s.meals[d]||[]).map(m => m.id === id ? { ...m, ...changes } : m);
    this.save(s);
    return s;
  },

  removeMeal(id){
    const s = this.load();
    const d = this.today();
    s.meals[d] = (s.meals[d]||[]).filter(m => m.id !== id);
    this.save(s);
    return s;
  },

  duplicateMealsFrom(fromDate, mealType){
    const s = this.load();
    const source = (s.meals[fromDate]||[]).filter(m => !mealType || m.meal === mealType);
    const d = this.today();
    if(!s.meals[d]) s.meals[d] = [];
    source.forEach(m=>{
      s.meals[d].push({ ...m, id: Date.now()+Math.random(), time: new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) });
    });
    this.save(s);
    return s;
  },

  addWater(ml){
    const s = this.load();
    const d = this.today();
    s.water[d] = (s.water[d]||0) + ml;
    if(s.water[d] < 0) s.water[d] = 0;
    this.save(s);
    return s;
  },

  addExercise(ex){
    const s = this.load();
    const d = this.today();
    if(!s.exercises[d]) s.exercises[d] = [];
    s.exercises[d].push(ex);
    this.save(s);
    return s;
  },

  addWeight(kg){
    const s = this.load();
    s.weights.push({ date: this.today(), kg });
    this.save(s);
    return s;
  },

  saveProfile(profile){
    const s = this.load();
    s.profile = profile;
    this.save(s);
    return s;
  },

  toggleFavoriteFood(name){
    const s = this.load();
    const i = s.favoriteFoods.indexOf(name);
    if(i === -1) s.favoriteFoods.push(name); else s.favoriteFoods.splice(i,1);
    this.save(s);
    return s;
  },

  saveFavoriteMeal(name, mealType, items){
    const s = this.load();
    s.favoriteMeals.push({ id: Date.now(), name, meal: mealType, items });
    this.save(s);
    return s;
  },

  removeFavoriteMeal(id){
    const s = this.load();
    s.favoriteMeals = s.favoriteMeals.filter(m => m.id !== id);
    this.save(s);
    return s;
  },

  saveFavoritePlan(name, days, plan){
    const s = this.load();
    s.favoritePlans.push({ id: Date.now(), name, days, plan });
    this.save(s);
    return s;
  },

  setLang(lang){
    const s = this.load();
    s.lang = lang;
    this.save(s);
    return s;
  }
};

/* ---------- Calorie / macro math (Mifflin-St Jeor) ---------- */
const CalicoCalc = {
  activityFactors:{ sedentary:1.2, light:1.375, moderate:1.55, active:1.725, athlete:1.9 },

  bmr({gender, weight, height, age}){
    const base = 10*weight + 6.25*height - 5*age;
    return gender === 'female' ? base - 161 : base + 5;
  },

  tdee(profile){
    const bmr = this.bmr(profile);
    return bmr * (this.activityFactors[profile.activity] || 1.375);
  },

  dailyGoal(profile){
    const tdee = this.tdee(profile);
    let goal = tdee;
    if(profile.goal === 'lose') goal = tdee - 500;
    if(profile.goal === 'gain') goal = tdee + 400;
    return Math.round(goal / 10) * 10;
  },

  macros(kcalGoal){
    return {
      protein: Math.round((kcalGoal*0.30)/4),
      carbs:   Math.round((kcalGoal*0.45)/4),
      fat:     Math.round((kcalGoal*0.25)/9)
    };
  }
};

/* ---------- Myanmar food database ---------- */
const CalicoFoods = [
  { name:'Mohinga', name_mm:'မုန့်ဟင်းခါး', category:'Rice & Noodles', emoji:'🍜', serving:'1 bowl (~400g)', kcal:390, protein:16, carbs:52, fat:12, fiber:3, restaurant:true },
  { name:'Shan Noodles', name_mm:'ရှမ်းခေါက်ဆွဲ', category:'Rice & Noodles', emoji:'🍲', serving:'1 bowl (~350g)', kcal:420, protein:18, carbs:58, fat:11, fiber:3, restaurant:true },
  { name:'Ohn No Khao Swe', name_mm:'အုန်းနို့ခေါက်ဆွဲ', category:'Rice & Noodles', emoji:'🥥', serving:'1 bowl (~400g)', kcal:520, protein:20, carbs:55, fat:22, fiber:2, restaurant:true, alt:'Shan Noodles' },
  { name:'Rice (Steamed)', name_mm:'ထမင်းကြို', category:'Rice & Noodles', emoji:'🍚', serving:'1 cup (~200g)', kcal:240, protein:5, carbs:53, fat:0.5, fiber:1 },
  { name:'Fried Rice', name_mm:'ထမင်းကြော်', category:'Rice & Noodles', emoji:'🍳', serving:'1 plate (~300g)', kcal:480, protein:14, carbs:62, fat:18, fiber:2, restaurant:true, alt:'Rice (Steamed)' },
  { name:'Coconut Noodles', name_mm:'အုန်းနို့ခေါက်ဆွဲသုပ်', category:'Rice & Noodles', emoji:'🍝', serving:'1 bowl (~350g)', kcal:460, protein:15, carbs:56, fat:18, fiber:2 },

  { name:'Chicken Curry', name_mm:'ကြက်သားဟင်း', category:'Curries', emoji:'🍛', serving:'1 cup (~250g)', kcal:340, protein:28, carbs:8, fat:22, fiber:1 },
  { name:'Pork Curry', name_mm:'ဝက်သားဟင်း', category:'Curries', emoji:'🍖', serving:'1 cup (~250g)', kcal:410, protein:24, carbs:7, fat:31, fiber:1, alt:'Chicken Curry' },
  { name:'Fish Curry', name_mm:'ငါးဟင်း', category:'Curries', emoji:'🐠', serving:'1 cup (~250g)', kcal:280, protein:26, carbs:6, fat:16, fiber:1 },
  { name:'Egg Curry', name_mm:'ကြက်ဥဟင်း', category:'Curries', emoji:'🥚', serving:'2 eggs (~200g)', kcal:260, protein:14, carbs:6, fat:20, fiber:1 },

  { name:'Bean Soup', name_mm:'ပဲဟင်းရည်', category:'Soups', emoji:'🥣', serving:'1 bowl (~250g)', kcal:150, protein:9, carbs:22, fat:3, fiber:6 },
  { name:'Chin Yay Kyaw Soup', name_mm:'ချဉ်ရည်ကြော်', category:'Soups', emoji:'🍲', serving:'1 bowl (~250g)', kcal:120, protein:7, carbs:14, fat:4, fiber:3 },
  { name:'Pumpkin Soup', name_mm:'ရွှေဖရုံသီးဟင်းရည်', category:'Soups', emoji:'🎃', serving:'1 bowl (~250g)', kcal:110, protein:3, carbs:20, fat:2, fiber:4 },

  { name:'Tea Leaf Salad', name_mm:'လက်ဖက်သုပ်', category:'Salads', emoji:'🥗', serving:'1 plate (~250g)', kcal:280, protein:9, carbs:20, fat:18, fiber:5, restaurant:true },
  { name:'Ginger Salad', name_mm:'ဂျင်းသုပ်', category:'Salads', emoji:'🥬', serving:'1 plate (~200g)', kcal:190, protein:5, carbs:15, fat:13, fiber:4 },
  { name:'Rakhine Fish Salad', name_mm:'ရခိုင်ငါးသုပ်', category:'Salads', emoji:'🐟', serving:'1 plate (~200g)', kcal:210, protein:20, carbs:6, fat:12, fiber:2 },

  { name:'Mont Lin Ma Yar', name_mm:'မုန့်လင်မယား', category:'Snacks', emoji:'🥮', serving:'2 pieces', kcal:210, protein:4, carbs:26, fat:10, fiber:1 },
  { name:'Samosa', name_mm:'စမူဆာ', category:'Snacks', emoji:'🥟', serving:'2 pieces', kcal:260, protein:6, carbs:28, fat:14, fiber:2, restaurant:true, alt:'Corn on the Cob' },
  { name:'E Kya Kway (Fried Dough)', name_mm:'ဲကြေးကွေး', category:'Snacks', emoji:'🥖', serving:'1 piece', kcal:230, protein:5, carbs:26, fat:12, fiber:1 },
  { name:'Corn on the Cob', name_mm:'ပြောင်းဖူး', category:'Snacks', emoji:'🌽', serving:'1 ear', kcal:120, protein:4, carbs:27, fat:1.5, fiber:3 },

  { name:'Paratha', name_mm:'ပလာတာ', category:'Breakfast', emoji:'🫓', serving:'1 piece', kcal:300, protein:6, carbs:35, fat:15, fiber:1, restaurant:true, alt:'Steamed Rice Cake' },
  { name:'Steamed Rice Cake', name_mm:'ထမင်းပေါင်း', category:'Breakfast', emoji:'🍙', serving:'2 pieces (~150g)', kcal:190, protein:4, carbs:40, fat:1, fiber:1 },
  { name:'Boiled Egg', name_mm:'ကြက်ဥပြုတ်', category:'Breakfast', emoji:'🥚', serving:'1 egg', kcal:78, protein:6, carbs:0.6, fat:5, fiber:0 },

  { name:'Shwe Yin Aye', name_mm:'ရွှေရင်အေး', category:'Desserts', emoji:'🍮', serving:'1 bowl (~200g)', kcal:280, protein:4, carbs:48, fat:8, fiber:1 },
  { name:'Mont Let Saung', name_mm:'မုန့်လက်ဆောင်း', category:'Desserts', emoji:'🍧', serving:'1 bowl (~180g)', kcal:220, protein:3, carbs:42, fat:5, fiber:1 },
  { name:'Sticky Rice with Coconut', name_mm:'ကောက်ညှင်းပေါင်း', category:'Desserts', emoji:'🍡', serving:'1 piece (~150g)', kcal:260, protein:4, carbs:44, fat:8, fiber:1 },

  { name:'Myanmar Milk Tea', name_mm:'လက်ဖက်ရည်', category:'Drinks', emoji:'🧋', serving:'1 cup (~250ml)', kcal:120, protein:2, carbs:18, fat:4, fiber:0, restaurant:true },
  { name:'Sugarcane Juice', name_mm:'ကြံရည်', category:'Drinks', emoji:'🥤', serving:'1 cup (~300ml)', kcal:180, protein:0, carbs:45, fat:0, fiber:0 },
  { name:'Fresh Lime Juice', name_mm:'သံပရာရည်', category:'Drinks', emoji:'🍋', serving:'1 cup (~300ml)', kcal:60, protein:0, carbs:15, fat:0, fiber:0 },

  { name:'Papaya (fresh)', name_mm:'သင်္ဘောသီး', category:'Fruits', emoji:'🍈', serving:'1 cup (~150g)', kcal:65, protein:1, carbs:16, fat:0.2, fiber:2.5 },
  { name:'Watermelon', name_mm:'ဖရဲသီး', category:'Fruits', emoji:'🍉', serving:'1 cup (~150g)', kcal:45, protein:1, carbs:11, fat:0.2, fiber:0.6 },
  { name:'Mango', name_mm:'သရက်သီး', category:'Fruits', emoji:'🥭', serving:'1 cup (~150g)', kcal:90, protein:1, carbs:22, fat:0.5, fiber:2 },
  { name:'Banana', name_mm:'ငှက်ပျောသီး', category:'Fruits', emoji:'🍌', serving:'1 medium', kcal:105, protein:1.3, carbs:27, fat:0.4, fiber:3 },

  { name:'Mixed Vegetables', name_mm:'ဟင်းသီးဟင်းရွက်', category:'Vegetables', emoji:'🥦', serving:'1 side (~120g)', kcal:70, protein:3, carbs:10, fat:2, fiber:4 },
  { name:'Stir-Fried Water Spinach', name_mm:'ကျင်းနှံ့ကြော်', category:'Vegetables', emoji:'🥬', serving:'1 side (~120g)', kcal:90, protein:2, carbs:8, fat:6, fiber:3 },

  { name:'Grilled Chicken + Veg', name_mm:'ကြက်သားကင် + ဟင်းသီးဟင်းရွက်', category:'Meat', emoji:'🍗', serving:'1 plate (~300g)', kcal:310, protein:34, carbs:12, fat:13, fiber:4 },
  { name:'Beef Stew', name_mm:'အမဲသားနှပ်', category:'Meat', emoji:'🥘', serving:'1 cup (~250g)', kcal:380, protein:30, carbs:9, fat:25, fiber:1, alt:'Grilled Chicken + Veg' },

  { name:'Grilled Fish', name_mm:'ငါးကင်', category:'Seafood', emoji:'🐟', serving:'1 fillet (~150g)', kcal:220, protein:30, carbs:0, fat:10, fiber:0 },
  { name:'Shrimp Curry', name_mm:'ပုစွန်ဟင်း', category:'Seafood', emoji:'🍤', serving:'1 cup (~200g)', kcal:260, protein:24, carbs:6, fat:15, fiber:0.5 },

  { name:'Tofu & Vegetable Stir-fry', name_mm:'တိုဟူးကြော်', category:'Vegetarian', emoji:'🧆', serving:'1 plate (~250g)', kcal:230, protein:14, carbs:16, fat:12, fiber:4 },
  { name:'Shan Tofu Salad', name_mm:'ရှမ်းတိုဟူးသုပ်', category:'Vegetarian', emoji:'🥙', serving:'1 plate (~200g)', kcal:250, protein:11, carbs:28, fat:10, fiber:3 },
];

const CalicoCategories = ['All','Rice & Noodles','Curries','Soups','Salads','Snacks','Breakfast','Desserts','Drinks','Fruits','Vegetables','Meat','Seafood','Vegetarian'];

function calicoFindAlternative(food){
  if(!food || !food.alt) return null;
  return CalicoFoods.find(f => f.name === food.alt) || null;
}

/* ---------- Tiny mock "AI" for the chatbot demo ---------- */
const CalicoAI = {
  reply(message, ctx){
    const m = message.toLowerCase();
    const food = CalicoFoods.find(f => m.includes(f.name.toLowerCase().split(' ')[0]));
    if(food){
      return `One typical serving of ${food.name} (${food.serving}) is estimated at approximately ${food.kcal} kcal — ${food.protein}g protein, ${food.carbs}g carbs, ${food.fat}g fat. This is an estimate and can vary with portion size and ingredients.`;
    }
    if(m.includes('breakfast')){
      return `For breakfast within your goal, Paratha with a boiled egg or a bowl of Mont Lin Ma Yar keeps it light. Want a higher-protein option instead?`;
    }
    if(m.includes('dinner')){
      return `Grilled Fish with steamed rice and vegetables is a solid dinner — filling, balanced, and easy to log. Want a lower-calorie version?`;
    }
    if(m.includes('left') || m.includes('remain')){
      const remaining = ctx && ctx.remaining != null ? ctx.remaining : 500;
      return `With about ${remaining} kcal left today, Bean Soup with a small rice portion or Tea Leaf Salad would fit well without going over.`;
    }
    if(m.includes('weight loss') || m.includes('lose')){
      return `For weight loss, try Tea Leaf Salad or Grilled Fish with vegetables — high in protein and fibre, lower in oil than fried dishes like Fried Rice.`;
    }
    if(m.includes('seafood') || m.includes("don't eat") || m.includes('allerg')){
      return `Noted — I'll avoid seafood in suggestions. Chicken Curry with steamed rice or Bean Soup are good alternatives.`;
    }
    if(m.includes('protein')){
      return `Grilled Chicken with vegetables (~34g protein) or Chicken Curry (~28g protein) are your best high-protein Myanmar options right now.`;
    }
    if(m.includes('exercise') || m.includes('after')){
      return `After exercise, a mix of protein and carbs helps recovery — Ohn No Khao Swe in a smaller portion, or Grilled Chicken with rice, both work well.`;
    }
    return `That's a good question — calorie estimates I give are always approximate and depend on portion size and ingredients. Could you tell me a bit more, like which meal or how many calories you have left today?`;
  }
};

/* ---------- Smart Meal Planner ---------- */
const CalicoPlanner = {
  buildDay(profile, seed){
    const byCat = cat => CalicoFoods.filter(f => f.category === cat);
    const pick = (list, i) => list[i % list.length];
    const breakfasts = profile.goal === 'gain'
      ? byCat('Breakfast').concat(byCat('Desserts')).filter(f=>f.kcal>=190)
      : byCat('Breakfast');
    const mains = profile.goal === 'lose'
      ? CalicoFoods.filter(f => f.kcal <= 320 && ['Curries','Salads','Seafood','Vegetarian','Soups'].includes(f.category))
      : profile.goal === 'gain'
        ? CalicoFoods.filter(f => f.kcal >= 300 && ['Curries','Meat','Seafood','Rice & Noodles'].includes(f.category))
        : CalicoFoods.filter(f => ['Curries','Meat','Seafood','Rice & Noodles'].includes(f.category));
    const snacks = profile.goal === 'gain'
      ? byCat('Desserts').concat(byCat('Drinks')).concat(byCat('Snacks'))
      : byCat('Fruits').concat(byCat('Snacks'));

    const day = [
      { slot:'Breakfast', food: pick(breakfasts, seed) },
      { slot:'Lunch',     food: pick(mains, seed+1) },
      { slot:'Snack',     food: pick(snacks, seed+2) },
      { slot:'Dinner',    food: pick(mains, seed+3) },
    ];
    day.total = day.reduce((s,d)=> s + d.food.kcal, 0);
    return day;
  },

  build(profile, days){
    const plan = [];
    for(let i=0;i<days;i++) plan.push(this.buildDay(profile, i*3));
    return plan;
  }
};

/* ---------- Simple i18n (English / Myanmar) ---------- */
const CalicoI18N = {
  dict: {
    nav_home:      { en:'Home',     mm:'ပင်မစာမျက်နှာ' },
    nav_track:     { en:'Track',    mm:'မှတ်တမ်း' },
    nav_scan:      { en:'Scan',     mm:'စကင်ဖတ်' },
    nav_progress:  { en:'Progress', mm:'တိုးတက်မှု' },
    nav_profile:   { en:'Profile',  mm:'ကိုယ်ရေးအချက်' },
    kcal_left:     { en:'kcal left today', mm:'ယနေ့ကျန်ရှိ kcal' },
    todays_meals:  { en:"Today's meals", mm:'ယနေ့ စားသောအစားအစာများ' },
    water:         { en:'Water', mm:'ရေ' },
    macros_today:  { en:'Macros today', mm:'ယနေ့ အာဟာရဓာတ်များ' },
    page_track:    { en:'Track food', mm:'အစားအစာ မှတ်တမ်းတင်ရန်' },
    page_scan:     { en:'Scan food', mm:'အစားအစာ စကင်ဖတ်ရန်' },
    page_progress: { en:'Progress', mm:'တိုးတက်မှု' },
    page_profile:  { en:'Profile', mm:'ကိုယ်ရေးအချက်အလက်' },
    page_history:  { en:'Food history', mm:'အစားအစာ မှတ်တမ်း' },
    page_favorites:{ en:'Favorites', mm:'အကြိုက်ဆုံးများ' },
    page_planner:  { en:'Smart meal planner', mm:'ဉာဏ်ကောင်းသုံး အစားအစာ အစီအစဉ်' },
  },
  setLang(lang){ document.documentElement.lang = lang === 'mm' ? 'my' : 'en'; },
  apply(lang){
    document.querySelectorAll('[data-i18n]').forEach(el=>{
      const key = el.dataset.i18n;
      if(this.dict[key]) el.textContent = this.dict[key][lang] || this.dict[key].en;
    });
    this.setLang(lang);
  }
};

/* ---------- Nav helper + language ---------- */
const CALICO_NAV_KEYS = {
  'dashboard.html':'nav_home', 'track.html':'nav_track',
  'scan.html':'nav_scan', 'progress.html':'nav_progress', 'profile.html':'nav_profile'
};

function calicoLabelNav(){
  document.querySelectorAll('.nav-item[data-page]').forEach(el=>{
    const key = CALICO_NAV_KEYS[el.dataset.page];
    if(!key) return;
    // Find the label node: a trailing text node, or the last <span> (scan tab already uses one).
    let labelNode = null;
    for(const node of el.childNodes){
      if(node.nodeType === 3 && node.textContent.trim()) labelNode = node;
      if(node.nodeType === 1 && node.tagName === 'SPAN' && !node.classList.contains('fab')) labelNode = node;
    }
    if(!labelNode) return;
    if(labelNode.nodeType === 3){
      const span = document.createElement('span');
      span.dataset.i18n = key;
      span.textContent = labelNode.textContent.trim();
      labelNode.replaceWith(span);
    } else {
      labelNode.dataset.i18n = key;
    }
  });
}

function calicoInitNav(){
  const file = location.pathname.split('/').pop() || 'dashboard.html';
  document.querySelectorAll('.nav-item[data-page]').forEach(el=>{
    el.classList.toggle('is-active', el.dataset.page === file);
  });
  calicoLabelNav();
  const s = CalicoStore.load();
  CalicoI18N.apply(s.lang || 'en');
}
document.addEventListener('DOMContentLoaded', calicoInitNav);
