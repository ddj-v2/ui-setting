function el(tag, text, cls) {
  const item = document.createElement(tag);
  if (text != null) item.textContent = text;
  if (cls) item.className = cls;
  return item;
}

function editor(field) {
  let rows;
  try { rows = JSON.parse(field.value); } catch { return; }
  if (!Array.isArray(rows) || !rows.every(r => typeof r?.name === 'string' && typeof r.prefixes === 'string')) return;
  const box = el('div', null, 'zj-editor');
  const list = el('div');
  const save = () => { field.value = JSON.stringify(rows); };
  function button(text, run) {
    const b = el('button', text, 'button');
    b.type = 'button';
    b.onclick = run;
    return b;
  }
  function draw() {
    list.replaceChildren();
    for (const [i, row] of rows.entries()) {
      const line = el('div', null, 'zj-line');
      for (const [key, title] of [['name', '分類名稱'], ['prefixes', '題號前綴']]) {
        const input = el('input');
        input.placeholder = title;
        input.setAttribute('aria-label', title + (i + 1));
        input.value = row[key];
        input.required = key === 'name';
        if (input.required) input.pattern = '.*\\S.*';
        input.oninput = () => { row[key] = input.value; save(); };
        line.append(input);
      }
      const label = el('label');
      const fallback = el('input');
      fallback.type = 'checkbox';
      fallback.checked = !!row.fallback;
      fallback.onchange = () => {
        rows.forEach(r => { r.fallback = r === row && fallback.checked; });
        draw();
      };
      label.append(fallback, ' 收納未匹配題目');
      const up = button('上移', () => {
        [rows[i - 1], rows[i]] = [row, rows[i - 1]];
        draw();
      });
      up.disabled = !i;
      line.append(label, up, button('刪除', () => { rows.splice(i, 1); draw(); }));
      list.append(line);
    }
    save();
  }
  box.append(list, button('＋ 新增分類', () => {
    rows.push({ name: '', prefixes: '' });
    draw();
    list.lastElementChild.querySelector('input').focus();
  }));
  draw();
  field.style.display = 'none';
  (field.closest('label') || field).after(box);
}

export function initLists(ctx) {
  if (ctx?.domainId !== 'ddj-v1') return;
  const field = document.querySelector('html.page--domain_edit textarea[name="zjBanks"]');
  if (field) editor(field);
}
