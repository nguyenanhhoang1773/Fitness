let API_BASE = localStorage.getItem('fitnessapp_admin_api_base') || 'http://localhost:3001';
let data = { users: [], exercises: [], foods: [], plans: [] };
let dashboard = null;
let activeSection = 'dashboard';
let editing = null;

const labels = {
  dashboard: 'Tổng quan hệ thống',
  users: 'Quản lý người dùng',
  exercises: 'Quản lý bài tập',
  foods: 'Quản lý dinh dưỡng',
  plans: 'Quản lý kế hoạch',
  reports: 'Báo cáo quản trị'
};

const schemas = {
  users: [
    ['clerkId', 'Clerk ID', 'text', true],
    ['name', 'Họ tên', 'text', true],
    ['email', 'Email', 'email', true],
    ['location', 'Địa điểm', 'text'],
    ['goal', 'Mục tiêu', 'select', true, ['fat_loss', 'muscle_gain', 'maintain', 'endurance']],
    ['fitnessLevel', 'Cấp độ', 'select', true, ['beginner', 'intermediate', 'advanced']],
    ['activityLevel', 'Mức vận động', 'select', true, ['sedentary', 'light', 'moderate', 'active', 'very_active']],
    ['gender', 'Giới tính', 'select', false, ['', 'male', 'female']],
    ['age', 'Tuổi', 'number'],
    ['height', 'Chiều cao', 'number'],
    ['currentWeight', 'Cân nặng hiện tại', 'number'],
    ['goalWeight', 'Cân nặng mục tiêu', 'number'],
    ['dailyCalories', 'Calories/ngày', 'number']
  ],
  exercises: [
    ['exercise_id', 'Mã bài tập', 'text', true],
    ['name', 'Tên tiếng Anh', 'text', true],
    ['name_vi', 'Tên tiếng Việt', 'text'],
    ['location', 'Địa điểm tập', 'text'],
    ['muscle_group', 'Nhóm cơ', 'text', true],
    ['equipment', 'Thiết bị', 'text'],
    ['difficulty', 'Độ khó', 'select', true, ['beginner', 'intermediate', 'advanced']],
    ['calories_burn_per_min', 'Kcal/phút', 'number'],
    ['suitable_goals', 'Mục tiêu phù hợp', 'text'],
    ['suitable_level', 'Cấp độ phù hợp', 'text'],
    ['movement_type', 'Loại chuyển động', 'text'],
    ['alternatives', 'Bài thay thế', 'text'],
    ['image_url', 'Ảnh URL', 'url'],
    ['instructions', 'Hướng dẫn', 'textarea']
  ],
  foods: [
    ['name', 'Tên món ăn', 'text', true],
    ['category', 'Danh mục', 'text', true],
    ['calories_100g', 'Calories/100g', 'number'],
    ['protein_100g', 'Protein/100g', 'number'],
    ['carb_100g', 'Carb/100g', 'number'],
    ['fat_100g', 'Fat/100g', 'number'],
    ['fiber_100g', 'Fiber/100g', 'number'],
    ['suitable_meal', 'Bữa phù hợp', 'text'],
    ['goal_suitability', 'Mục tiêu phù hợp', 'text'],
    ['image_url', 'Ảnh URL', 'url'],
    ['ingredients', 'Nguyên liệu', 'textarea'],
    ['recipe', 'Công thức', 'textarea'],
    ['notes', 'Ghi chú', 'textarea']
  ],
  plans: [
    ['userId', 'User ID', 'text', true],
    ['weekStart', 'Ngày bắt đầu tuần', 'date', true],
    ['planType', 'Kiểu kế hoạch', 'text'],
    ['planLabel', 'Nhãn kế hoạch', 'text'],
    ['confidence', 'Độ tin cậy', 'number'],
    ['targetCalories', 'Mục tiêu kcal', 'number'],
    ['isAIGenerated', 'Tạo bằng AI', 'select', true, ['true', 'false']]
  ]
};

