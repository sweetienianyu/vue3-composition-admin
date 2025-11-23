import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createHash, createHmac, randomBytes } from 'node:crypto'
import { readJSON, writeJSON } from './_lib/blobStore'

function json(res: VercelResponse, status: number, data: any) {
  res.status(status).json(data)
}

function ok(res: VercelResponse, data: any) {
  json(res, 200, { code: 200, data, message: 'ok' })
}

function err(res: VercelResponse, status: number, message: string) {
  json(res, status, { code: status, message })
}

async function body(req: VercelRequest) {
  return req.body || {}
}

function hash(password: string, salt: string) {
  return createHash('sha256').update(password + ':' + salt).digest('hex')
}

function sign(payload: any) {
  const secret = process.env.TOKEN_SECRET || 'secret'
  const data = Buffer.from(JSON.stringify(payload)).toString('base64')
  const sig = createHmac('sha256', secret).update(data).digest('hex')
  return data + '.' + sig
}

function verify(token: string) {
  try {
    const secret = process.env.TOKEN_SECRET || 'secret'
    const [data, sig] = token.split('.')
    const expect = createHmac('sha256', secret).update(data).digest('hex')
    if (expect !== sig) return null
    const payload = JSON.parse(Buffer.from(data, 'base64').toString())
    if (payload.exp && Date.now() > payload.exp) return null
    return payload
  } catch {
    return null
  }
}

async function getUsers() {
  return await readJSON('users.json', [])
}

async function setUsers(list: any[]) {
  await writeJSON('users.json', list)
}

async function getRoles() {
  return await readJSON('roles.json', [])
}

async function setRoles(list: any[]) {
  await writeJSON('roles.json', list)
}

async function getMenus() {
  return await readJSON('menus.json', [])
}

async function setMenus(list: any[]) {
  await writeJSON('menus.json', list)
}

async function getArticles() {
  return await readJSON('articles.json', [])
}

async function setArticles(list: any[]) {
  await writeJSON('articles.json', list)
}

