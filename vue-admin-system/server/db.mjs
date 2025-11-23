import Database from 'better-sqlite3'
import { createHash, randomBytes } from 'node:crypto'
import { resolve } from 'node:path'
import { existsSync, mkdirSync } from 'node:fs'

const DATA_DIR = resolve(process.cwd(), 'server/data')
if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })
const DB_PATH = resolve(DATA_DIR, 'app.sqlite')

const db = new Database(DB_PATH)

function hash(password, salt) {
  return createHash('sha256').update(password + ':' + salt).digest('hex')
}

export function init() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      salt TEXT NOT NULL,
      hash TEXT NOT NULL,
      roles TEXT NOT NULL,
      email TEXT,
      status TEXT DEFAULT 'active',
      avatar TEXT,
      createdAt INTEGER
    );
    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      key TEXT UNIQUE NOT NULL,
      desc TEXT
    );
    CREATE TABLE IF NOT EXISTS menus (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      path TEXT NOT NULL,
      parentId INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      content TEXT NOT NULL,
      status TEXT NOT NULL,
      createdAt INTEGER NOT NULL
    );
  `)

  // 兼容旧表，补充缺失列
  try { db.exec(`ALTER TABLE users ADD COLUMN email TEXT`) } catch {}
  try { db.exec(`ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'active'`) } catch {}
  try { db.exec(`ALTER TABLE users ADD COLUMN avatar TEXT`) } catch {}
  try { db.exec(`ALTER TABLE users ADD COLUMN createdAt INTEGER`) } catch {}

  const exists = db.prepare('SELECT 1 FROM users WHERE username=?').get('admin')
  if (!exists) {
    const salt = 'seed'
    const h = hash('admin123', salt)
    db.prepare('INSERT INTO users (username, salt, hash, roles, email, status, avatar, createdAt) VALUES (?,?,?,?,?,?,?,?)')
      .run('admin', salt, h, JSON.stringify(['admin']), 'admin@example.com', 'active', '', Date.now())
  }
}

export function getUserByUsername(username) {
  const row = db.prepare('SELECT * FROM users WHERE username=?').get(username)
  if (!row) return null
  return { id: row.id, username: row.username, salt: row.salt, hash: row.hash, roles: JSON.parse(row.roles) }
}

export function createUser(username, password) {
  const salt = randomBytes(8).toString('hex')
  const h = hash(password, salt)
  const info = db.prepare('INSERT INTO users (username, salt, hash, roles, email, status, avatar, createdAt) VALUES (?,?,?,?,?,?,?,?)')
    .run(username, salt, h, JSON.stringify(['user']), '', 'active', '', Date.now())
  return info.lastInsertRowid
}

export function changeUserPassword(id, newPassword) {
  const salt = randomBytes(8).toString('hex')
  const h = hash(newPassword, salt)
  db.prepare('UPDATE users SET salt=?, hash=? WHERE id=?').run(salt, h, id)
}

export const users = {
  list: () => db.prepare('SELECT id, username, roles, email, status, avatar, createdAt FROM users ORDER BY id').all()
    .map(r => ({ ...r, roles: JSON.parse(r.roles) })),
  add: (payload) => {
    const username = payload.username
    const password = payload.password || '123456'
    const salt = randomBytes(8).toString('hex')
    const h = hash(password, salt)
    const rolesJson = JSON.stringify(payload.roles || ['user'])
    const email = payload.email || ''
    const status = payload.status || 'active'
    const avatar = payload.avatar || ''
    const createdAt = Date.now()
    return db.prepare('INSERT INTO users (username, salt, hash, roles, email, status, avatar, createdAt) VALUES (?,?,?,?,?,?,?,?)')
      .run(username, salt, h, rolesJson, email, status, avatar, createdAt)
  },
  update: (id, payload) => {
    const row = db.prepare('SELECT * FROM users WHERE id=?').get(id)
    if (!row) return null
    const next = {
      email: payload.email ?? row.email,
      status: payload.status ?? row.status,
      avatar: payload.avatar ?? row.avatar,
      roles: JSON.stringify(payload.roles ?? JSON.parse(row.roles))
    }
    db.prepare('UPDATE users SET email=?, status=?, avatar=?, roles=? WHERE id=?')
      .run(next.email, next.status, next.avatar, next.roles, id)
    return true
  },
  remove: (id) => db.prepare('DELETE FROM users WHERE id=?').run(id)
}

export const roles = {
  list: () => db.prepare('SELECT * FROM roles ORDER BY id').all(),
  add: (name, key, desc) => db.prepare('INSERT INTO roles (name, key, desc) VALUES (?,?,?)').run(name, key, desc),
  update: (id, name, key, desc) => db.prepare('UPDATE roles SET name=?, key=?, desc=? WHERE id=?').run(name, key, desc, id),
  remove: (id) => db.prepare('DELETE FROM roles WHERE id=?').run(id)
}

export const menus = {
  list: () => db.prepare('SELECT * FROM menus ORDER BY id').all(),
  add: (name, path, parentId) => db.prepare('INSERT INTO menus (name, path, parentId) VALUES (?,?,?)').run(name, path, parentId || 0),
  update: (id, name, path, parentId) => db.prepare('UPDATE menus SET name=?, path=?, parentId=? WHERE id=?').run(name, path, parentId || 0, id),
  remove: (id) => db.prepare('DELETE FROM menus WHERE id=?').run(id)
}

export const articles = {
  list: () => db.prepare('SELECT * FROM articles ORDER BY createdAt DESC').all(),
  add: (title, author, content, status) => db.prepare('INSERT INTO articles (title, author, content, status, createdAt) VALUES (?,?,?,?,?)').run(title, author, content, status || 'draft', Date.now()),
  update: (id, fields) => {
    const row = db.prepare('SELECT * FROM articles WHERE id=?').get(id)
    if (!row) return null
    const next = { ...row, ...fields }
    db.prepare('UPDATE articles SET title=?, author=?, content=?, status=?, createdAt=? WHERE id=?').run(next.title, next.author, next.content, next.status, next.createdAt, id)
    return next
  },
  remove: (id) => db.prepare('DELETE FROM articles WHERE id=?').run(id)
}

export function hashForTest(password, salt) { return hash(password, salt) }