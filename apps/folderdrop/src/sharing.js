// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { registerSidebarAction } from '@nextcloud/sharing/ui'
import { generateOcsUrl } from '@nextcloud/router'
import { showError } from '@nextcloud/dialogs/toast'
import { translate as t } from '@nextcloud/l10n'
import NcCheckboxRadioSwitch from '@nextcloud/vue/components/NcCheckboxRadioSwitch'
import { createApp, h, reactive } from 'vue'
import './sharing.css'

const flag = (share) => share?.attributes?.some(a => a.scope === 'folderdrop' && a.key === 'enabled' && a.value === true)
class FolderDropAction extends HTMLElement {
  set share(value) {
    const switched = this._share?.id !== undefined && String(this._share.id) !== String(value?.id)
    if (switched) {
      this.discardDraft()
      this.detachEditor()
    }
    this._share = value
    if (switched || this._wanted === undefined) this._wanted = flag(value)
    if (this._state) this._state.checked = !!this._wanted
    this.render()
    this.syncEditor()
  }
  get share() { return this._share }
  set node(value) { this._node = value }
  get node() { return this._node }
  set onSave(register) { register(() => this.save()) }
  connectedCallback() {
    this.render()
    this.syncEditor()
    queueMicrotask(() => { if (this.isConnected) this.syncEditor() })
  }
  disconnectedCallback() {
    this.discardDraft()
    this.detachEditor()
    this._vueApp?.unmount()
    this._vueApp = null
    this._state = null
  }
  render() {
    if (!this.isConnected || this._vueApp) return
    const hint = t('folderdrop', 'Guests choose an upload folder. Existing files stay hidden. Turn this off to change permissions.')
    this.title = hint
    this._state = reactive({ checked: !!this._wanted })
    this._vueApp = createApp({ setup: () => () => h(NcCheckboxRadioSwitch, {
      modelValue: this._state.checked,
      'aria-description': hint,
      'onUpdate:modelValue': enabled => {
        this._wanted = enabled
        this._state.checked = enabled
        // Include disabling in the native save before other permissions can be selected.
        if (!enabled && flag(this._share)) {
          this._draftDisabled = true
          this._share.setAttribute('folderdrop', 'enabled', false)
        }
        this.syncEditor()
      },
    }, { default: () => t('folderdrop', 'Upload with folder selection') }) })
    this._vueApp.mount(this)
  }
  syncEditor() {
    if (!this.isConnected) return
    const editor = this.closest('.sharingTabDetailsView')
    if (!editor) {
      if (this._wanted && this._share) this._share.permissions = 4
      return
    }
    if (editor !== this._editor) {
      this.detachEditor()
      this._editor = editor
      this._observer = new MutationObserver(() => this.syncEditor())
      this._observer.observe(editor, { childList: true, subtree: true })
      this._onEditorChange = () => queueMicrotask(() => { if (this.isConnected) this.syncEditor() })
      editor.addEventListener('change', this._onEditorChange)
    }
    if (!this._wanted) {
      this.unlockEditor()
      return
    }
    if (this._share) this._share.permissions = 4
    // Production Nextcloud builds omit data-cy attributes. Use the native
    // permission value (CREATE = 4) within the editor's quick-permission group.
    const choices = editor.querySelectorAll('.sharingTabDetailsView__quick-permissions input[type="radio"]')
    const fileDrop = Array.from(choices).find(input => input.value === '4')
    if (!fileDrop || fileDrop.disabled) {
      this.unlockEditor()
      return
    }
    // Native input events update the editor's draft without accessing Vue internals.
    if (!(fileDrop.checked || fileDrop.getAttribute('aria-checked') === 'true')) fileDrop.click()
    editor.setAttribute('data-folderdrop-upload-only', '')
    this._lockedControls ??= new Map()
    for (const input of choices) {
      if (input === fileDrop) continue
      const control = input.closest('.checkbox-radio-switch')
      if (!control) continue
      if (!this._lockedControls.has(control)) this._lockedControls.set(control, { inert: control.hasAttribute('inert'), ariaDisabled: control.getAttribute('aria-disabled') })
      control.setAttribute('inert', '')
      control.setAttribute('aria-disabled', 'true')
      control.setAttribute('data-folderdrop-permission-locked', '')
    }
    const siblings = Array.from(this.parentElement?.children ?? [])
    const customPermissions = siblings.filter(element => element.matches('.checkbox-radio-switch') && element.querySelector('input[type="checkbox"]')).at(-1)
    if (customPermissions && siblings.indexOf(customPermissions) > siblings.indexOf(this)) {
      customPermissions.setAttribute('data-folderdrop-custom-permissions', '')
    }
  }
  unlockEditor() {
    for (const [control, original] of this._lockedControls ?? []) {
      control.toggleAttribute('inert', original.inert)
      if (original.ariaDisabled === null) control.removeAttribute('aria-disabled')
      else control.setAttribute('aria-disabled', original.ariaDisabled)
      control.removeAttribute('data-folderdrop-permission-locked')
    }
    this._lockedControls?.clear()
    this._editor?.removeAttribute('data-folderdrop-upload-only')
    this._editor?.querySelectorAll('[data-folderdrop-custom-permissions]').forEach(element => element.removeAttribute('data-folderdrop-custom-permissions'))
  }
  detachEditor() {
    this._observer?.disconnect()
    this._editor?.removeEventListener('change', this._onEditorChange)
    this.unlockEditor()
    this._observer = null
    this._editor = null
  }
  discardDraft() {
    // The native editor reuses its share object after Cancel. Restore only our
    // unsaved attribute change; a completed native save must keep its result.
    if (this._draftDisabled && !this._saveStarted) this._share?.setAttribute('folderdrop', 'enabled', true)
    this._draftDisabled = false
    this._saveStarted = false
  }
  async save() {
    const share = this._share
    if (!share?.id) return
    this._saveStarted = true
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