function formatTime(ts: number) {
  const d = new Date(ts)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const url = new URL((req as any).url, 'http://localhost')

    if (req.method === 'OPTIONS') return ok(res, {})

    if (url.pathname === '/api/auth/register' && req.method === 'POST') {
      const b = await body(req)
      const { username, password } = b
      if (!username || !password) return err(res, 400, '缺少用户名或密码')
      const users = await getUsers()
      if (users.find((u: any) => u.username === username)) return err(res, 409, '用户名已存在')
      const salt = randomBytes(8).toString('hex')
      const h = hash(password, salt)
      const id = users.length ? Math.max(...users.map((u: any) => u.id)) + 1 : 1
      users.push({ id, username, salt, hash: h, roles: ['user'], email: '', status: 'active', avatar: '', createdAt: Date.now() })
      await setUsers(users)
      return ok(res, null)
    }

    if (url.pathname === '/api/auth/login' && req.method === 'POST') {
      const b = await body(req)
      const { username, password } = b
      const users = await getUsers()
      const found = users.find((u: any) => u.username === username)
      if (!found) return err(res, 401, '用户不存在')
      const okp = hash(password, found.salt) === found.hash
      if (!okp) return err(res, 401, '密码错误')
      const token = sign({ id: found.id, username: found.username, roles: found.roles, exp: Date.now() + 7 * 24 * 3600 * 1000 })
      return json(res, 200, { code: 200, message: '登录成功', data: { token } })
    }

    if (url.pathname === '/api/auth/userinfo' && req.method === 'GET') {
      const auth = req.headers.authorization || ''
      const token = auth.replace('Bearer ', '')
      const payload = verify(token)
      if (!payload) return err(res, 401, '未登录')
      const isAdmin = payload.roles?.includes('admin')
      return ok(res, { id: payload.id, username: payload.username, avatar: '', roles: payload.roles, permissions: isAdmin ? ['user:add','user:edit','user:delete','role:add','role:edit','role:delete'] : [] })
    }

    if (url.pathname === '/api/auth/change-password' && req.method === 'POST') {
      const auth = req.headers.authorization || ''
      const token = auth.replace('Bearer ', '')
      const payload = verify(token)
      if (!payload) return err(res, 401, '未登录')
      const b = await body(req)
      const { oldPassword, newPassword } = b
      if (!oldPassword || !newPassword) return err(res, 400, '缺少旧密码或新密码')
      const users = await getUsers()
      const found = users.find((u: any) => u.id === payload.id)
      if (!found) return err(res, 404, '用户不存在')
      const okp = hash(oldPassword, found.salt) === found.hash
      if (!okp) return err(res, 401, '旧密码错误')
      const salt = randomBytes(8).toString('hex')
      const h = hash(newPassword, salt)
      found.salt = salt
      found.hash = h
      await setUsers(users)
      return ok(res, null)
    }

    if (url.pathname === '/api/users' && req.method === 'GET') {
      const users = await getUsers()
      const data = users.map((u: any) => ({ id: u.id, username: u.username, email: u.email, role: (u.roles && u.roles[0]) || 'user', status: u.status || 'active', avatar: u.avatar || '', createTime: formatTime(u.createdAt || Date.now()) }))
      return ok(res, data)
    }

    if (url.pathname === '/api/users' && req.method === 'POST') {
      const b = await body(req)
      const users = await getUsers()
      const id = users.length ? Math.max(...users.map((u: any) => u.id)) + 1 : 1
      const username = b.username
      const password = b.password || '123456'
      const salt = randomBytes(8).toString('hex')
      const h = hash(password, salt)
      users.push({ id, username, salt, hash: h, roles: b.roles || ['user'], email: b.email || '', status: b.status || 'active', avatar: b.avatar || '', createdAt: Date.now() })
      await setUsers(users)
      return ok(res, null)
    }

    if (url.pathname.startsWith('/api/users/') && req.method === 'PUT') {
      const id = Number(url.pathname.split('/').pop())
      const b = await body(req)
      const users = await getUsers()
      const idx = users.findIndex((u: any) => u.id === id)
      if (idx < 0) return err(res, 404, 'not found')
      const next = users[idx]
      next.email = b.email ?? next.email
      next.status = b.status ?? next.status
      next.avatar = b.avatar ?? next.avatar
      next.roles = b.roles ?? next.roles
      await setUsers(users)
      return ok(res, null)
    }

    if (url.pathname.startsWith('/api/users/') && req.method === 'DELETE') {
      const id = Number(url.pathname.split('/').pop())
      const users = await getUsers()
      const next = users.filter((u: any) => u.id !== id)
      await setUsers(next)
      return ok(res, null)
    }

    if (url.pathname === '/api/roles' && req.method === 'GET') {
      let list = await getRoles()
      if (list.length === 0) list = [{ id: 1, name: '管理员', key: 'admin', desc: '系统管理员' }, { id: 2, name: '普通用户', key: 'user', desc: '普通用户' }]
      await setRoles(list)
      return ok(res, list)
    }

    if (url.pathname === '/api/roles' && req.method === 'POST') {
      const b = await body(req)
      const list = await getRoles()
      const id = list.length ? Math.max(...list.map((r: any) => r.id)) + 1 : 1
      list.push({ id, name: b.name, key: b.key, desc: b.desc })
      await setRoles(list)
      return ok(res, null)
    }

    if (url.pathname.startsWith('/api/roles/') && req.method === 'PUT') {
      const id = Number(url.pathname.split('/').pop())
      const b = await body(req)
      const list = await getRoles()
      const idx = list.findIndex((r: any) => r.id === id)
      if (idx < 0) return err(res, 404, 'not found')
      const r = list[idx]
      r.name = b.name ?? r.name
      r.key = b.key ?? r.key
      r.desc = b.desc ?? r.desc
      await setRoles(list)
      return ok(res, null)
    }

    if (url.pathname.startsWith('/api/roles/') && req.method === 'DELETE') {
      const id = Number(url.pathname.split('/').pop())
      const list = await getRoles()
      const next = list.filter((r: any) => r.id !== id)
      await setRoles(next)
      return ok(res, null)
    }

    if (url.pathname === '/api/menus' && req.method === 'GET') {
      let list = await getMenus()
      if (list.length === 0) list = [
        { id: 1, name: '仪表盘', path: '/dashboard', parentId: 0 },
        { id: 2, name: '系统管理', path: '/system', parentId: 0 },
        { id: 21, name: '用户管理', path: '/system/user', parentId: 2 },
        { id: 22, name: '角色管理', path: '/system/role', parentId: 2 },
        { id: 23, name: '菜单管理', path: '/system/menu', parentId: 2 },
        { id: 3, name: '内容管理', path: '/content', parentId: 0 },
        { id: 31, name: '文章管理', path: '/content/article', parentId: 3 },
        { id: 32, name: '文件管理', path: '/content/file', parentId: 3 }
      ]
      await setMenus(list)
      return ok(res, list)
    }

    if (url.pathname === '/api/menus' && req.method === 'POST') {
      const b = await body(req)
      const list = await getMenus()
      const id = list.length ? Math.max(...list.map((r: any) => r.id)) + 1 : 1
      list.push({ id, name: b.name, path: b.path, parentId: b.parentId || 0 })
      await setMenus(list)
      return ok(res, null)
    }

    if (url.pathname.startsWith('/api/menus/') && req.method === 'PUT') {
      const id = Number(url.pathname.split('/').pop())
      const b = await body(req)
      const list = await getMenus()
      const idx = list.findIndex((r: any) => r.id === id)
      if (idx < 0) return err(res, 404, 'not found')
      const r = list[idx]
      r.name = b.name ?? r.name
      r.path = b.path ?? r.path
      r.parentId = b.parentId ?? r.parentId
      await setMenus(list)
      return ok(res, null)
    }

    if (url.pathname.startsWith('/api/menus/') && req.method === 'DELETE') {
      const id = Number(url.pathname.split('/').pop())
      const list = await getMenus()
      const next = list.filter((r: any) => r.id !== id)
      await setMenus(next)
      return ok(res, null)
    }

    if (url.pathname === '/api/articles' && req.method === 'GET') {
      const list = await getArticles()
      return ok(res, list)
    }

    if (url.pathname === '/api/articles' && req.method === 'POST') {
      const b = await body(req)
      const list = await getArticles()
      const id = list.length ? Math.max(...list.map((r: any) => r.id)) + 1 : 1
      list.push({ id, title: b.title, author: b.author, content: b.content, status: b.status || 'draft', createdAt: Date.now() })
      await setArticles(list)
      return ok(res, null)
    }

    if (url.pathname.startsWith('/api/articles/') && req.method === 'PUT') {
      const id = Number(url.pathname.split('/').pop())
      const b = await body(req)
      const list = await getArticles()
      const idx = list.findIndex((r: any) => r.id === id)
      if (idx < 0) return err(res, 404, 'not found')
      const r = list[idx]
      r.title = b.title ?? r.title
      r.author = b.author ?? r.author
      r.content = b.content ?? r.content
      r.status = b.status ?? r.status
      r.createdAt = b.createdAt ?? r.createdAt
      await setArticles(list)
      return ok(res, null)
    }

    if (url.pathname.startsWith('/api/articles/') && req.method === 'DELETE') {
      const id = Number(url.pathname.split('/').pop())
      const list = await getArticles()
      const next = list.filter((r: any) => r.id !== id)
      await setArticles(next)
      return ok(res, null)
    }

    return err(res, 404, 'Not Found')
  } catch {
    return err(res, 500, '服务器内部错误')
  }
}