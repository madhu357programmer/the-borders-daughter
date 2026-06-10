import os
import json
import uuid
import sqlite3
from flask import Flask, render_template, request, session, redirect, url_for, jsonify

app = Flask(__name__)
app.secret_key = os.environ.get('SECRET_KEY', 'sandhiya-2025-secret')

DB_PATH = os.path.join(os.path.dirname(__file__), 'database', 'app.db')
STORY_DIR = os.path.join(os.path.dirname(__file__), 'story')

# ── Database ─────────────────────────────────────────────────────────────────

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    with get_db() as conn:
        conn.executescript('''
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                patriotism INTEGER DEFAULT 0,
                grief INTEGER DEFAULT 0,
                identity INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS choices (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT,
                chapter INTEGER,
                choice_text TEXT,
                scores_delta TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS endings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ending_name TEXT UNIQUE,
                count INTEGER DEFAULT 0
            );
            INSERT OR IGNORE INTO endings (ending_name, count) VALUES
                ('ending_a', 0), ('ending_b', 0), ('ending_c', 0);
        ''')

# ── Story helpers ─────────────────────────────────────────────────────────────

def load_chapter(cid):
    p = os.path.join(STORY_DIR, f'chapter{cid}.json')
    if os.path.exists(p):
        with open(p) as f:
            return json.load(f)
    return None

def load_endings():
    with open(os.path.join(STORY_DIR, 'endings.json')) as f:
        return json.load(f)['endings']

def determine_ending(patriotism, grief, identity):
    scores = {'patriotism': patriotism, 'grief': grief, 'identity': identity}
    dominant = max(scores, key=scores.get)
    mapping = {'patriotism': 'patriotism_path', 'grief': 'grief_path', 'identity': 'identity_path'}
    return mapping[dominant]

# ── Routes ────────────────────────────────────────────────────────────────────

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/start')
def start():
    uid = str(uuid.uuid4())
    session.clear()
    session['user_id'] = uid
    session['patriotism'] = 0
    session['grief'] = 0
    session['identity'] = 0
    with get_db() as conn:
        conn.execute('INSERT INTO users (id) VALUES (?)', (uid,))
    return redirect(url_for('chapter', cid=1))

@app.route('/chapter/<int:cid>')
def chapter(cid):
    data = load_chapter(cid)
    if not data:
        return redirect(url_for('index'))
    scores = {k: session.get(k, 0) for k in ('patriotism', 'grief', 'identity')}
    progress = round((cid / 6) * 100)
    return render_template('chapter.html', chapter=data, scores=scores, progress=progress)

@app.route('/choose', methods=['POST'])
def choose():
    cid = int(request.form.get('chapter_id'))
    idx = int(request.form.get('choice_index'))
    data = load_chapter(cid)
    if not data or idx >= len(data['choices']):
        return redirect(url_for('index'))

    choice = data['choices'][idx]
    delta = choice.get('scores', {})
    for k in ('patriotism', 'grief', 'identity'):
        session[k] = session.get(k, 0) + delta.get(k, 0)

    uid = session.get('user_id', 'anon')
    with get_db() as conn:
        conn.execute(
            'INSERT INTO choices (user_id, chapter, choice_text, scores_delta) VALUES (?,?,?,?)',
            (uid, cid, choice['text'], json.dumps(delta))
        )
        conn.execute(
            'UPDATE users SET patriotism=?, grief=?, identity=? WHERE id=?',
            (session['patriotism'], session['grief'], session['identity'], uid)
        )

    nxt = choice.get('next')
    if nxt == 'endings':
        return redirect(url_for('ending'))
    return redirect(url_for('chapter', cid=nxt))

@app.route('/ending')
def ending():
    p, g, i = session.get('patriotism', 0), session.get('grief', 0), session.get('identity', 0)
    key = determine_ending(p, g, i)
    endings = load_endings()
    e = endings[key]
    with get_db() as conn:
        conn.execute('UPDATE endings SET count = count + 1 WHERE ending_name = ?', (e['id'],))
    return render_template('ending.html', ending=e, scores={'patriotism': p, 'grief': g, 'identity': i})

@app.route('/analytics')
def analytics():
    return render_template('analytics.html')

@app.route('/api/analytics')
def api_analytics():
    from nlp.sentiment import get_sentiment_data
    from nlp.emotions import get_emotion_data
    from nlp.character_graph import get_graph_data

    name_map = {
        'ending_a': 'I Am Proud of My Nation',
        'ending_b': 'My Home Was Never a Lie',
        'ending_c': 'She Carried Them All'
    }

    with get_db() as conn:
        raw = conn.execute('SELECT ending_name, count FROM endings').fetchall()
        total = sum(r['count'] for r in raw) or 1
        endings_data = [{'name': name_map.get(r['ending_name'], r['ending_name']),
                         'count': r['count'],
                         'pct': round(r['count'] / total * 100, 1)} for r in raw]

        total_users = conn.execute('SELECT COUNT(*) as c FROM users').fetchone()['c']
        avg = conn.execute('SELECT AVG(patriotism) p, AVG(grief) g, AVG(identity) i FROM users').fetchone()

    return jsonify({
        'endings': endings_data,
        'total_players': total_users,
        'avg_scores': {
            'patriotism': round(avg['p'] or 0, 1),
            'grief': round(avg['g'] or 0, 1),
            'identity': round(avg['i'] or 0, 1)
        },
        'sentiment': get_sentiment_data(),
        'emotions': get_emotion_data(),
        'graph': get_graph_data()
    })

if __name__ == '__main__':
    init_db()
    app.run(debug=True)
