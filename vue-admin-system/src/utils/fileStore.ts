export interface StoredFile {
  id: string
  name: string
  size: number
  type: string
  url: string
  createdAt: number
}

const KEY = 'admin_files'

function read(): StoredFile[] {
  const raw = localStorage.getItem(KEY)
  return raw ? JSON.parse(raw) : []
}

function write(list: StoredFile[]) {
  localStorage.setItem(KEY, JSON.stringify(list))
}

export function listFiles(): StoredFile[] {
  return read().sort((a, b) => b.createdAt - a.createdAt)
}

export async function addFile(file: File): Promise<StoredFile> {
  const base64 = await toBase64(file)
  const item: StoredFile = {
    id: crypto.randomUUID(),
    name: file.name,
    size: file.size,
    type: file.type,
    url: base64,
    createdAt: Date.now()
  }
  const list = read()
  list.push(item)
  write(list)
  return item
}

export function removeFile(id: string) {
  const list = read().filter(f => f.id !== id)
  write(list)
}

export function clearFiles() {
  write([])
}

export function downloadFile(file: StoredFile) {
  const link = document.createElement('a')
  link.href = file.url
  link.download = file.name
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

function toBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}