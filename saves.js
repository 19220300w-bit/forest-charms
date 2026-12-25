// File format stays independent of the display name and artwork.
const saveFormat = 'forest-charms';
const formatVersion = 1;
const maxFileBytes = 64 * 1024;

function invalidSave() {
  throw new Error('Файл повреждён или содержит неверные игровые данные.');
}

// Build new objects from allowed values only. File contents never become markup.
function validatedState(value) {
  const integer = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;
  const isColor = c => integer(c, 0, names.length - 1);
  if (!value || !integer(value.level, 1, 999999999) ||
      !Array.isArray(value.b) || value.b.length !== size ||
      !Array.isArray(value.goals) || value.goals.length !== 3) invalidSave();

  const b = value.b.map(t => {
    if (!t || !isColor(t.c) || !integer(t.h, 0, 2) ||
        !['','row','col','rain','boom','fly'].includes(t.s) || (t.h && t.s)) invalidSave();
    return tile(t.c, t.h, t.s);
  });
  const goals = value.goals.map(g => {
    if (!g || !(isColor(g.id) || ['ice','bonus','chain'].includes(g.id)) ||
        !integer(g.max, 1, 100) || !integer(g.n, 0, g.max)) invalidSave();
    return {id:g.id, max:g.max, n:g.n};
  });
  const ice = goals.find(g => g.id === 'ice');
  if (!ice || ice.max > 10 || ice.max - ice.n !== b.filter(t => t.h).length ||
      !goals.some(g => isColor(g.id)) || new Set(goals.map(g => g.id)).size !== 3 ||
      pairs.some(([i,j]) => b[i].h && b[j].h) || formations(b).length) invalidSave();
  return {level:value.level, goals, b};
}
function snapshot(boardState) {
  return {game:saveFormat, version:formatVersion, savedAt:new Date().toISOString(), state:validatedState(boardState)};
}
function checkedSnapshot(data) {
  if (data?.game !== saveFormat) throw new Error('Выберите JSON-файл, экспортированный из «Лесных чар».');
  if (data.version !== formatVersion) throw new Error('Эта версия сохранения пока не поддерживается.');
  if (typeof data.savedAt !== 'string' || !Number.isFinite(Date.parse(data.savedAt))) invalidSave();
  return {game:saveFormat, version:formatVersion, savedAt:data.savedAt, state:validatedState(data.state)};
}
async function readSnapshot(file) {
  if (!file.size) throw new Error('Файл пуст. Выберите другое сохранение.');
  if (file.size > maxFileBytes) throw new Error('Файл слишком большой. Выберите сохранение до 64 КБ.');
  let data;
  try {
    data = JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('Не удалось прочитать JSON. Проверьте файл и повторите попытку.');
  }
  return checkedSnapshot(data);
}
function downloadSnapshot(boardState) {
  const data = snapshot(boardState);
  const blob = new Blob([JSON.stringify(data)], {type:'application/json'});
  const a = document.createElement('a');
  const stamp = data.savedAt.slice(0,19).replace(/:/g,'-');
  a.href = URL.createObjectURL(blob);
  a.download = 'forest-charms-level-' + data.state.level + '-' + stamp + 'Z.json';
  a.hidden = true;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
