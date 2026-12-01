# Release validation — FolderDrop 0.2.1

Checked locally on 2026-12-01. The public release and certificate issuance are still pending.

## Executed

- Frontend rebuilt from the locked dependency tree; full license notices generated for the 10 packages actually included in the bundle.
- Official current App Store XML schema downloaded from apps.nextcloud.com; `appinfo/info.xml` validates, including English/German metadata, SPDX license, maintainer, repository, bugs and documentation fields.
- Release file/secret checks pass. Runtime archive is built from an explicit allowlist with a single `folderdrop/` top-level directory. Credentials, keys, `.env`, tests, build dependencies and development sources are not included.
- Fresh installation in the separate `folderdrop-ci-1796158976162` Docker project completed. This used new database/application volumes, not the existing photo archive. Nextcloud 35.0.3 enabled FolderDrop 0.2.1 through normal app installation, including the initial migration sequence.
- **23/23 integration checks passed**: same native link and CREATE-only permissions, public picker, folder-only JSON, special characters, traversal rejection, correct upload targets, root uploads, denied GET/HEAD/PROPFIND/DELETE/download/preview, collision protection, rejected unsafe permission changes, denied unauthorized management, dynamic folders, disable/re-enable, direct attribute creation, unaffected standard links, password/expiry retention, expired links, native password gate, password-session revocation and link deletion.
- Test fixtures and anonymous shares were cleaned up. The separate test containers were stopped; test volumes were retained. No development volumes were deleted or used for these tests.
- Public certificate request generated locally with a 4096-bit RSA key and CN=folderdrop. The private key and CSR are ignored by Git. No certificate request was submitted and no DCO sign-off was added by the agent.
- Four release regression tests pass: runtime-only archive contents, matching SHA-256, refusal of unsigned Store submission and explicit certificate/unsigned packaging mode. PowerShell scripts parse without syntax errors. Git staging is checked for excluded paths, actual local password values and private-key blocks.
- An unsigned test archive was generated. Unsigned archives are explicitly labeled and the Store submission tool refuses them.

## Prepared, not yet exercised externally

- The source repository is public at https://github.com/coreee7x/folderdrop. GitHub CI started for initial commit 70267b2: https://github.com/coreee7x/folderdrop/actions/runs/46746246252. The manually triggered signed-release workflow has not been run because the issued certificate is still pending.
- Signing delegates to native `occ integrity:sign-app` and `integrity:check-app` in a disposable Nextcloud image. The commands are available without installing a server. A trusted signed release cannot be generated or verified until Nextcloud issues the app certificate.
- Store registration/release payload creation and API submission are prepared. No Store API token or account was used, and no release was submitted.
- Store approval, actual installation on Hetzner and other Nextcloud major versions have not been tested or claimed.
- Screenshots are optional Store metadata and have not been added as synthetic mockups. Existing live browser testing of the local 0.2.0 implementation is recorded in APP-TESTERGEBNISSE.md; 0.2.1 changes packaging/metadata/build tooling, not runtime sharing behavior.

Before submission, the human maintainer must review the access control logic, dependencies and licensing and personally test the supported live views. Nextcloud's certificate contribution requires personal DCO certification and AI disclosure; see docs/CERTIFICATE_REQUEST.md.
