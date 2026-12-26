import type { DriveApi } from '../drive/client';
import type { JNoteDB } from '../store/db';

/**
 * What a note is connected to in the other apps: people, meetings, ideas, stories, moments on the timeline.
 * Brain (a separate, private app) works this out and keeps one file up to date in the folder beside JNote; this only reads it.
 */
export const CONNECTIONS_FOLDER = 'Connections';
const FILE = 'connections.json';
const KEY = 'brain-connections';
const CHECK_EVERY = 3 * 3600 * 1000;

interface Item { app: string; kind: string; title: string; link: string; when?: string }
export interface Elsewhere { key: string; group: string; title: string; url: string; when?: string; why: string }

const GROUPS: Record<string, string> = {
  person: 'People', company: 'Companies', project: 'Projects', place: 'Places', story: 'Stories', moment: 'Timeline', idea: 'Ideas', meeting: 'Meetings', recipe: 'Recipes', file: 'Other files',
};
const ORDER = Object.values(GROUPS);

/** Everything connected to each note, by the note's permanent id. */
export class Connections {
  private readonly byNote = new Map<string, Elsewhere[]>();

  constructor(items: Record<string, Item>, links: Array<[string, string, string]>) {
    const add = (self: string, other: string, why: string) => {
      const x = items[other];
      // Handbook pages have their own, fuller list under the note.
      if (!self.startsWith('note:') || !x || !GROUPS[x.kind] || typeof x.title !== 'string' || !String(x.link).startsWith('https://')) return;
      const id = self.slice(5);
      const list = this.byNote.get(id) ?? [];
      list.push({ key: other, group: GROUPS[x.kind], title: x.title, url: x.link, when: x.when, why: String(why ?? '') });
      this.byNote.set(id, list);
    };
    for (const [a, b, why] of links) { add(a, b, why); add(b, a, why); }
  }

  /** Best first within each group, a few of each. */
  of(noteId: string | undefined, most = 5): Elsewhere[] {
    const all = (noteId && this.byNote.get(noteId)) || [];
    return ORDER.flatMap((g) => all.filter((x) => x.group === g).slice(0, most));
  }
}

export function parseConnections(text: string): Connections | undefined {
  try {
    const x = JSON.parse(text) as { kind?: string; v?: number; items?: Record<string, Item>; links?: Array<[string, string, string]> };
    return x?.kind === 'brain-connections' && x.v === 1 && x.items && typeof x.items === 'object' && Array.isArray(x.links) ? new Connections(x.items, x.links.filter(Array.isArray)) : undefined;
  } catch {
    return undefined;
  }
}

interface Saved { stamp: string; text: string }

/** The copy on this device, if any: works offline. */
export async function savedConnections(db: JNoteDB): Promise<Connections | undefined> {
  const saved = await db.getKv<Saved>(KEY);
  return saved && parseConnections(saved.text);
}

/** Looks in Drive every few hours. Resolves to the newer connections, or undefined if nothing changed. */
export async function refreshConnections(db: JNoteDB, drive: DriveApi, rootId: string, now = Date.now()): Promise<Connections | undefined> {
  if (now - ((await db.getKv<number>(`${KEY}-checked`)) ?? 0) < CHECK_EVERY) return undefined;
  const parent = (await drive.getFile(rootId)).parents?.[0];
  const folder = parent && (await drive.findFolder(parent, CONNECTIONS_FOLDER));
  const file = folder ? (await drive.listChildren(folder.id)).find((f) => f.name === FILE && !f.trashed) : undefined;
  let fresh: Connections | undefined;
  const stamp = file && `${file.id} ${file.modifiedTime ?? ''}`;
  if (file && stamp !== (await db.getKv<Saved>(KEY))?.stamp) {
    const text = await drive.downloadText(file.id);
    fresh = parseConnections(text);
    if (fresh) await db.setKv(KEY, { stamp: stamp!, text } satisfies Saved);
  }
  await db.setKv(`${KEY}-checked`, now);
  return fresh;
}
