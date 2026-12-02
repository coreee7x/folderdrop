# Release validation — FolderDrop 0.2.3

Validated on **2026-12-02–03** for Nextcloud **34.0.6** and **35.0.3**, PHP **8.5.13**. Version **0.2.3** was published on **2026-12-03**. The contributor reports that the earlier published app works on their Hetzner instance. The immutable public 0.2.2 artifact and its earlier evidence are recorded in [VALIDATION_0.2.2.md](VALIDATION_0.2.2.md).

## Change and boundaries

The advanced sharing option uses the actual `NcCheckboxRadioSwitch` component, its stylesheet and Vue. The visible help paragraph is replaced by a translated tooltip and accessible input description. Enabling folder selection immediately selects the native CREATE-only radio option, hides the custom-permission toggle and rights, and makes conflicting permission presets inert and gray. Disabling restores the controls without adding READ. Unsaved attribute changes are restored on Cancel/unmount; a successful native save keeps its new state.

The supported-version DOM adapter locates the native quick-permission radio by value 4. Production Nextcloud builds omit test selectors, so regression fixtures omit them too. It uses native input events and a bounded editor observer, without private Vue instances or core patches. The server-side ownership, password/session, CREATE-only and public DAV guards remain unchanged; visual locking is not an access-control boundary.

## Executed checks

| Check | Nextcloud 34.0.6 | Nextcloud 35.0.3 |
| --- | --- | --- |
| PHP unit tests against real framework interfaces | 55 passed; 106 assertions | 55 passed; 106 assertions |
| Fresh HTTP/integration checks | 27 passed | 27 passed |
| Archive and synthetic certificate regression tests | 6 passed | 6 passed |
| Native integrity check of signed 0.2.3 archive | Passed | Passed |

**22 frontend tests passed**, covering real native-component rendering, English/German text, native upload-only selection, conflicting rights, cleanup/share switching, Cancel restoration and successful disabling, plus the existing public picker/upload cases. Metadata, readable JS/CSS mirrors, package contents, schema/PHP syntax and staged-secret checks passed.

Agent-operated browser checks on 34.0.6 and 35.0.3 confirmed native appearance, clearing selected read/edit/delete rights on enable, hidden custom controls, gray conflicting presets, restoration on disable, and successful native saving. The final 35 build additionally passed Cancel/reopen and saved off/on flows; the same public URL changed to native File drop and back to the folder picker. Password and expiry controls stayed available. Actual upload bytes, denied downloads/previews, password/session changes and expiry/revocation remain covered by integration checks.

Synthetic integration projects were `folderdrop-ci-1796251390821` (34) and `folderdrop-ci-1796252078894` (35). Review contexts remain in ignored `local/`. No development photo archive or existing Docker volumes were removed.

## Dependencies and licenses

`@nextcloud/vue` 9.14.0 and Vue 3.5.44 are pinned in the lockfile. The component adds six bundled Vue packages to the existing ten; generated notices identify all 16 actual bundled packages and preserve full license texts. The npm component package omits its LICENSE file, so the build uses a version-specific verbatim copy from the official tagged upstream AGPL source, documented under `tools/folderdrop-ui/licenses/`. Original component CSS copyright/SPDX headers are retained. The official npm production audit reported **0 vulnerabilities**. This audit is an automated advisory check, not a human code/license certification.

## Published signed package

`dist/folderdrop-0.2.3.tar.gz`, **200,399 bytes**.

SHA-256: `8341743a804787ace1f7549c7fbc84217886a2c1c98dfd3704896831b360aaa1`.

The existing issued certificate signed the staged runtime offline, with the private key only on stdin. Both native integrity checkers accepted the package. GitHub [validation run 46991052667](https://github.com/coreee7x/folderdrop/actions/runs/46991052667) passed both supported versions for source commit `a4e0ac2ccdb42cbf636012d347f83e0596e196f2`.

The contributor reviewed the test interface and explicitly requested publication. The [GitHub release](https://github.com/coreee7x/folderdrop/releases/tag/v0.2.3) was published with the existing signed archive and checksum. An unauthenticated public download matched the exact byte count and hash above. The Store accepted the submitted download URL and SHA-512 signature and lists **0.2.3 stable for both Nextcloud 34 and 35** at the [public listing](https://apps.nextcloud.com/apps/folderdrop). No package was rebuilt during publication; the release tag preserves the corresponding runtime source. Source documentation inside the immutable archive records its preparation status at build time.

Personal source/dependency/license certification has not been separately reported; see [HUMAN_REVIEW.md](HUMAN_REVIEW.md) for the contributor's ongoing review procedure. AI assistance is disclosed; no human DCO sign-off is generated by the agent.
