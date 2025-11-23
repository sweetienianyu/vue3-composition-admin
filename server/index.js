import http from 'node:http'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const PORT = 3002
const DATA_DIR = resolve(process.cwd(), 'server/data')

if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })

const db = {
  roles: resolve(DATA_DIR, 'roles.json'),
  menus: resolve(DATA_DIR, 'menus.json'),
  articles: resolve(DATA_DIR, 'articles.json')
}

function readJSON(path, fallback) {
  try {
    if (!existsSync(path)) {
      writeFileSync(path, JSON.stringify(fallback, null, 2))
      return fallback
    }
    return JSON.parse(readFileSync(path, 'utf-8') || '[]')
  } catch {
    return fallback
  }
}

function writeJSON(path, data) {
  writeFileSync(path, JSON.stringify(data, null, 2))
}

function send(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  })
  res.end(JSON.stringify(data))
}

function parseBody(req) {
  return new Promise(resolve => {
    let buf = ''
    req.on('data', chunk => (buf += chunk))
    req.on('end', () => {
      try {
        resolve(buf ? JSON.parse(buf) : {})
      } catch {
        resolve({})
      }
    })
  })
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`)

  if (req.method === 'OPTIONS') return send(res, 200, {})

  // auth
  if (url.pathname === '/api/auth/login' && req.method === 'POST') {
    const body = await parseBody(req)
    const { username = 'admin' } = body
    const isAdmin = username === 'admin'
    return send(res, 200, {
      code: 200,
      message: '登录成功',
      data: { token: 'srv-' + Date.now(), user: { id: 1, username, roles: [isAdmin ? 'admin' : 'user'] } }
    })
  }

  if (url.pathname === '/api/auth/userinfo' && req.method === 'GET') {
    // 简单返回固定信息
    return send(res, 200, {
      code: 200,
      message: '获取成功',
      data: {
        id: 1,
        username: 'admin',
        avatar: '',
        roles: ['admin'],
        permissions: ['user:add','user:edit','user:delete','role:add','role:edit','role:delete']
      }
    })
  }

  // roles CRUD
  if (url.pathname === '/api/roles' && req.method === 'GET') {
    const data = readJSON(db.roles, [
      { id: 1, name: '管理员', key: 'admin', desc: '系统管理员' },
      { id: 2, name: '普通用户', key: 'user', desc: '普通用户' }
    ])
    return send(res, 200, { code: 200, data, message: 'ok' })
  }
  if (url.pathname === '/api/roles' && req.method === 'POST') {
    const body = await parseBody(req)
    const list = readJSON(db.roles, [])
    const id = list.length ? Math.max(...list.map(r => r.id)) + 1 : 1
    const item = { id, ...body }
    list.push(item)
    writeJSON(db.roles, list)
    return send(res, 200, { code: 200, data: item, message: 'created' })
  }
  if (url.pathname.startsWith('/api/roles/') && req.method === 'PUT') {
    const id = Number(url.pathname.split('/').pop())
    const body = await parseBody(req)
    const list = readJSON(db.roles, [])
    const idx = list.findIndex(r => r.id === id)
    if (idx < 0) return send(res, 404, { code: 404, message: 'not found' })
    list[idx] = { ...list[idx], ...body }
    writeJSON(db.roles, list)
    return send(res, 200, { code: 200, data: list[idx], message: 'updated' })
  }
  if (url.pathname.startsWith('/api/roles/') && req.method === 'DELETE') {
    const id = Number(url.pathname.split('/').pop())
    const list = readJSON(db.roles, [])
    const next = list.filter(r => r.id !== id)
    writeJSON(db.roles, next)
    return send(res, 200, { code: 200, message: 'deleted' })
  }

  // menus CRUD
  if (url.pathname === '/api/menus' && req.method === 'GET') {
    const data = readJSON(db.menus, [
      { id: 1, name: '仪表盘', path: '/dashboard', parentId: 0 },
      { id: 2, name: '系统管理', path: '/system', parentId: 0 },
      { id: 21, name: '用户管理', path: '/system/user', parentId: 2 },
      { id: 22, name: '角色管理', path: '/system/role', parentId: 2 },
      { id: 23, name: '菜单管理', path: '/system/menu', parentId: 2 },
      { id: 3, name: '内容管理', path: '/content', parentId: 0 },
      { id: 31, name: '文章管理', path: '/content/article', parentId: 3 },
      { id: 32, name: '文件管理', path: '/content/file', parentId: 3 },
    ])
    return send(res, 200, { code: 200, data, message: 'ok' })
  }
  if (url.pathname === '/api/menus' && req.method === 'POST') {
    const body = await parseBody(req)
    const list = readJSON(db.menus, [])
    const id = list.length ? Math.max(...list.map(r => r.id)) + 1 : 1
    const item = { id, ...body }
    list.push(item)
    writeJSON(db.menus, list)
    return send(res, 200, { code: 200, data: item, message: 'created' })
  }
  if (url.pathname.startsWith('/api/menus/') && req.method === 'PUT') {
    const id = Number(url.pathname.split('/').pop())
    const body = await parseBody(req)
    const list = readJSON(db.menus, [])
    const idx = list.findIndex(r => r.id === id)
    if (idx < 0) return send(res, 404, { code: 404, message: 'not found' })
    list[idx] = { ...list[idx], ...body }
    writeJSON(db.menus, list)
    return send(res, 200, { code: 200, data: list[idx], message: 'updated' })
  }
  if (url.pathname.startsWith('/api/menus/') && req.method === 'DELETE') {
    const id = Number(url.pathname.split('/').pop())
    const list = readJSON(db.menus, [])
    const next = list.filter(r => r.id !== id)
    writeJSON(db.menus, next)
    return send(res, 200, { code: 200, message: 'deleted' })
  }

  // articles CRUD
  if (url.pathname === '/api/articles' && req.method === 'GET') {
    const data = readJSON(db.articles, [])
    return send(res, 200, { code: 200, data, message: 'ok' })
  }
  if (url.pathname === '/api/articles' && req.method === 'POST') {
    const body = await parseBody(req)
    const list = readJSON(db.articles, [])
    const id = list.length ? Math.max(...list.map(r => r.id)) + 1 : 1
    const item = { id, ...body, status: body.status || 'draft', createdAt: Date.now() }
    list.push(item)
    writeJSON(db.articles, list)
    return send(res, 200, { code: 200, data: item, message: 'created' })
  }
  if (url.pathname.startsWith('/api/articles/') && req.method === 'PUT') {
    const id = Number(url.pathname.split('/').pop())
    const body = await parseBody(req)
    const list = readJSON(db.articles, [])
    const idx = list.findIndex(r => r.id === id)
    if (idx < 0) return send(res, 404, { code: 404, message: 'not found' })
    list[idx] = { ...list[idx], ...body }
    writeJSON(db.articles, list)
    return send(res, 200, { code: 200, data: list[idx], message: 'updated' })
  }
  if (url.pathname.startsWith('/api/articles/') && req.method === 'DELETE') {
    const id = Number(url.pathname.split('/').pop())
    const list = readJSON(db.articles, [])
    const next = list.filter(r => r.id !== id)
    writeJSON(db.articles, next)
    return send(res, 200, { code: 200, message: 'deleted' })
  }

  send(res, 404, { code: 404, message: 'Not Found' })
})

server.listen(PORT, () => {
  console.log(`API Server running at http://localhost:${PORT}`)
})