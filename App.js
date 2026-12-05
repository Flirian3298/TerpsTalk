import React, { useEffect, useState, useCallback } from 'react';
import { SafeAreaView, View, Text, TextInput, TouchableOpacity, ScrollView, Switch, Alert as RNAlert, Platform, Linking, StyleSheet } from 'react-native';
import { supabase } from './supabase';

const G = '#2e7d4f';
// Alert.alert tut im Browser nichts, daher diese kleine Brücke
const Alert = { alert: (t, m) => (Platform.OS === 'web' ? window.alert(m ? t + '\n' + m : t) : RNAlert.alert(t, m)) };
const ask = (msg, ok) => Platform.OS === 'web' ? (window.confirm(msg) && ok())
  : RNAlert.alert(msg, '', [{ text: 'Abbrechen', style: 'cancel' }, { text: 'Ja', onPress: ok }]);
const Mod = ({ me, uid, type, id, onBlock }) => (
  <View style={s.row}>
    <TouchableOpacity onPress={() => ask('Diesen Inhalt melden?', async () => {
      const { error } = await supabase.from('reports').insert({ reporter: me, target_type: type, target_id: id, reason: 'gemeldet' });
      Alert.alert(error ? error.message : 'Danke, wir schauen es uns an.');
    })}><Text style={s.mu}>Melden</Text></TouchableOpacity>
    <TouchableOpacity onPress={() => ask('Diesen Nutzer blockieren? Du siehst dann nichts mehr von ihm.', () => onBlock(uid))}><Text style={s.mu}>Blockieren</Text></TouchableOpacity>
  </View>
);
const Btn = ({ t, onPress, ghost }) => (
  <TouchableOpacity onPress={onPress} style={[s.btn, ghost && s.ghost]}><Text style={{ color: ghost ? '#666' : '#fff' }}>{t}</Text></TouchableOpacity>
);
const In = (p) => <TextInput {...p} style={s.in} placeholderTextColor="#999" />;

function Auth() {
  const [mode, setMode] = useState('in'), [email, setEmail] = useState(''), [pw, setPw] = useState('');
  const [name, setName] = useState(''), [adult, setAdult] = useState(false);
  const go = async () => {
    if (mode === 'up') {
      if (!adult) return Alert.alert('Du musst mindestens 18 sein.');
      const { error } = await supabase.auth.signUp({ email, password: pw, options: { data: { username: name, adult: true } } });
      if (error) Alert.alert(error.message); else Alert.alert('Fertig', 'Bestätige ggf. deine E-Mail und logge dich ein.');
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
      if (error) Alert.alert(error.message);
    }
  };
  return (
    <SafeAreaView style={s.c}><View style={{ padding: 20, marginTop: 60 }}>
      <Text style={s.h}>🌿 Leafline</Text>
      {mode === 'up' && <In placeholder="Nutzername" value={name} onChangeText={setName} autoCapitalize="none" />}
      <In placeholder="E-Mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <In placeholder="Passwort" value={pw} onChangeText={setPw} secureTextEntry />
      {mode === 'up' && <View style={s.row}><Switch value={adult} onValueChange={setAdult} /><Text> Ich bin mindestens 18 Jahre alt.</Text></View>}
      <Btn t={mode === 'in' ? 'Einloggen' : 'Registrieren'} onPress={go} />
      <Btn ghost t={mode === 'in' ? 'Neu hier? Registrieren' : 'Schon ein Konto? Einloggen'} onPress={() => setMode(mode === 'in' ? 'up' : 'in')} />
    </View></SafeAreaView>
  );
}

