// Paste your two Supabase values here. Never use the secret or service_role key.
const SUPABASE_URL = 'https://utzqnbmnuvyurtnzkppx.supabase.co';
const SUPABASE_KEY = 'sb_publishable_S8xc71lu2vBOrXL_dfNZFQ_0-OzwAcC';


const shell = document.querySelector('.shell');
let sb, version = 0, saved = '', queue = Promise.resolve();

const login = document.createElement('div');
login.style.cssText = 'max-width:420px;margin:15vh auto;padding:16px';
login.innerHTML = '<h1>Sign in</h1><form class="row"><input id="em" type="email" placeholder="Email" required><input id="pw" type="password" placeholder="Password" required><button class="on">Sign in</button></form><p id="err" role="status"></p>';
document.body.prepend(login);
shell.style.display = 'none';
const fail = t => { $('err').textContent = t; };

async function start() {
  const { data, error } = await sb.from('register').select('data,version').single();
  if (error) return fail('This account has no access, or the data could not be loaded.');
  version = data.version;
  if (data.data.workers) db = data.data;
  saved = JSON.stringify(db);
  login.style.display = 'none';
  shell.style.display = '';
  draw();
}

function save() {
  queue = queue.then(async () => {
    const now = JSON.stringify(db);
    if (now === saved) return;
    const { data, error } = await sb.from('register')
      .update({ data: JSON.parse(now), version: version + 1 })
      .eq('id', 1).eq('version', version).select('version');
    if (error) return say('Not saved. Check your internet.');
    if (!data.length) { alert('Someone else made changes. Reloading.'); return location.reload(); }
    version = data[0].version;
    saved = now;
  }).catch(() => say('Not saved. Check your internet.'));
}

try {
  sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  sb.auth.getSession().then(({ data }) => { if (data.session) start(); });
} catch (e) {
  fail('Supabase is not set up yet. Add your URL and key in cloud.js.');
}

login.querySelector('form').onsubmit = async e => {
  e.preventDefault();
  if (!sb) return;
  fail('');
  const { error } = await sb.auth.signInWithPassword({ email: $('em').value, password: $('pw').value });
  if (error) fail(error.message); else start();
};

const out = document.createElement('button');
out.textContent = 'Sign out';
out.onclick = async () => { await queue; await sb.auth.signOut(); location.reload(); };
document.querySelector('aside').append(out);
