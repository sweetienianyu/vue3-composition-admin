import http from 'node:http'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { init as dbInit, getUserByUsername, createUser, changeUserPassword, roles as dbRoles, menus as dbMenus, articles as dbArticles, users as dbUsers } from './db.mjs'

const PORT = 3002
const DATA_DIR = resolve(process.cwd(), 'server/data')
const PUBLIC_DIR = resolve(process.cwd(), 'dist')

if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })


function send(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  })
  res.end(JSON.stringify(data))
}

function sendFile(res, status, contentType, buf) {
  res.writeHead(status, { 'Content-Type': contentType })
  res.end(buf)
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

const sessions = new Map()
dbInit()

function cryptoHash(password, salt) {
  return createHash('sha256').update(password + ':' + salt).digest('hex')
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`)

    if (req.method === 'OPTIONS') return send(res, 200, {})

    const isApi = url.pathname.startsWith('/api')
    if (!isApi) {
      let reqPath = url.pathname
      if (reqPath === '/') reqPath = '/index.html'
      const filePath = resolve(PUBLIC_DIR, '.' + reqPath)
      if (!filePath.startsWith(PUBLIC_DIR)) {
        return sendFile(res, 403, 'text/plain; charset=utf-8', Buffer.from('Forbidden'))
      }
      try {
        const stat = statSync(filePath)
        if (stat.isFile()) {
          const ext = filePath.split('.').pop()?.toLowerCase()
          const types = {
            js: 'application/javascript; charset=utf-8',
            css: 'text/css; charset=utf-8',
            html: 'text/html; charset=utf-8',
            svg: 'image/svg+xml',
            png: 'image/png',
            jpg: 'image/jpeg',
            jpeg: 'image/jpeg',
            webp: 'image/webp',
            ico: 'image/x-icon'
          }
          const ct = types[ext] || 'application/octet-stream'
          return sendFile(res, 200, ct, readFileSync(filePath))
        }
      } catch {
        // SPA 回退到 index.html
        try {
          const html = readFileSync(resolve(PUBLIC_DIR, 'index.html'))
          return sendFile(res, 200, 'text/html; charset=utf-8', html)
        } catch {
          return sendFile(res, 404, 'text/plain; charset=utf-8', Buffer.from('Not Found'))
        }
      }
    }

  // register
  if (url.pathname === '/api/auth/register' && req.method === 'POST') {
    const body = await parseBody(req)
    const { username, password } = body
    if (!username || !password) return send(res, 400, { code: 400, message: '缺少用户名或密码' })
    const exists = getUserByUsername(username)
    if (exists) return send(res, 409, { code: 409, message: '用户名已存在' })
    createUser(username, password)
    return send(res, 200, { code: 200, message: '注册成功' })
  }

  // login
  if (url.pathname === '/api/auth/login' && req.method === 'POST') {
    const body = await parseBody(req)
    const { username, password } = body
    const found = getUserByUsername(username)
    if (!found) return send(res, 401, { code: 401, message: '用户不存在' })
    const ok = cryptoHash(password, found.salt) === found.hash
    if (!ok) return send(res, 401, { code: 401, message: '密码错误' })
    const token = 'srv-' + Date.now() + '-' + Math.random().toString(36).slice(2)
    sessions.set(token, { id: found.id, username: found.username, roles: found.roles })
    return send(res, 200, { code: 200, message: '登录成功', data: { token } })
  }

  if (url.pathname === '/api/auth/userinfo' && req.method === 'GET') {
    const token = (req.headers.authorization || '').replace('Bearer ', '')
    const sess = sessions.get(token)
    if (!sess) return send(res, 401, { code: 401, message: '未登录' })
    const isAdmin = sess.roles?.includes('admin')
    return send(res, 200, {
      code: 200,
      message: '获取成功',
      data: {
        id: sess.id,
        username: sess.username,
        avatar: '',
        roles: sess.roles,
        permissions: isAdmin ? ['user:add','user:edit','user:delete','role:add','role:edit','role:delete'] : []
      }
    })
  }

  if (url.pathname === '/api/auth/change-password' && req.method === 'POST') {
    const token = (req.headers.authorization || '').replace('Bearer ', '')
    const sess = sessions.get(token)
    if (!sess) return send(res, 401, { code: 401, message: '未登录' })
    const body = await parseBody(req)
    const { oldPassword, newPassword } = body
    if (!oldPassword || !newPassword) return send(res, 400, { code: 400, message: '缺少旧密码或新密码' })
    const found = getUserByUsername(sess.username)
    if (!found) return send(res, 404, { code: 404, message: '用户不存在' })
    const ok = cryptoHash(oldPassword, found.salt) === found.hash
    if (!ok) return send(res, 401, { code: 401, message: '旧密码错误' })
    changeUserPassword(found.id, newPassword)
    return send(res, 200, { code: 200, message: '修改成功' })
  }

  // users
  if (url.pathname === '/api/users' && req.method === 'GET') {
    const data = dbUsers.list().map(u => ({
      id: u.id,
      username: u.username,
      email: u.email,
      role: (u.roles && u.roles[0]) || 'user',
      status: u.status || 'active',
      avatar: u.avatar || '',
      createTime: formatTime(u.createdAt || Date.now())
    }))
    return send(res, 200, { code: 200, data, message: 'ok' })
  }
  if (url.pathname === '/api/users' && req.method === 'POST') {
    const body = await parseBody(req)
    dbUsers.add(body)
    return send(res, 200, { code: 200, message: 'created' })
  }
  if (url.pathname.startsWith('/api/users/') && req.method === 'PUT') {
    const id = Number(url.pathname.split('/').pop())
    const body = await parseBody(req)
    const ok = dbUsers.update(id, body)
    if (!ok) return send(res, 404, { code: 404, message: 'not found' })
    return send(res, 200, { code: 200, message: 'updated' })
  }
  if (url.pathname.startsWith('/api/users/') && req.method === 'DELETE') {
    const id = Number(url.pathname.split('/').pop())
    dbUsers.remove(id)
    return send(res, 200, { code: 200, message: 'deleted' })
  }

  // roles
  if (url.pathname === '/api/roles' && req.method === 'GET') {
    const data = dbRoles.list()
    if (data.length === 0) {
      dbRoles.add('管理员','admin','系统管理员')
      dbRoles.add('普通用户','user','普通用户')
    }
    return send(res, 200, { code: 200, data: dbRoles.list(), message: 'ok' })
  }
  if (url.pathname === '/api/roles' && req.method === 'POST') {
    const body = await parseBody(req)
    dbRoles.add(body.name, body.key, body.desc)
    return send(res, 200, { code: 200, message: 'created' })
  }
  if (url.pathname.startsWith('/api/roles/') && req.method === 'PUT') {
    const id = Number(url.pathname.split('/').pop())
    const body = await parseBody(req)
    dbRoles.update(id, body.name, body.key, body.desc)
    return send(res, 200, { code: 200, message: 'updated' })
  }
  if (url.pathname.startsWith('/api/roles/') && req.method === 'DELETE') {
    const id = Number(url.pathname.split('/').pop())
    dbRoles.remove(id)
    return send(res, 200, { code: 200, message: 'deleted' })
  }

  // menus
  if (url.pathname === '/api/menus' && req.method === 'GET') {
    let data = dbMenus.list()
    if (data.length === 0) {
      dbMenus.add('仪表盘','/dashboard',0)
      dbMenus.add('系统管理','/system',0)
      dbMenus.add('用户管理','/system/user',2)
      dbMenus.add('角色管理','/system/role',2)
      dbMenus.add('菜单管理','/system/menu',2)
      dbMenus.add('内容管理','/content',0)
      dbMenus.add('文章管理','/content/article',3)
      dbMenus.add('文件管理','/content/file',3)
      data = dbMenus.list()
    }
    return send(res, 200, { code: 200, data, message: 'ok' })
  }
  if (url.pathname === '/api/menus' && req.method === 'POST') {
    const body = await parseBody(req)
    dbMenus.add(body.name, body.path, body.parentId)
    return send(res, 200, { code: 200, message: 'created' })
  }
  if (url.pathname.startsWith('/api/menus/') && req.method === 'PUT') {
    const id = Number(url.pathname.split('/').pop())
    const body = await parseBody(req)
    dbMenus.update(id, body.name, body.path, body.parentId)
    return send(res, 200, { code: 200, message: 'updated' })
  }
  if (url.pathname.startsWith('/api/menus/') && req.method === 'DELETE') {
    const id = Number(url.pathname.split('/').pop())
    dbMenus.remove(id)
    return send(res, 200, { code: 200, message: 'deleted' })
  }

  // articles
  if (url.pathname === '/api/articles' && req.method === 'GET') {
    const data = dbArticles.list()
    return send(res, 200, { code: 200, data, message: 'ok' })
  }
  if (url.pathname === '/api/articles' && req.method === 'POST') {
    const body = await parseBody(req)
    dbArticles.add(body.title, body.author, body.content, body.status)
    return send(res, 200, { code: 200, message: 'created' })
  }
  if (url.pathname.startsWith('/api/articles/') && req.method === 'PUT') {
    const id = Number(url.pathname.split('/').pop())
    const body = await parseBody(req)
    const updated = dbArticles.update(id, body)
    if (!updated) return send(res, 404, { code: 404, message: 'not found' })
    return send(res, 200, { code: 200, message: 'updated' })
  }
  if (url.pathname.startsWith('/api/articles/') && req.method === 'DELETE') {
    const id = Number(url.pathname.split('/').pop())
    dbArticles.remove(id)
    return send(res, 200, { code: 200, message: 'deleted' })
  }

    send(res, 404, { code: 404, message: 'Not Found' })
  } catch (e) {
    console.error('API error:', e)
    try { send(res, 500, { code: 500, message: '服务器内部错误' }) } catch {}
  }
})

server.listen(PORT, () => {
  console.log(`API Server running at http://localhost:${PORT}`)
})
function formatTime(ts) {
  const d = new Date(ts)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}