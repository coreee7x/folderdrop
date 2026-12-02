// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
(() => {
  const t = window.t
  const plainText = { escape: false, sanitize: false }
  const shell = document.getElementById('folderdrop-public')
  if (!shell) return
  const status = document.getElementById('fd-public-status')
  const folders = document.getElementById('fd-folders')
  const crumbs = document.getElementById('fd-breadcrumbs')
  const input = document.getElementById('fd-files')
  const progress = document.getElementById('fd-progress')
  const results = document.getElementById('fd-results')
  let path = '', busy = false, generation = 0
  const button = (text, target) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.disabled = busy
    b.addEventListener('click', () => load(target)); return b
  }
  async function load(target) {
    if (busy) return
    const version = ++generation
    input.disabled = true
    status.textContent = t('folderdrop', 'Loading folders …')
    try {
      const response = await fetch(shell.dataset.api + '?path=' + encodeURIComponent(target), { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } })
      if (!response.ok) throw new Error(t('folderdrop', 'Folder unavailable. Open the link again if its password or sharing settings have changed.'))
      const data = await response.json()
      if (version !== generation) return
      path = data.path
      crumbs.replaceChildren(button(t('folderdrop', 'Root folder'), ''))
      let partial = ''
      for (const segment of path ? path.split('/') : []) { partial += (partial ? '/' : '') + segment; crumbs.append(button(segment, partial)) }
      folders.replaceChildren()
      for (const folder of data.folders) { const b = button('📁 ' + folder.name, folder.path); b.className = 'fd-folder'; folders.append(b) }
      status.textContent = data.folders.length ? t('folderdrop', 'Open a folder or upload here.') : t('folderdrop', 'No more subfolders. You can upload here.')
      document.getElementById('fd-target').textContent = t('folderdrop', 'Upload to: {path}', { path: path || t('folderdrop', 'Root folder') }, undefined, plainText)
      input.disabled = false
    } catch (error) {
      if (version !== generation) return
      folders.replaceChildren(); status.textContent = t('folderdrop', 'Folder unavailable. Open the link again if its password or sharing settings have changed.')
    }
  }
  const upload = (file, target) => new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const encoded = [...(target ? target.split('/') : []), file.name].map(encodeURIComponent).join('/')
    xhr.open('PUT', shell.dataset.dav + '/' + encoded)
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest')
    xhr.setRequestHeader('X-NC-WebDAV-AutoMkcol', 'false')
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream')
    xhr.setRequestHeader('If-None-Match', '*')
    xhr.upload.onprogress = event => { if (event.lengthComputable) progress.value = event.loaded / event.total * 100 }
    xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(xhr.status === 412 ? t('folderdrop', 'This name already exists. Rename the file and select it again.') : t('folderdrop', 'Upload failed (HTTP {status}). Check the link and destination folder.', { status: xhr.status })))
    xhr.onerror = () => reject(new Error(t('folderdrop', 'Connection interrupted. Please try again.')))
    xhr.send(file)
  })
  input.addEventListener('change', async () => {
    const files = [...input.files]; if (!files.length || busy) return
    busy = true; input.disabled = true
    shell.querySelectorAll('button').forEach(b => { b.disabled = true })
    progress.hidden = false
    const target = path
    for (const file of files) {
      const item = document.createElement('li'); item.textContent = t('folderdrop', '{name}: uploading …', { name: file.name }, undefined, plainText); results.append(item); progress.value = 0
      try { await upload(file, target); item.textContent = t('folderdrop', '{name}: uploaded ✓', { name: file.name }, undefined, plainText) }
      catch (error) { item.textContent = t('folderdrop', '{name}: {error}', { name: file.name, error: error.message }, undefined, plainText); item.className = 'fd-error' }
    }
    busy = false; progress.hidden = true; input.value = ''
    await load(target)
  })
  window.addEventListener('beforeunload', event => { if (busy) { event.preventDefault(); event.returnValue = '' } })
  load('')
})()