function Comments({ id, me, blocked, onBlock }) {
  const [list, setList] = useState([]), [t, setT] = useState('');
  const load = useCallback(async () => {
    const { data } = await supabase.from('comments').select('*, profiles(username)').eq('target_id', id).order('created_at');
    setList((data || []).filter(c => !blocked.has(c.user_id)));
  }, [id, blocked]);
  useEffect(() => { load(); }, [load]);
  const send = async () => {
    if (!t.trim()) return;
    const { error } = await supabase.from('comments').insert({ target_id: id, user_id: me, body: t.trim() });
    if (error) return Alert.alert(error.message);
    setT(''); load();
  };
  return (
    <View style={{ marginTop: 8 }}>
      {list.map(c => <View key={c.id} style={{ marginBottom: 4 }}><Text><Text style={{ fontWeight: '700' }}>{c.profiles?.username} </Text>{c.body}</Text>
        {c.user_id !== me && <Mod me={me} uid={c.user_id} type="comment" id={c.id} onBlock={onBlock} />}</View>)}
      <View style={s.row}><TextInput style={[s.in, { flex: 1, marginBottom: 0 }]} placeholder="Kommentieren …" value={t} onChangeText={setT} /><Btn t="➤" onPress={send} /></View>
    </View>
  );
}

function Feed({ me, blocked, onBlock }) {
  const [posts, setPosts] = useState([]), [likes, setLikes] = useState([]), [cat, setCat] = useState('Alle');
  const [body, setBody] = useState(''), [strain, setStrain] = useState(''), [pc, setPc] = useState('Post');
  const load = async () => {
    const a = await supabase.from('posts').select('*, profiles(username)').order('created_at', { ascending: false }).limit(100);
    const b = await supabase.from('likes').select('*');
    setPosts(a.data || []); setLikes(b.data || []);
  };
  useEffect(() => { load(); }, []);
  const post = async () => {
    if (!body.trim()) return;
    const { error } = await supabase.from('posts').insert({ user_id: me, category: pc, strain, body: body.trim() });
    if (error) return Alert.alert(error.message);
    setBody(''); setStrain(''); load();
  };
  const like = async (id) => {
    const has = likes.some(l => l.post_id === id && l.user_id === me);
    if (has) await supabase.from('likes').delete().match({ post_id: id, user_id: me });
    else await supabase.from('likes').insert({ post_id: id, user_id: me });
    load();
  };
  return (
    <ScrollView style={{ padding: 12 }}>
      <View style={s.card}>
        <View style={s.row}>{['Post', 'Erfahrung'].map(c => <Btn key={c} ghost={pc !== c} t={c} onPress={() => setPc(c)} />)}</View>
        <In placeholder="Sorte" value={strain} onChangeText={setStrain} />
        <In placeholder="Was möchtest du teilen?" value={body} onChangeText={setBody} multiline />
        <Btn t="Posten" onPress={post} />
      </View>
      <View style={s.row}>{['Alle', 'Post', 'Erfahrung'].map(c => <Btn key={c} ghost={cat !== c} t={c} onPress={() => setCat(c)} />)}</View>
      {posts.filter(p => !blocked.has(p.user_id) && (cat === 'Alle' || p.category === cat)).map(p => (
        <View key={p.id} style={s.card}>
          <Text style={{ fontWeight: '700' }}>{p.profiles?.username} · <Text style={s.mu}>{p.category}</Text></Text>
          {!!p.strain && <Text style={s.mu}>🌿 {p.strain}</Text>}
          <Text style={{ marginVertical: 6 }}>{p.body}</Text>
          {p.user_id !== me && <Mod me={me} uid={p.user_id} type="post" id={p.id} onBlock={onBlock} />}
          <Btn ghost t={`${likes.some(l => l.post_id === p.id && l.user_id === me) ? '❤️' : '🤍'} ${likes.filter(l => l.post_id === p.id).length}`} onPress={() => like(p.id)} />
          <Comments id={p.id} me={me} blocked={blocked} onBlock={onBlock} />
        </View>
      ))}
    </ScrollView>
  );
}