const arrayFields = new Set(['location', 'suitable_goals', 'suitable_level', 'alternatives', 'suitable_meal', 'goal_suitability']);
const numberFields = new Set(['age', 'height', 'startWeight', 'currentWeight', 'goalWeight', 'dailyCalories', 'calories_burn_per_min', 'calories_100g', 'protein_100g', 'carb_100g', 'fat_100g', 'fiber_100g', 'confidence', 'targetCalories']);

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

async function api(path, options = {}) {
  const response = await fetch(`${API_BASE.replace(/\/$/, '')}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const text = await response.text();
  const body = text ? JSON.parse(text) : null;
  if (!response.ok) throw new Error(body?.error || `HTTP ${response.status}`);
  return body;
}

async function loadAll() {
  setBusy(true);
  try {
    const [dash, users, exercises, foods, plans] = await Promise.all([
      api('/api/admin/dashboard'),
      api('/api/admin/users?limit=500'),
      api('/api/admin/exercises?limit=500'),
      api('/api/admin/foods?limit=500'),
      api('/api/admin/plans?limit=500')
    ]);
    dashboard = dash;
    data = {
      users: users.items.map(normalizeRecord),
      exercises: exercises.items.map(normalizeRecord),
      foods: foods.items.map(normalizeRecord),
      plans: plans.items.map(normalizeRecord)
    };
    render();
    toast('Đã tải dữ liệu thật từ MongoDB');
  } catch (error) {
    dashboard = null;
    data = { users: [], exercises: [], foods: [], plans: [] };
    render();
    toast(`Không kết nối được backend/MongoDB: ${error.message}`);
  } finally {
    setBusy(false);
  }
}

function normalizeRecord(item) {
  return { ...item, id: item._id || item.id };
}

function setBusy(isBusy) {
  $('#syncApi').disabled = isBusy;
  $('#syncApi').textContent = isBusy ? 'Đang tải...' : 'Tải lại từ MongoDB';
}

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2800);
}

function normalize(value) {
  return String(value ?? '').toLowerCase();
}

function matchesSearch(item) {
  const term = normalize($('#globalSearch').value);
  if (!term) return true;
  return Object.values(item).some((value) => normalize(Array.isArray(value) ? value.join(', ') : value).includes(term));
}

function render() {
  $('#pageTitle').textContent = labels[activeSection];
  renderDashboard();
  renderUsers();
  renderExercises();
  renderFoods();
  renderPlans();
  fillFoodCategories();
  $('#addRecord').style.display = schemas[activeSection] ? 'inline-flex' : 'none';
}

function renderDashboard() {
  const counts = dashboard?.counts || {};
  const metrics = dashboard?.metrics || {};
  $('#statUsers').textContent = counts.users ?? data.users.length;
  $('#statExercises').textContent = counts.exercises ?? data.exercises.length;
  $('#statFoods').textContent = counts.foods ?? data.foods.length;
  $('#statPlans').textContent = counts.plans ?? data.plans.length;
  $('#metricCalories').textContent = Math.round(metrics.avgCalories || 0).toLocaleString('vi-VN');
  $('#metricAdvanced').textContent = metrics.advancedExercises || 0;
  $('#metricProtein').textContent = `${Number(metrics.avgProtein || 0).toFixed(1)}g`;
  $('#metricCompletion').textContent = `${Math.round(Number(metrics.avgPlanConfidence || 0) * 100)}%`;
  $('#lastUpdated').textContent = dashboard ? `MongoDB - ${new Date().toLocaleString('vi-VN')}` : 'Chưa kết nối MongoDB';

  const activities = (dashboard?.recent || []).map(({ type, item }) => [type, describeRecent(type, item)]);
  $('#activityList').innerHTML = activities.length
    ? activities.map(([type, text]) => `<div class="activity-item"><strong>${type}</strong><span>${escapeHtml(text)}</span></div>`).join('')
    : '<div class="activity-item"><strong>Trạng thái</strong><span>Chưa có dữ liệu từ database</span></div>';
}

function describeRecent(type, item) {
  if (type === 'Người dùng' || type === 'Nguoi dung') return `${item.name || item.email || item._id} - ${labelGoal(item.goal)}`;
  if (type === 'Bài tập' || type === 'Bai tap') return `${item.name_vi || item.name || item._id} - ${item.muscle_group || ''}`;
  if (type === 'Món ăn' || type === 'Mon an') return `${item.name || item._id} - ${item.category || ''}`;
  return `${item.planLabel || item.planType || item.userId || item._id}`;
}

function renderUsers() {
  const goal = $('#userGoalFilter').value;
  const rows = data.users.filter(matchesSearch).filter((u) => !goal || u.goal === goal);
  $('#usersTable').innerHTML = rows.length ? rows.map((u) => `
    <tr>
      <td><strong>${escapeHtml(u.name)}</strong><br><small>${escapeHtml(u.clerkId)}</small></td>
      <td>${escapeHtml(u.email)}</td>
      <td><span class="pill">${labelGoal(u.goal)}</span></td>
      <td>${labelLevel(u.fitnessLevel || 'beginner')}</td>
      <td>${Number(u.currentWeight || 0)} kg</td>
      <td>${actions('users', u.id)}</td>
    </tr>`).join('') : emptyRow(6);
}

function renderExercises() {
  const difficulty = $('#exerciseDifficultyFilter').value;
  const rows = data.exercises.filter(matchesSearch).filter((e) => !difficulty || e.difficulty === difficulty);
  $('#exercisesTable').innerHTML = rows.length ? rows.map((e) => `
    <tr>
      <td><strong>${escapeHtml(e.name_vi || e.name)}</strong><br><small>${escapeHtml(e.exercise_id || e.name)}</small></td>
      <td>${escapeHtml(e.muscle_group)}</td>
      <td>${escapeHtml(e.equipment || 'Không cần')}</td>
      <td><span class="pill ${e.difficulty === 'advanced' ? 'warn' : ''}">${labelLevel(e.difficulty)}</span></td>
      <td>${Number(e.calories_burn_per_min || 0)}</td>
      <td>${renderImageUrl(e.image_url)}</td>
      <td>${actions('exercises', e.id)}</td>
    </tr>`).join('') : emptyRow(7);
}

function renderFoods() {
  const category = $('#foodCategoryFilter').value;
  const rows = data.foods.filter(matchesSearch).filter((f) => !category || f.category === category);
  $('#foodsTable').innerHTML = rows.length ? rows.map((f) => `
    <tr>
      <td><strong>${escapeHtml(f.name)}</strong></td>
      <td>${escapeHtml(f.category)}</td>
      <td>${Number(f.calories_100g || 0)} kcal</td>
      <td>${Number(f.protein_100g || 0)}g</td>
      <td>${escapeHtml(formatArray(f.goal_suitability))}</td>
      <td>${renderImageUrl(f.image_url)}</td>
      <td>${actions('foods', f.id)}</td>
    </tr>`).join('') : emptyRow(7);
}

function renderPlans() {
  const status = $('#planStatusFilter').value;
  const rows = data.plans.filter(matchesSearch).filter((p) => !status || planStatus(p) === status);
  $('#plansTable').innerHTML = rows.length ? rows.map((p) => `
    <tr>
      <td><strong>${escapeHtml(p.planLabel || p.planType || 'Kế hoạch')}</strong><br><small>${formatDate(p.weekStart)}</small></td>
      <td>${escapeHtml(p.userId)}</td>
      <td>${escapeHtml(p.planType || '')}</td>
      <td>${Number(p.targetCalories || 0).toLocaleString('vi-VN')}</td>
      <td><span class="pill ${planStatus(p) !== 'active' ? 'warn' : ''}">${labelStatus(planStatus(p))}</span></td>
      <td>${actions('plans', p.id)}</td>
    </tr>`).join('') : emptyRow(6);
}

function emptyRow(colspan) {
  return `<tr><td colspan="${colspan}">Không có dữ liệu. Hãy kiểm tra backend/MongoDB hoặc thêm bản ghi mới.</td></tr>`;
}

function planStatus(plan) {
  if (!plan.weekStart) return 'draft';
  const weekStart = new Date(plan.weekStart);
  const now = new Date();
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);
  if (now >= weekStart && now < weekEnd) return 'active';
  return now < weekStart ? 'draft' : 'paused';
}

function fillFoodCategories() {
  const select = $('#foodCategoryFilter');
  const current = select.value;
  const categories = [...new Set(data.foods.map((f) => f.category).filter(Boolean))].sort();
  select.innerHTML = '<option value="">Tất cả danh mục</option>' + categories.map((c) => `<option value="${escapeAttr(c)}">${escapeHtml(c)}</option>`).join('');
  select.value = categories.includes(current) ? current : '';
}

function actions(type, id) {
  return `<div class="row-actions">
    <button class="ghost" data-edit="${type}:${id}">Sửa</button>
    <button class="danger" data-delete="${type}:${id}">Xóa</button>
  </div>`;
}

function renderImageUrl(url) {
  if (!url) return '<span class="muted">Chưa có</span>';
  return `<a class="image-link" href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(shortUrl(url))}</a>`;
}

function shortUrl(url) {
  const text = String(url);
  if (text.length <= 34) return text;
  return `${text.slice(0, 18)}...${text.slice(-12)}`;
}

function openDialog(type, id = null) {
  editing = { type, id };
  const item = id ? data[type].find((record) => record.id === id) : {};
  $('#dialogTitle').textContent = id ? 'Sửa dữ liệu MongoDB' : 'Thêm mới vào MongoDB';
  $('#formFields').innerHTML = schemas[type].map(([key, label, inputType, required, options]) => {
    const value = formValue(item?.[key], inputType);
    const req = required ? 'required' : '';
    if (inputType === 'select') {
      return `<div class="field"><label for="${key}">${label}</label><select id="${key}" name="${key}" ${req}>${options.map((option) => `<option value="${option}" ${String(value) === String(option) ? 'selected' : ''}>${labelOption(key, option)}</option>`).join('')}</select></div>`;
    }
    if (inputType === 'textarea') {
      return `<div class="field full"><label for="${key}">${label}</label><textarea id="${key}" name="${key}" ${req}>${escapeHtml(value)}</textarea></div>`;
    }
    return `<div class="field"><label for="${key}">${label}</label><input id="${key}" name="${key}" type="${inputType}" value="${escapeAttr(value)}" ${req} /></div>`;
  }).join('');
  $('#recordDialog').showModal();
}

function formValue(value, inputType) {
  if (inputType === 'date' && value) return new Date(value).toISOString().slice(0, 10);
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'boolean') return String(value);
  return value ?? '';
}

async function saveRecord(event) {
  event.preventDefault();
  const body = {};
  schemas[editing.type].forEach(([key]) => {
    const field = $(`#formFields [name="${key}"]`);
    const value = parseField(key, field.value);
    if (value !== '') body[key] = value;
  });

  try {
    if (editing.id) {
      await api(`/api/admin/${editing.type}/${editing.id}`, { method: 'PATCH', body: JSON.stringify(body) });
      toast('Đã cập nhật MongoDB');
    } else {
      await api(`/api/admin/${editing.type}`, { method: 'POST', body: JSON.stringify(body) });
      toast('Đã thêm vào MongoDB');
    }
    $('#recordDialog').close();
    await loadAll();
  } catch (error) {
    toast(`Lưu thất bại: ${error.message}`);
  }
}

