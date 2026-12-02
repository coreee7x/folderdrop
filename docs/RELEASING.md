# Publishing FolderDrop

Public source repository: https://github.com/coreee7x/folderdrop. The reviewed initial commit was uploaded on 2026-12-01. The App Store entry and signed release are still pending. The app ID had no visible Store page when checked on 2026-12-01; only the Store's registration process can confirm ownership.

Certificate request: https://github.com/nextcloud/app-certificate-requests/pull/1528. It contains one public CSR file; the commit includes the contributor's personal sign-off and an `Assisted-by:` trailer, and the automated DCO check passed. The contributor has completed the personal DCO and AI-policy checkboxes. Certificate issuance still requires upstream review. Review the evidence and remaining human checks in [VALIDATION.md](VALIDATION.md) before publication. No certificate has been issued yet.

## What is prepared

- English source and documentation, German interface/Store translations and user guide, maintainer and issue/documentation URLs, SPDX license, security contact, full corresponding source and bundled license notices.
- A locked frontend build, PHP/frontend unit tests, schema/secret/package checks, isolated fresh-install and populated-upgrade integration checks, offline signing regression tests, CI and a manually triggered signed-release workflow.
- Public certificate request `local/signing/folderdrop.csr`; private key `local/signing/folderdrop.key`. These local files remain excluded from this app repository. Only the public CSR was uploaded to the certificate-request fork. Never publish the `.key` file. `.gitignore` does not exclude it from OneDrive or another sync service; keep a secure private backup of the signing key.
- Full certificate-request template in `docs/CERTIFICATE_REQUEST.md`. Personal certification checkboxes are reserved for the human contributor.

## 1. Publish the source repository

The public `coreee7x/folderdrop` repository is created and Issues are available. Optionally enable GitHub private vulnerability reporting. The `.env`, `local/`, backups, generated archives and signing keys must remain excluded. Check `git status --ignored` and `git ls-files` before pushing.

The local commit contains an `Assisted-by:` trailer. If the certificate repository requires DCO, only the human contributor may sign that contribution personally. Do not have a bot add `Signed-off-by:`.

## 2. Obtain the app certificate

Follow https://nextcloudappstore.readthedocs.io/en/latest/developer.html#obtaining-a-certificate and https://github.com/nextcloud/app-certificate-requests/blob/master/AGENTS.md.

Create a contribution to `nextcloud/app-certificate-requests` containing only `folderdrop/folderdrop.csr` with the contents of the local `.csr`. Keep the complete upstream pull-request template. The human must read the linked AI/DCO policies, check their own certification box and personally sign every certificate-request commit with their real name and email. The prepared text discloses Codex assistance. Do not upload `.key` files.

Nextcloud must issue the certificate; this is an external step and cannot be simulated locally. Save the returned public certificate as `local/signing/folderdrop.crt`. A self-signed certificate cannot be used for the Store.

## 3. Build, test and sign

```powershell
npm ci --prefix tools/folderdrop-ui
npm run build --prefix tools/folderdrop-ui
npm test --prefix tools/folderdrop-ui
node scripts/test-php.mjs
node scripts/check-release.mjs
node scripts/ci-app.mjs
node scripts/package-app.mjs --key local/signing/folderdrop.key --certificate local/signing/folderdrop.crt
```

The signed package is `dist/folderdrop-0.2.1.tar.gz`, with a SHA-256 file and a release manifest. Signing and signature validation run offline in disposable Nextcloud containers. The private key is passed through `php://stdin` and is never copied into the app or container filesystem. An unsigned package requires explicit `--unsigned`, has `-unsigned` in its filename, and is refused by the submission tool. To run the six packaging/signing regression tests, first generate an unsigned archive, then run `node --test scripts/test-release.mjs`; these tests use synthetic certificates only.

For GitHub Actions, add the private key as secret `APP_SIGNING_KEY` and the issued public certificate as `APP_SIGNING_CERTIFICATE`. Create the reviewed version tag, then run **Prepare signed release draft** for that tag. It runs the tests and creates a draft GitHub release. It does not publish to the Nextcloud Store automatically.

## 4. Register and publish in the Store

Create/sign into an App Store account. Publish the reviewed GitHub release so its `.tar.gz` has a public HTTPS download URL. Use the Store's registration/release forms or prepare the exact payloads with:

```powershell
node scripts/submit-app.mjs --key local/signing/folderdrop.key --certificate local/signing/folderdrop.crt --download https://github.com/coreee7x/folderdrop/releases/download/v0.2.1/folderdrop-0.2.1.tar.gz
```

The default is a dry-run producing `local/store-registration.json` and `local/store-release.json`. To submit via the API, supply the App Store API token securely as `NEXTCLOUD_APPSTORE_TOKEN` in the process environment and add `--submit`. Do not paste the token into Git or an issue. The tool verifies that the public download exactly matches the local signed bytes before uploading the certificate/signatures.

Store acceptance and provider availability are separate checks. Test the actual Hetzner Nextcloud version before relying on installation there. Current compatibility is Nextcloud 35 only.

## Evidence and remaining checks

See `docs/VALIDATION.md`. Before public distribution, the maintainer must review the access control logic and test the app personally on a live instance, as required by the Nextcloud AI contribution policy. Automated checks and a prepared package do not constitute a Store approval or an issued certificate.
