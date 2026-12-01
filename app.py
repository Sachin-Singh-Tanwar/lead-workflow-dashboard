import csv, io, sqlite3
from pathlib import Path
from flask import Flask, g, jsonify, render_template, request, Response

BASE = Path(__file__).parent
DB_PATH = BASE / 'instance' / 'app.db'
DB_PATH.parent.mkdir(exist_ok=True)
STAGES = ['New', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost']

app = Flask(__name__)

def get_db():
    if 'db' not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
    return g.db

@app.teardown_appcontext
def close_db(_):
    db = g.pop('db', None)
    if db: db.close()

def init_db():
    db = sqlite3.connect(DB_PATH)
    db.execute('''CREATE TABLE IF NOT EXISTS leads (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, source TEXT, service TEXT,
        status TEXT NOT NULL DEFAULT 'New', notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )''')
    db.execute('''CREATE TABLE IF NOT EXISTS activity (
        id INTEGER PRIMARY KEY AUTOINCREMENT, lead_id INTEGER NOT NULL, action TEXT NOT NULL, detail TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )''')
    db.commit(); db.close()

def log(db, lead_id, action, detail=''):
    db.execute('INSERT INTO activity (lead_id,action,detail) VALUES (?,?,?)', (lead_id,action,detail))

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/leads')
def list_leads():
    q = (request.args.get('q') or '').lower().strip()
    status = request.args.get('status') or ''
    db = get_db()
    rows = [dict(r) for r in db.execute('SELECT * FROM leads ORDER BY updated_at DESC, id DESC').fetchall()]
    stats = {
        'total': len(rows),
        'active': sum(1 for r in rows if r['status'] in ['New','Contacted','Qualified','Proposal']),
        'won': sum(1 for r in rows if r['status']=='Won'),
        'lost': sum(1 for r in rows if r['status']=='Lost'),
    }
    items = rows
    if q:
        items = [r for r in items if q in ' '.join([r['name'],r['email'],r.get('source') or '',r.get('service') or '',r.get('notes') or '']).lower()]
    if status:
        items = [r for r in items if r['status']==status]
    return jsonify({'items': items, 'stats': stats, 'stages': STAGES})

@app.route('/api/leads/<int:lead_id>')
def get_lead(lead_id):
    db = get_db()
    r = db.execute('SELECT * FROM leads WHERE id=?', (lead_id,)).fetchone()
    if not r: return jsonify({'error':'not found'}), 404
    acts = [dict(a) for a in db.execute('SELECT * FROM activity WHERE lead_id=? ORDER BY created_at DESC, id DESC', (lead_id,)).fetchall()]
    return jsonify({'item': dict(r), 'activity': acts})

@app.route('/api/leads', methods=['POST'])
def create_lead():
    data = request.get_json(force=True)
    name = (data.get('name') or '').strip()
    email = (data.get('email') or '').strip().lower()
    source = (data.get('source') or '').strip()
    service = (data.get('service') or '').strip()
    notes = (data.get('notes') or '').strip()
    if not name or not email:
        return jsonify({'error':'name and email are required'}), 400
    if '@' not in email or '.' not in email.split('@')[-1]:
        return jsonify({'error':'invalid email'}), 400
    db = get_db()
    exists = db.execute('SELECT id,name FROM leads WHERE lower(email)=?', (email,)).fetchone()
    if exists:
        return jsonify({'error': f"Duplicate lead: {exists['name']} ({email}) already exists"}), 409
    cur = db.execute('INSERT INTO leads (name,email,source,service,status,notes) VALUES (?,?,?,?,?,?)', (name,email,source,service,'New',notes))
    lead_id = cur.lastrowid
    log(db, lead_id, 'created', 'Lead created with status New')
    if notes: log(db, lead_id, 'note', notes)
    db.commit()
    return jsonify({'ok': True, 'id': lead_id})

@app.route('/api/leads/<int:lead_id>', methods=['PATCH'])
def update_lead(lead_id):
    data = request.get_json(force=True)
    db = get_db()
    r = db.execute('SELECT * FROM leads WHERE id=?', (lead_id,)).fetchone()
    if not r: return jsonify({'error':'not found'}), 404
    status = data.get('status', r['status'])
    note = (data.get('note') or '').strip()
    if status not in STAGES: return jsonify({'error':'invalid status'}), 400
    changed = False
    if status != r['status']:
        db.execute('UPDATE leads SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?', (status, lead_id))
        log(db, lead_id, 'status_changed', f"{r['status']} -> {status}")
        changed = True
    if note:
        existing = (r['notes'] or '').strip()
        new_notes = (existing + "\n" + note).strip() if existing else note
        db.execute('UPDATE leads SET notes=?, updated_at=CURRENT_TIMESTAMP WHERE id=?', (new_notes, lead_id))
        log(db, lead_id, 'note', note)
        changed = True
    if changed: db.commit()
    return jsonify({'ok': True})

@app.route('/api/leads/<int:lead_id>', methods=['DELETE'])
def delete_lead(lead_id):
    db = get_db()
    db.execute('DELETE FROM activity WHERE lead_id=?', (lead_id,))
    db.execute('DELETE FROM leads WHERE id=?', (lead_id,))
    db.commit()
    return jsonify({'ok': True})

@app.route('/api/export.csv')
def export_csv():
    db = get_db()
    rows = db.execute('SELECT * FROM leads ORDER BY created_at DESC').fetchall()
    out = io.StringIO(); w = csv.writer(out)
    w.writerow(['id','name','email','source','service','status','notes','created_at','updated_at'])
    for r in rows: w.writerow([r['id'],r['name'],r['email'],r['source'],r['service'],r['status'],r['notes'],r['created_at'],r['updated_at']])
    return Response(out.getvalue(), mimetype='text/csv', headers={'Content-Disposition':'attachment; filename=leads.csv'})

if __name__ == '__main__':
    init_db()
    app.run(debug=True, port=5003)
