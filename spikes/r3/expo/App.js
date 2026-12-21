import { FlashList } from '@shopify/flash-list';
import * as SQLite from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, Text, TextInput, View } from 'react-native';
import B from './bench';

const say = (tag, o) => console.log(tag + ' ' + JSON.stringify(o));
const frame = () => new Promise((r) => requestAnimationFrame(r));
const Row = ({ item }) => (
  <View style={st.row}>
    <Text style={st.time}>{new Date(item.at).toISOString().slice(11, 16)}</Text>
    <Text style={st.body}>{item.body}</Text>
    <Text style={st.time}>{item.minor ? (item.minor / 100).toFixed(2) : ''}</Text>
  </View>
);

export default function App() {
  const [rows, setRows] = useState([]);
  const list = useRef(null), started = useRef(false);
  useEffect(() => {
    if (started.current) return; started.current = true;
    (async () => {
      const d = await SQLite.openDatabaseAsync('spike.db');
      await d.execAsync(`PRAGMA key = "x'${'11'.repeat(32)}'"; PRAGMA journal_mode = WAL;`);
      const db = {
        exec: (s) => d.execAsync(s), all: (s) => d.getAllAsync(s),
        insertMany: (s, r) => d.withTransactionAsync(async () => {
          const q = d.prepareSync(s); try { for (const x of r) q.executeSync(x); } finally { q.finalizeSync(); }
        }),
      };
      for (const s of B.SCHEMA) await db.exec(s);
      const n = (await db.all(B.Q.count()))[0].n;
      setRows(await db.all(B.Q.day(B.LAST_DAY)));
      await frame(); await frame();
      say('FIRST_DAY', { records: n });
      if (n > 0) { say('LAUNCH_DONE', {}); return; }
      say('ENV', { cipher: (await db.all('PRAGMA cipher_version'))[0] ?? null, sqlite: (await db.all('SELECT sqlite_version() AS v'))[0].v, hermes: !!globalThis.HermesInternal });
      say('RESULT', await B.run(db, 'expo-sqlite-sqlcipher'));
      setRows(await db.all('SELECT id, kind, at, minor, body FROM rec ORDER BY at DESC LIMIT 1500'));
      await frame(); await frame();
      const ts = []; let last = await frame(), y = 0; const end = last + 5000;
      while (last < end) { y += 24; list.current?.scrollToOffset({ offset: y, animated: false }); const t = await frame(); ts.push(t - last); last = t; }
      const mid = B.p(ts, 0.5);
      say('SCROLL', { frames: ts.length, p50: mid, p95: B.p(ts, 0.95), p99: B.p(ts, 0.99), late: ts.filter((x) => x > mid * 1.5).length });
    })().catch((e) => say('FAILED', { error: String(e) })).finally(() => say('BENCH_DONE', {}));
  }, []);
  return (
    <KeyboardAvoidingView style={st.app} behavior="padding">
      <FlashList ref={list} data={rows} renderItem={Row} keyExtractor={(r) => String(r.id)} contentContainerStyle={{ paddingHorizontal: 16 }} />
      <TextInput style={st.say} placeholder="Tell Vidura, or ask" />
    </KeyboardAvoidingView>
  );
}
const st = StyleSheet.create({
  app: { flex: 1, backgroundColor: '#f4f4f2', paddingTop: 40, paddingBottom: 24 },
  row: { flexDirection: 'row', minHeight: 44, alignItems: 'center' },
  time: { width: 56, color: '#5d626b', fontSize: 14 }, body: { flex: 1, fontSize: 16, color: '#17181c' },
  say: { height: 48, margin: 16, borderWidth: 1, borderColor: '#cfcfca', borderRadius: 24, paddingHorizontal: 18, backgroundColor: '#fff' },
});