function parseField(key, value) {
  const trimmed = value.trim();
  if (numberFields.has(key)) return trimmed === '' ? '' : Number(trimmed);
  if (arrayFields.has(key)) return trimmed ? trimmed.split(',').map((item) => item.trim()).filter(Boolean) : [];
  if (key === 'isAIGenerated') return trimmed === 'true';
  if (key === 'weekStart') return trimmed ? new Date(trimmed).toISOString() : '';
  return trimmed;
}

async function deleteRecord(type, id) {
  const item = data[type].find((record) => record.id === id);
  const name = item?.name || item?.planLabel || item?.email || id;
  if (!confirm(`Xóa "${name}" khỏi MongoDB?`)) return;
  try {
    await api(`/api/admin/${type}/${id}`, { method: 'DELETE' });
    toast('Đã xóa khỏi MongoDB');
    await loadAll();
  } catch (error) {
    toast(`Xóa thất bại: ${error.message}`);
  }
}

async function reloadFromApi() {
  API_BASE = $('#apiBase').value.trim() || 'http://localhost:3001';
  localStorage.setItem('fitnessapp_admin_api_base', API_BASE);
  await loadAll();
}

function exportCsv(type) {
  const rows = data[type];
  if (!rows.length) return toast('Không có dữ liệu để xuất');
  const keys = Object.keys(rows[0]).filter((key) => !['__v'].includes(key));
  const csv = [keys.join(','), ...rows.map((row) => keys.map((key) => `"${String(formatArray(row[key])).replaceAll('"', '""')}"`).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fitnessapp-${type}-mongodb.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function formatArray(value) {
  if (Array.isArray(value)) return value.join(', ');
  if (value && typeof value === 'object') return JSON.stringify(value);
  return value ?? '';
}

function formatDate(value) {
  if (!value) return 'Chưa có ngày';
  return new Date(value).toLocaleDateString('vi-VN');
}

function labelGoal(value) {
  return ({ fat_loss: 'Giảm mỡ', muscle_gain: 'Tăng cơ', maintain: 'Duy trì', endurance: 'Sức bền' })[value] || value || '';
}

function labelLevel(value) {
  return ({ beginner: 'Cơ bản', intermediate: 'Trung cấp', advanced: 'Nâng cao' })[value] || value || '';
}

function labelOption(key, value) {
  if (!value) return 'Không chọn';
  if (key === 'goal' || key === 'planType') return labelGoal(value);
  if (key === 'fitnessLevel' || key === 'difficulty') return labelLevel(value);
  if (key === 'activityLevel') {
    return ({ sedentary: 'Ít vận động', light: 'Nhẹ', moderate: 'Vừa phải', active: 'Năng động', very_active: 'Rất năng động' })[value] || value;
  }
  if (key === 'gender') return ({ male: 'Nam', female: 'Nữ' })[value] || value;
  if (key === 'isAIGenerated') return value === 'true' ? 'Có' : 'Không';
  return value;
}

function labelStatus(value) {
  return ({ active: 'Đang áp dụng', draft: 'Bản nháp', paused: 'Đã qua tuần' })[value] || value || '';
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[char]);
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll('\n', '&#10;');
}

$$('.nav-item').forEach((button) => {
  button.addEventListener('click', () => {
    activeSection = button.dataset.section;
    $$('.nav-item').forEach((item) => item.classList.toggle('active', item === button));
    $$('.section').forEach((section) => section.classList.toggle('active', section.id === activeSection));
    render();
  });
});

$('#apiBase').value = API_BASE;
$('#globalSearch').addEventListener('input', render);
$('#addRecord').addEventListener('click', () => openDialog(activeSection));
$('#saveRecord').addEventListener('click', saveRecord);
$('#syncApi').addEventListener('click', reloadFromApi);
['userGoalFilter', 'exerciseDifficultyFilter', 'foodCategoryFilter', 'planStatusFilter'].forEach((id) => {
  $(`#${id}`).addEventListener('change', render);
});

document.body.addEventListener('click', (event) => {
  const edit = event.target.closest('[data-edit]');
  const del = event.target.closest('[data-delete]');
  const exp = event.target.closest('[data-export]');
  if (edit) {
    const [type, id] = edit.dataset.edit.split(':');
    openDialog(type, id);
  }
  if (del) {
    const [type, id] = del.dataset.delete.split(':');
    deleteRecord(type, id);
  }
  if (exp) exportCsv(exp.dataset.export);
});

render();
loadAll();
