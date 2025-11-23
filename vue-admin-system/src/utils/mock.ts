// 模拟API数据
const mockData = {
  // 登录
  '/auth/login': {
    code: 200,
    message: '登录成功',
    data: {
      token: 'mock-token-' + Date.now(),
      user: {
        id: 1,
        username: 'admin',
        email: 'admin@example.com',
        role: 'admin'
      }
    }
  },
  
  // 获取用户信息
  '/auth/userinfo': {
    code: 200,
    message: '获取成功',
    data: {
      id: 1,
      username: 'admin',
      email: 'admin@example.com',
      avatar: '',
      roles: ['admin'],
      permissions: ['user:add', 'user:edit', 'user:delete', 'role:add', 'role:edit', 'role:delete']
    }
  }
}

// 模拟API请求
export function mockRequest(url: string, method: string = 'GET', data?: any) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const mockUrl = Object.keys(mockData).find(key => url.includes(key))
      if (mockUrl) {
        resolve(mockData[mockUrl as keyof typeof mockData])
      } else {
        reject({ code: 404, message: '接口不存在' })
      }
    }, 500)
  })
}

// 开发环境下的请求拦截器
export function setupMockInterceptor() {
  if (import.meta.env.DEV) {
    // 拦截XMLHttpRequest
    const originalXHROpen = XMLHttpRequest.prototype.open
    const originalXHRSend = XMLHttpRequest.prototype.send
    
    XMLHttpRequest.prototype.open = function(method: string, url: string | URL, ...args: any[]) {
      this._url = url.toString()
      return originalXHROpen.apply(this, [method, url, ...args])
    }
    
    XMLHttpRequest.prototype.send = function(data?: any) {
      const url = this._url
      if (url && (url.includes('/auth/login') || url.includes('/auth/userinfo'))) {
        const mockUrl = Object.keys(mockData).find(key => url.includes(key))
        if (mockUrl) {
          setTimeout(() => {
            this.readyState = 4
            this.status = 200
            this.response = JSON.stringify(mockData[mockUrl as keyof typeof mockData])
            this.responseText = JSON.stringify(mockData[mockUrl as keyof typeof mockData])
            this.onreadystatechange?.(new Event('readystatechange'))
            this.onload?.(new Event('load'))
          }, 500)
          return
        }
      }
      return originalXHRSend.apply(this, [data])
    }
    
    // 拦截fetch请求
    const originalFetch = window.fetch
    window.fetch = async function(input: RequestInfo | URL, init?: RequestInit) {
      const url = input.toString()
      if (url && (url.includes('/auth/login') || url.includes('/auth/userinfo'))) {
        const mockUrl = Object.keys(mockData).find(key => url.includes(key))
        if (mockUrl) {
          const mockResponse = mockData[mockUrl as keyof typeof mockData]
          return new Response(JSON.stringify(mockResponse), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          })
        }
      }
      return originalFetch(input, init)
    }
  }
}