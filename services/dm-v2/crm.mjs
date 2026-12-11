import { createHash, randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

export const statuses = ['New', 'Validated', 'Under Review', 'Qualified', 'Meeting', 'Cooperation', 'Closed'];
const privacyVersion = 'dm-v2-1';

export function openCrm(filename) {
  const db = new DatabaseSync(filename);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA secure_delete=ON');
  db.exec(`
    BEGIN;
    CREATE TABLE IF NOT EXISTS organizations (id TEXT PRIMARY KEY, name TEXT NOT NULL, region TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS contacts (id TEXT PRIMARY KEY, organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE, name TEXT, email TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS partner_applications (
      id TEXT PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
      fingerprint TEXT NOT NULL UNIQUE, type TEXT NOT NULL, industry TEXT NOT NULL,
      opportunity TEXT, details TEXT NOT NULL, privacy_version TEXT NOT NULL, status TEXT NOT NULL,
      owner TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS requirements (id TEXT PRIMARY KEY REFERENCES partner_applications(id) ON DELETE CASCADE, summary TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS audit_logs (
      sequence INTEGER PRIMARY KEY, application_id TEXT NOT NULL REFERENCES partner_applications(id) ON DELETE CASCADE,
      actor TEXT NOT NULL, action TEXT NOT NULL, detail TEXT NOT NULL, at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS crm_operations (
      sequence INTEGER PRIMARY KEY, action TEXT NOT NULL, count INTEGER NOT NULL, at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS applications_filters ON partner_applications(industry,type,status);
    COMMIT;
  `);

  function transaction(operation) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = operation();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  const audit = (id, actor, action, detail, now) => db.prepare(
    'INSERT INTO audit_logs(application_id,actor,action,detail,at) VALUES (?,?,?,?,?)'
  ).run(id, actor, action, detail, now);

  function submit(application, opportunity) {
    const { organization, region, contact, email, type, industry, ...details } = application;
    const fingerprint = createHash('sha256').update(JSON.stringify([application, opportunity])).digest('hex');
    return transaction(() => {
      if (db.prepare('SELECT 1 FROM partner_applications WHERE fingerprint=?').get(fingerprint)) return null;
      const id = 'DCT-' + randomUUID();
      const now = new Date().toISOString();
      db.prepare('INSERT INTO organizations VALUES (?,?,?)').run(id, organization, region);
      db.prepare('INSERT INTO contacts VALUES (?,?,?,?)').run(id, id, contact ?? '', email);
      db.prepare(`INSERT INTO partner_applications
        (id,fingerprint,type,industry,opportunity,details,privacy_version,status,created_at,updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?)`).run(id, fingerprint, type, industry, opportunity, JSON.stringify(details), privacyVersion, 'New', now, now);
      if (details.demand) db.prepare('INSERT INTO requirements VALUES (?,?)').run(id, details.demand);
      audit(id, 'applicant', 'submitted', privacyVersion, now);
      return id;
    });
  }

  function list({ industry = '', type = '', status = '', limit = 100, before = '', beforeId = '' } = {}) {
    return db.prepare(`SELECT a.id,a.type,a.industry,a.opportunity,a.status,a.owner,a.created_at,a.updated_at,a.details,
        o.name AS organization,o.region,c.name AS contact,c.email
      FROM partner_applications a JOIN organizations o ON o.id=a.id JOIN contacts c ON c.organization_id=o.id
      WHERE (?='' OR a.industry=?) AND (?='' OR a.type=?) AND (?='' OR a.status=?)
        AND (?='' OR (a.created_at,a.id)<(?,?))
      ORDER BY a.created_at DESC,a.id DESC LIMIT ?`)
      .all(industry,industry,type,type,status,status,before,before,beforeId,limit)
      .map(row => ({ ...row, details: JSON.parse(row.details) }));
  }

  function update(id, { status, owner, note }) {
    return transaction(() => {
      const current = db.prepare('SELECT status FROM partner_applications WHERE id=?').get(id);
      if (!current) return 'missing';
      if (status !== current.status && statuses.indexOf(status) !== statuses.indexOf(current.status) + 1) return 'transition';
      const now = new Date().toISOString();
      db.prepare('UPDATE partner_applications SET status=?,owner=?,updated_at=? WHERE id=?').run(status, owner, now, id);
      audit(id, 'admin', 'updated', JSON.stringify({ from: current.status, status, owner, note }), now);
      return 'ok';
    });
  }

  const recordOperation = (action, count) => db.prepare('INSERT INTO crm_operations(action,count,at) VALUES (?,?,?)').run(action,count,new Date().toISOString());
  function erase(id) {
    return transaction(() => {
      const count = db.prepare('DELETE FROM organizations WHERE id=?').run(id).changes;
      if (count) recordOperation('erased', count);
      return count;
    });
  }

  function purge(cutoff) {
    return transaction(() => {
      const count = db.prepare('DELETE FROM organizations WHERE id IN (SELECT id FROM partner_applications WHERE created_at<?)').run(cutoff).changes;
      if (count) recordOperation('expired', count);
      db.prepare('DELETE FROM crm_operations WHERE at<?').run(cutoff);
      return count;
    });
  }

  return {
    db, submit, list, update, erase, purge, recordOperation,
    operations: () => db.prepare('SELECT action,count,at FROM crm_operations ORDER BY sequence DESC LIMIT 100').all(),
    history: id => db.prepare('SELECT actor,action,detail,at FROM audit_logs WHERE application_id=? ORDER BY sequence DESC').all(id),
  };
}

export function csvRows(rows) {
  const fields = ['id','organization','region','contact','email','industry','type','status','owner','opportunity','created_at'];
  const quote = raw => {
    const value = String(raw ?? '');
    const safe = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  return [fields.join(','), ...rows.map(row => fields.map(key => quote(row[key])).join(','))].join('\r\n') + '\r\n';
}
