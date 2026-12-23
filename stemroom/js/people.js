// Personal song lists, opened by writing your name. Remembered on this device.
import { html, useState, useEffect, useRef } from './lib.js';
import { api, useBus, bus, toast, guestName, setGuestName } from './api.js';
import { Icon, Thumb } from './ui.js';

const KEY = 'stemroom.person';
export function savedPerson() {
  try { const p = JSON.parse(localStorage.getItem(KEY)); return p?.id && p?.name ? p : null; } catch { return null; }
}
function save(p) {
  try { p ? localStorage.setItem(KEY, JSON.stringify({ id: p.id, name: p.name })) : localStorage.removeItem(KEY); } catch { /* private mode */ }
  setGuestName(p?.name || '');
  bus.dispatchEvent(new CustomEvent('person', { detail: p }));
}
export const closePerson = () => save(null);
export async function openPerson(name) {
  const p = await api.post('/api/people', { name });
  save(p);
  // Saying whether the list is new makes a mistyped name obvious.
  toast(p.created ? `Started a new list for ${p.name}` : `Welcome back, ${p.name}`);
  return p;
}

/** { person, songs, has(id), toggle(id) } for whoever is using this device. */
export function usePerson() {
  const [person, setPerson] = useState(savedPerson);
  const [songs, setSongs] = useState([]);
  const wanted = useRef();
  const loaded = useRef(false);
  wanted.current = person?.id;
  const refresh = async () => {
    const id = wanted.current;
    if (!id) return setSongs([]);
    try {
      const p = await api.get(`/api/people/${id}`);
      if (wanted.current === id) setSongs(p.songs);
    } catch (e) {
      // This device remembers a list the server doesn't have: open it again by name.
      const old = savedPerson();
      if (old?.id === id && /no longer exists/.test(e.message)) save(await api.post('/api/people', { name: old.name }));
      // Otherwise we're offline: keep what we have.
    }
  };
  useEffect(() => { setSongs([]); refresh(); }, [person?.id]);
  useBus('person', (p) => setPerson(p), []);
  useBus('library', refresh, []);
  useBus('state', () => { if (wanted.current && !loaded.current) { loaded.current = true; refresh(); } }, []);
  const has = (id) => songs.some((s) => s.songId === id);
  const toggle = async (id) => {
    const path = `/api/people/${person.id}/songs/${id}`;
    await (has(id) ? api.del(path) : api.put(path, {}));
    await refresh();
  };
  return { person, songs, has, toggle };
}

export function NameForm({ button = 'Open my list', autoFocus = false }) {
  const [draft, setDraft] = useState(guestName());
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!draft.trim() || busy) return;
    setBusy(true);
    try { await openPerson(draft); } catch (err) { toast(err.message, true); } finally { setBusy(false); }
  };
  return html`<form class="name-form" onSubmit=${submit}>
    <label class="field sm grow"><${Icon} name="user" size=${18} />
      <input aria-label="Your name" placeholder="Your name" maxLength="40" autocomplete="nickname" value=${draft} autoFocus=${autoFocus} onInput=${(e) => setDraft(e.target.value)} /></label>
    <button class="btn primary" type="submit" disabled=${busy || !draft.trim()}>${button}</button>
  </form>`;
}

/** Short version of the list for the phone page. */
export function MySongs() {
  const { person, songs } = usePerson();
  const [all, setAll] = useState([]);
  const [busy, setBusy] = useState(false);
  const refresh = () => api.get('/api/songs').then(setAll).catch(() => {});
  useEffect(() => { refresh(); }, []);
  useBus('library', refresh, []);
  if (!person) return null;
  const mine = songs.map((m) => all.find((s) => s.id === m.songId)).filter(Boolean);
  const queue = async (s) => {
    setBusy(true);
    try {
      await api.post(`/api/library/${s.id}/queue`, { singers: person.name, addedBy: person.name });
      toast(`${s.title} added to the queue`);
    } catch (e) { toast(e.message, true); } finally { setBusy(false); }
  };
  return html`<section class="stack" style="gap: 10px" aria-label="My songs">
    <div class="row" style="justify-content: space-between"><span class="eyebrow">My songs</span><a href="#/">Browse all songs</a></div>
    ${!mine.length && html`<p class="muted" style="margin: 0">Songs you add show up here, ready to sing again.</p>`}
    ${mine.map((s) => html`<div class="lib-item" key=${s.id}><${Thumb} src=${s.thumbnail} sm />
      <div class="stack grow" style="gap: 2px"><span class="ellipsis" style="font-weight: 600">${s.title}</span><span class="muted ellipsis" style="font-size: 13px">${s.artist}</span></div>
      <button class="btn sm" type="button" disabled=${busy} aria-label=${`Add ${s.title} to the queue`} onClick=${() => queue(s)}><${Icon} name="plus" size=${16} />Queue</button></div>`)}
  </section>`;
}