function Tracker({ me, blocked, onBlock }) {
  const [list, setList] = useState([]), [mine, setMine] = useState(false);
  const [kind, setKind] = useState('use'), [strain, setStrain] = useState(''), [grams, setGrams] = useState(''), [note, setNote] = useState('');
  const load = async () => {
    const { data } = await supabase.from('entries').select('*, profiles(username)').order('day', { ascending: false }).order('created_at', { ascending: false }).limit(200);
    setList(data || []);
  };
  useEffect(() => { load(); }, []);
  const add = async () => {
    const g = parseFloat(grams.replace(',', '.'));
    if (!strain.trim() || !g) return;
    const { error } = await supabase.from('entries').insert({ user_id: me, kind, strain: strain.trim(), grams: g, note });
    if (error) return Alert.alert(error.message);
    setStrain(''); setGrams(''); setNote(''); load();
  };
  const del = async (id) => { await supabase.from('entries').delete().eq('id', id); load(); };
  const now = new Date(), ym = now.toISOString().slice(0, 7), td = now.toISOString().slice(0, 10);
  const my = list.filter(e => e.user_id === me);
  const sum = (k, f) => my.filter(e => e.kind === k && f(e)).reduce((a, e) => a + Number(e.grams), 0).toFixed(1);
  return (
    <ScrollView style={{ padding: 12 }}>
      <View style={s.card}>
        <Text>Heute Konsum: {sum('use', e => e.day === td)} g · Monat Konsum: {sum('use', e => e.day.startsWith(ym))} g</Text>
        <Text>Monat bestellt: {sum('order', e => e.day.startsWith(ym))} g</Text>
      </View>
      <View style={s.card}>
        <View style={s.row}><Btn ghost={kind !== 'use'} t="Konsum" onPress={() => setKind('use')} /><Btn ghost={kind !== 'order'} t="Bestellung" onPress={() => setKind('order')} /></View>
        <In placeholder="Sorte" value={strain} onChangeText={setStrain} />
        <In placeholder="Gramm" value={grams} onChangeText={setGrams} keyboardType="decimal-pad" />
        <In placeholder="Geschmack / Wirkung" value={note} onChangeText={setNote} />
        <Btn t="Eintragen" onPress={add} />
      </View>
      <View style={s.row}><Btn ghost={mine} t="Alle" onPress={() => setMine(false)} /><Btn ghost={!mine} t="Meine" onPress={() => setMine(true)} /></View>
      {list.filter(e => !blocked.has(e.user_id) && (!mine || e.user_id === me)).map(e => (
        <View key={e.id} style={s.card}>
          <Text style={{ fontWeight: '700' }}>{e.profiles?.username} · <Text style={s.mu}>{e.kind === 'use' ? 'Konsum' : 'Bestellung'} · {e.day}</Text></Text>
          <Text>🌿 {e.strain} · {e.grams} g</Text>
          {!!e.note && <Text>{e.note}</Text>}
          {e.user_id !== me && <Mod me={me} uid={e.user_id} type="entry" id={e.id} onBlock={onBlock} />}
          {e.user_id === me && <Btn ghost t="Löschen" onPress={() => del(e.id)} />}
          <Comments id={e.id} me={me} blocked={blocked} onBlock={onBlock} />
        </View>
      ))}
    </ScrollView>
  );
}

function Top({ me, blocked }) {
  const [rows, setRows] = useState([]), [fr, setFr] = useState([]);
  const load = async () => {
    const a = await supabase.from('leaderboard').select('*').order('points', { ascending: false }).limit(100);
    const b = await supabase.from('follows').select('followee');
    setRows(a.data || []); setFr((b.data || []).map(x => x.followee));
  };
  useEffect(() => { load(); }, []);
  const toggle = async (id) => {
    if (fr.includes(id)) await supabase.from('follows').delete().match({ follower: me, followee: id });
    else await supabase.from('follows').insert({ follower: me, followee: id });
    load();
  };
  return (
    <ScrollView style={{ padding: 12 }}>
      <Text style={s.h2}>🏆 Rangliste</Text>
      {rows.filter(r => !blocked.has(r.id)).map((r, i) => (
        <View key={r.id} style={[s.card, s.row, { justifyContent: 'space-between' }]}>
          <Text>{i + 1}. {r.username} · {r.points} Punkte</Text>
          {r.id !== me && <Btn ghost={fr.includes(r.id)} t={fr.includes(r.id) ? 'Freund ✓' : '+ Folgen'} onPress={() => toggle(r.id)} />}
        </View>
      ))}
    </ScrollView>
  );
}

