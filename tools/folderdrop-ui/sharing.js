// SPDX-License-Identifier: AGPL-3.0-or-later
import { registerSidebarAction } from '@nextcloud/sharing/ui'
import { generateOcsUrl } from '@nextcloud/router'
import { showError } from '@nextcloud/dialogs/toast'

const flag = (share) => share?.attributes?.some(a => a.scope === 'folderdrop' && a.key === 'enabled' && a.value === true)
class FolderDropAction extends HTMLElement {
  set share(value) {
    this._share = value
    if (this._wanted === undefined) this._wanted = flag(value)
    this.render()
  }
  get share() { return this._share }
  set node(value) { this._node = value }
  get node() { return this._node }
  set onSave(register) { register(() => this.save()) }
  connectedCallback() { this.render() }
  render() {
    if (!this.isConnected || this._rendered) return
    this._rendered = true
    this.style.display = 'block'
    this.style.margin = '12px 0'
    const label = document.createElement('label')
    label.style.cssText = 'display:flex;align-items:center;gap:8px;cursor:pointer;line-height:1.4'
    const input = document.createElement('input')
    input.type = 'checkbox'
    input.style.cssText = 'appearance:auto;width:18px;height:18px;flex-shrink:0;margin:0'
    input.checked = !!this._wanted
    input.addEventListener('change', () => {
      this._wanted = input.checked
      // Disabling is included in the native save, permitting a later change of standard permissions.
      if (!input.checked) this._share?.setAttribute('folderdrop', 'enabled', false)
    })
    label.append(input, document.createTextNode('Hochladen mit Ordnerauswahl'))
    const hint = document.createElement('p')
    hint.textContent = 'Setzt beim Speichern „Nur hochladen“. Gäste sehen Ordner und wählen das Upload-Ziel, aber keine vorhandenen Dateien. Für andere Rechte zuerst ausschalten.'
    hint.style.cssText = 'font-size:12px;line-height:1.5;color:var(--color-text-maxcontrast);margin:6px 0 0 26px'
    this.append(label, hint)
  }
  async save() {
    if (!this._share?.id) return
    if (!this._wanted && !flag(this._share)) return
    try {
      const response = await fetch(generateOcsUrl('/apps/folderdrop/api/v1/shares/{id}', { id: this._share.id }) + '?format=json', {
        method: 'PUT', credentials: 'same-origin', headers: {
          'Content-Type': 'application/json', 'OCS-APIRequest': 'true', requesttoken: OC.requestToken,
        }, body: JSON.stringify({ enabled: !!this._wanted }),
      })
      const result = await response.json()
      if (!response.ok || ![100, 200].includes(result.ocs?.meta?.statuscode)) throw new Error(result.ocs?.meta?.message || 'Speichern fehlgeschlagen')
      this._share.permissions = result.ocs.data.permissions
      this._share.setAttribute('folderdrop', 'enabled', result.ocs.data.enabled)
    } catch (error) {
      showError(`Ordnerauswahl wurde nicht gespeichert: ${error.message}. Freigabe erneut öffnen und prüfen.`)
      throw error
    }
  }
}
customElements.define('oca_folderdrop-sharing-action', FolderDropAction)
registerSidebarAction({
  id: 'folderdrop-upload-folders', element: 'oca_folderdrop-sharing-action', order: 20,
  enabled: (share, node) => share?.type === 3 && node?.type === 'folder',
})
