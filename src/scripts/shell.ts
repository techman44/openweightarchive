const one = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const dialog = one<HTMLDialogElement>('#lookup');
const field = one<HTMLInputElement>('.lookup input');
const list = one('.search-list');
const entries = JSON.parse(list.dataset.entries!) as string[][];
let at = 0;
function update() {
  const value = field.value.trim().toLowerCase().split(/\s+/);
  const hits = entries
    .filter((x) => value.every((term) => x.join(' ').toLowerCase().includes(term)))
    .slice(0, 18);
  list.replaceChildren();
  if (!hits.length) {
    const empty = document.createElement('p');
    empty.textContent = 'No matching models or benchmarks.';
    list.append(empty);
  }
  for (const [name, maker, path] of hits) {
    const node = document.createElement('a'),
      subtitle = document.createElement('small');
    node.href = path;
    node.textContent = name;
    subtitle.textContent = maker;
    node.append(subtitle);
    list.append(node);
  }
  at = 0;
  list.querySelector('a')?.classList.add('active');
  list.scrollTop = 0;
}
function search() {
  dialog.showModal();
  field.value = '';
  update();
  field.focus();
}
one('[data-lookup]').onclick = search;
one('.lookup .keybtn').onclick = () => dialog.close();
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close();
});
field.oninput = update;
field.onkeydown = (e) => {
  const links = Array.from(list.querySelectorAll('a'));
  if (!links.length) return;
  if (e.key === 'Enter') {
    e.preventDefault();
    links[at]?.click();
  }
  if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault();
    links[at].classList.remove('active');
    at = (at + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
    links[at].classList.add('active');
    links[at].scrollIntoView({ block: 'nearest' });
  }
};
const menu = one('.mobile-menu');
function toggle(open: boolean) {
  menu.setAttribute('aria-expanded', String(open));
  one('.nav').classList.toggle('expanded', open);
}
menu.onclick = () => toggle(menu.getAttribute('aria-expanded') === 'false');
document.addEventListener('click', (e) => {
  if (!(e.target as Element)?.closest('.site-header')) toggle(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') toggle(false);
  if (dialog.open || document.querySelector('dialog[open]')) return;
  if (
    ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') ||
    (e.key === '/' && !(e.target as Element)?.closest('input,textarea,select'))
  ) {
    e.preventDefault();
    search();
  }
});
one('.theme').onclick = () => {
  const html = document.documentElement;
  html.dataset.theme = html.dataset.theme === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem('owa-theme', html.dataset.theme);
  } catch {}
};
let shown: number;
function notify(text: string) {
  const box = one('.toast');
  box.hidden = false;
  box.textContent = text;
  clearTimeout(shown);
  shown = window.setTimeout(() => (box.hidden = true), 3000);
}
document.querySelectorAll<HTMLElement>('[data-copy]').forEach(
  (el) =>
    (el.onclick = async () => {
      const value = el.dataset.copy || location.href;
      try {
        await navigator.clipboard.writeText(value);
        notify(el.dataset.copy ? 'Copied to clipboard' : 'Link copied');
      } catch {
        window.prompt('Copy this text', value);
      }
    }),
);
document.querySelectorAll<HTMLSelectElement>('[data-navigate]').forEach(
  (s) =>
    (s.onchange = () => {
      if (s.value) location.assign(s.value);
    }),
);
type ChosenModel = { id: string; label: string };
const boxes = Array.from(document.querySelectorAll<HTMLInputElement>('input[data-select]'));
const tray = one('#selection');
if (boxes.length) {
  const mode = boxes[0].dataset.select === 'runs' ? 'runs' : 'models';
  const key = 'owa-' + mode + '-v1';
  let chosen: ChosenModel[] = [];
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(key) || '[]');
    if (Array.isArray(saved))
      chosen = saved
        .filter(
          (item) =>
            item &&
            typeof item.id === 'string' &&
            /^[a-z0-9-]{1,200}$/.test(item.id) &&
            typeof item.label === 'string',
        )
        .slice(0, 4);
  } catch {}
  const link = one<HTMLAnchorElement>('#selection a');
  function sync() {
    try {
      sessionStorage.setItem(key, JSON.stringify(chosen));
    } catch {}
    for (const box of boxes) {
      box.checked = chosen.some((s) => s.id === box.value);
      box.closest('tr,article')?.classList.toggle('picked', box.checked);
    }
    tray.hidden = !chosen.length;
    one('#selection strong').textContent = chosen.length + ' / 4 selected';
    link.href = '/compare?' + mode + '=' + chosen.map((v) => v.id).join(',');
    const items = one('.tray-items');
    items.replaceChildren();
    for (const pick of chosen) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = pick.label + ' ×';
      button.setAttribute('aria-label', 'Remove ' + pick.label);
      button.onclick = () => {
        chosen = chosen.filter((s) => s.id !== pick.id);
        sync();
      };
      items.append(button);
    }
  }
  boxes.forEach(
    (box) =>
      (box.onchange = () => {
        chosen = chosen.filter((s) => s.id !== box.value);
        if (box.checked && chosen.length === 4) {
          notify('Compare up to four at a time. Remove one first.');
        } else if (box.checked) chosen.push({ id: box.value, label: box.dataset.label || box.value });
        sync();
      }),
  );
  one('#selection .clear').onclick = () => {
    chosen = [];
    sync();
  };
  sync();
  window.addEventListener('pageshow', sync);
}
document.querySelectorAll<HTMLElement>('[data-filter-area]').forEach((area) => {
  const q = area.querySelector<HTMLInputElement>('[data-filter-q]');
  const selects = [...area.querySelectorAll<HTMLSelectElement>('[data-filter-by]')];
  const rows = [...area.querySelectorAll<HTMLElement>('[data-searchable]')];
  const empty = area.querySelector<HTMLElement>('[data-none]');
  const counter = area.querySelector<HTMLElement>('[data-showing]');
  const sort = area.querySelector<HTMLSelectElement>('[data-filter-sort]');
  if (sort)
    sort.onchange = () => {
      const target = new URL(sort.value, location.href);
      if (q?.value) target.searchParams.set('q', q.value);
      for (const select of selects)
        if (select.value) target.searchParams.set(select.dataset.filterBy!, select.value);
      location.assign(target.href);
    };
  function filter() {
    let n = 0;
    for (const row of rows) {
      const matching = (q?.value.trim().toLowerCase().split(/\s+/) || []).every((term) =>
        row.dataset.searchable!.toLowerCase().includes(term),
      );
      row.hidden = !(
        matching && selects.every((s) => !s.value || row.dataset[s.dataset.filterBy!] === s.value)
      );
      if (!row.hidden) n++;
    }
    if (empty) empty.hidden = !!n;
    if (counter) counter.textContent = String(n);
  }
  q?.addEventListener('input', filter);
  selects.forEach((s) => (s.onchange = filter));
  area.querySelectorAll<HTMLElement>('[data-reset]').forEach(
    (el) =>
      (el.onclick = () => {
        selects.forEach((s) => (s.value = ''));
        if (q) q.value = '';
        filter();
      }),
  );
  filter();
});