function More({ blocks, unblock }) {
  const open = (f) => Platform.OS === 'web' ? window.open(f, '_blank') : Linking.openURL(f);
  const del = () => ask('Konto und ALLE deine Daten endgültig löschen?', async () => {
    const { error } = await supabase.rpc('delete_my_account');
    if (error) return Alert.alert(error.message);
    await supabase.auth.signOut();
  });
  return (
    <ScrollView style={{ padding: 12 }}>
      <Text style={s.h2}>Rechtliches</Text>
      <View style={s.row}><Btn ghost t="Impressum" onPress={() => open('impressum.html')} /><Btn ghost t="Datenschutz" onPress={() => open('datenschutz.html')} /></View>
      <Text style={s.h2}>Blockierte Nutzer</Text>
      {blocks.length === 0 && <Text style={s.mu}>Niemand blockiert.</Text>}
      {blocks.map(b => <View key={b.blocked} style={[s.row, { justifyContent: 'space-between' }]}><Text>{b.profiles?.username}</Text><Btn ghost t="Entsperren" onPress={() => unblock(b.blocked)} /></View>)}
      <Text style={[s.h2, { marginTop: 20 }]}>Konto</Text>
      <Btn ghost t="Konto löschen" onPress={del} />
    </ScrollView>
  );
}

export default function App() {
  const [session, setSession] = useState(null), [tab, setTab] = useState('feed'), [blocks, setBlocks] = useState([]);
  const loadBlocks = async () => { const { data } = await supabase.from('blocks').select('blocked, profiles:blocked(username)'); setBlocks(data || []); };
  useEffect(() => { if (session) loadBlocks(); }, [session]);
  const blocked = new Set(blocks.map(b => b.blocked));
  const onBlock = async (uid) => { await supabase.from('blocks').insert({ blocker: session.user.id, blocked: uid }); loadBlocks(); };
  const unblock = async (uid) => { await supabase.from('blocks').delete().match({ blocker: session.user.id, blocked: uid }); loadBlocks(); };
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, sess) => setSession(sess));
    return () => data.subscription.unsubscribe();
  }, []);
  if (!session) return <Auth />;
  const me = session.user.id;
  return (
    <SafeAreaView style={s.c}>
      <View style={[s.row, { justifyContent: 'space-between', padding: 12 }]}><Text style={s.h2}>🌿 Leafline</Text><Btn ghost t="Logout" onPress={() => supabase.auth.signOut()} /></View>
      <View style={{ flex: 1 }}>
        {tab === 'feed' && <Feed me={me} blocked={blocked} onBlock={onBlock} />}{tab === 'track' && <Tracker me={me} blocked={blocked} onBlock={onBlock} />}{tab === 'more' && <More blocks={blocks} unblock={unblock} />}
        {tab === 'video' && <View style={{ padding: 30 }}><Text style={s.h2}>🎥 Smoke-Chat</Text><Text style={s.mu}>Kommt in Phase 2 (LiveKit/Daily, Melden/Blocken, Moderation, Altersprüfung).</Text></View>}
        {tab === 'top' && <Top me={me} blocked={blocked} />}
      </View>
      <View style={[s.row, { justifyContent: 'space-around', padding: 8, borderTopWidth: 1, borderColor: '#ddd' }]}>
        {[['feed', '🏠 Feed'], ['track', '📒 Tracker'], ['video', '🎥 Video'], ['top', '🏆 Top'], ['more', '⚙️ Mehr']].map(([k, l]) =>
          <TouchableOpacity key={k} onPress={() => setTab(k)}><Text style={{ color: tab === k ? G : '#888', fontWeight: tab === k ? '700' : '400' }}>{l}</Text></TouchableOpacity>)}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: '#f6f7f4' }, h: { fontSize: 28, fontWeight: '700', color: G, marginBottom: 16 }, h2: { fontSize: 20, fontWeight: '700', color: G, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }, mu: { color: '#777', fontWeight: '400' },
  in: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 10, marginBottom: 8, backgroundColor: '#fff' },
  btn: { backgroundColor: G, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 14, marginBottom: 6, alignSelf: 'flex-start' }, ghost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#ddd' },
  card: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e1e5de', borderRadius: 14, padding: 12, marginBottom: 12 },
});
