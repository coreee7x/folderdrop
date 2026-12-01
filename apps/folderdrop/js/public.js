// SPDX-License-Identifier: AGPL-3.0-or-later
(() => {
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
    status.textContent = 'Ordner werden geladen …'
    try {
      const response = await fetch(shell.dataset.api + '?path=' + encodeURIComponent(target), { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } })
      if (!response.ok) throw new Error('Ordner nicht verfügbar. Öffne den Link erneut, falls Passwort oder Freigabe geändert wurden.')
      const data = await response.json()
      if (version !== generation) return
      path = data.path
      crumbs.replaceChildren(button('Start', ''))
      let partial = ''
      for (const segment of path ? path.split('/') : []) { partial += (partial ? '/' : '') + segment; crumbs.append(button(segment, partial)) }
      folders.replaceChildren()
      for (const folder of data.folders) { const b = button('📁 ' + folder.name, folder.path); b.className = 'fd-folder'; folders.append(b) }
      status.textContent = data.folders.length ? 'Ordner öffnen oder direkt hier hochladen.' : 'Keine weiteren Unterordner. Du kannst hier hochladen.'
      document.getElementById('fd-target').textContent = 'Hochladen nach: ' + (path || 'Startordner')
      input.disabled = false
    } catch (error) {
      if (version !== generation) return
      folders.replaceChildren(); status.textContent = error.message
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
    xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(xhr.status === 412 ? 'Name bereits vorhanden. Bitte Datei umbenennen und erneut auswählen.' : `Upload fehlgeschlagen (HTTP ${xhr.status}). Link und Zielordner prüfen.`))
    xhr.onerror = () => reject(new Error('Verbindung unterbrochen. Bitte erneut versuchen.'))
    xhr.send(file)
  })
  input.addEventListener('change', async () => {
    const files = [...input.files]; if (!files.length || busy) return
    busy = true; input.disabled = true
    shell.querySelectorAll('button').forEach(b => { b.disabled = true })
    progress.hidden = false
    const target = path
    for (const file of files) {
      const item = document.createElement('li'); item.textContent = file.name + ': wird hochgeladen …'; results.append(item); progress.value = 0
      try { await upload(file, target); item.textContent = file.name + ': hochgeladen ✓' }
      catch (error) { item.textContent = file.name + ': ' + error.message; item.className = 'fd-error' }
    }
    busy = false; progress.hidden = true; input.value = ''
    await load(target)
  })
  window.addEventListener('beforeunload', event => { if (busy) { event.preventDefault(); event.returnValue = '' } })
  load('')
})()
