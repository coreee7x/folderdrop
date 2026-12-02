// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { registerSidebarAction } from '@nextcloud/sharing/ui'
import { generateOcsUrl } from '@nextcloud/router'
import { showError } from '@nextcloud/dialogs/toast'
import { translate as t } from '@nextcloud/l10n'

const flag = (share) => share?.attributes?.some(a => a.scope === 'folderdrop' && a.key === 'enabled' && a.value === true)
class FolderDropAction extends HTMLElement {
  set share(value) {
    const switched = this._share?.id !== undefined && String(this._share.id) !== String(value?.id)
    this._share = value
    if (switched || this._wanted === undefined) this._wanted = flag(value)
    if (switched && this._input) this._input.checked = !!this._wanted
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
    this._input = input
    input.style.cssText = 'appearance:auto;width:18px;height:18px;flex-shrink:0;margin:0'
    input.checked = !!this._wanted
    input.addEventListener('change', () => {
      this._wanted = input.checked
      // Disabling is included in the native save, permitting a later change of standard permissions.
      if (!input.checked) this._share?.setAttribute('folderdrop', 'enabled', false)
    })
    label.append(input, document.createTextNode(t('folderdrop', 'Upload with folder selection')))
    const hint = document.createElement('p')
    hint.textContent = t('folderdrop', 'Sets the link to upload only when saved. Guests see folders and choose the upload destination. Existing files stay hidden. Turn this off before selecting other permissions.')
    hint.style.cssText = 'font-size:12px;line-height:1.5;color:var(--color-text-maxcontrast);margin:6px 0 0 26px'
    this.append(label, hint)
  }
  async save() {
    const share = this._share
    if (!share?.id) return
    if (!this._wanted && !flag(share)) return
    try {
      const response = await fetch(generateOcsUrl('/apps/folderdrop/api/v1/shares/{id}', { id: share.id }) + '?format=json', {
        method: 'PUT', credentials: 'same-origin', headers: {
          'Content-Type': 'application/json', 'OCS-APIRequest': 'true', requesttoken: OC.requestToken,
        }, body: JSON.stringify({ enabled: !!this._wanted }),
      })
      const result = await response.json()
      if (!response.ok || ![100, 200].includes(result.ocs?.meta?.statuscode)) throw new Error(result.ocs?.meta?.message || t('folderdrop', 'Save failed'))
      share.permissions = result.ocs.data.permissions
      share.setAttribute('folderdrop', 'enabled', result.ocs.data.enabled)
    } catch (error) {
      showError(t('folderdrop', 'Folder selection was not saved: {error}. Reopen the sharing settings and check the link.', { error: error.message }))
      throw error
    }
  }
}
customElements.define('oca_folderdrop-sharing-action', FolderDropAction)
registerSidebarAction({
  id: 'folderdrop-upload-folders', element: 'oca_folderdrop-sharing-action', order: 20,
  enabled: (share, node) => share?.type === 3 && node?.type === 'folder',
})
