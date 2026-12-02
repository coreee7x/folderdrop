# Publishing FolderDrop

Current release **0.2.4**, published on **2026-12-03**, adds clearer English/German descriptions and four Store screenshot URLs without changing the 0.2.3 runtime. The [GitHub release](https://github.com/coreee7x/folderdrop/releases/tag/v0.2.4) and stable Store release are accepted; the latest catalog contains the new descriptions and gallery. At publication, the Store HTML/thumbnail proxy still needed its external cache refresh. See [VALIDATION.md](VALIDATION.md) for precise evidence and the package checksum. Existing published archives remain immutable.

Version **0.2.2** was published on **2026-12-02** as a [GitHub release](https://github.com/coreee7x/folderdrop/releases/tag/v0.2.2) and in the [Nextcloud App Store](https://apps.nextcloud.com/apps/folderdrop), with stable releases for Nextcloud 34 and 35. The public download matches the locally tested signed archive. Installation on the user's Hetzner instance remains to be verified.

Version **0.2.3** was published on **2026-12-03**, following the contributor's visual review and explicit publication request. The [GitHub release](https://github.com/coreee7x/folderdrop/releases/tag/v0.2.3) points to tested source commit `a4e0ac2ccdb42cbf636012d347f83e0596e196f2`; the Store lists it in the stable channel for Nextcloud 34 and 35. The public archive matches the tested local package: 200,399 bytes, SHA-256 `8341743a804787ace1f7549c7fbc84217886a2c1c98dfd3704896831b360aaa1`. The contributor reports the existing installation works on Hetzner. Increment the app version and use a new version tag/archive for each release; published bytes and corresponding signatures are fixed.

Certificate request https://github.com/nextcloud/app-certificate-requests/pull/1528 was merged into upstream `master` on **2026-12-02**. Nextcloud issued the public certificate in [commit 2f1b21e](https://github.com/nextcloud/app-certificate-requests/commit/2f1b21e20adcae760f7be4e8dc22f974e6dffb7b). It matches the existing private key and app ID `folderdrop`. Review the evidence and remaining human checks in [VALIDATION.md](VALIDATION.md) before publication; certificate issuance does not constitute App Store acceptance.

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

The issued public certificate is saved locally as `local/signing/folderdrop.crt`, valid from 2026-12-02 through 2037-03-09. Its SHA-256 fingerprint is `71:83:7F:CF:1A:26:A2:7F:60:78:14:0F:61:1E:B6:32:27:C9:7C:75:B9:CE:18:A8:AA:44:5C:0B:FD:34:22:B0`. Retrieve it from the pinned upstream commit above when restoring this setup. Keep the matching private key private. A self-signed certificate cannot be used for the Store.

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

The signed package is `dist/folderdrop-0.2.4.tar.gz`, with a SHA-256 file and a release manifest. Signing and signature validation run offline in disposable Nextcloud containers; native integrity checks must pass on both 34.0.6 and 35.0.3. The private key is passed through `php://stdin` and is never copied into the app or container filesystem. An unsigned package requires explicit `--unsigned`, has `-unsigned` in its filename, and is refused by the submission tool. To run the six packaging/signing regression tests, first generate an unsigned archive, then run `node --test scripts/test-release.mjs`; these tests use synthetic certificates only. Set `FOLDERDROP_NEXTCLOUD_VERSION` to select either tested version for unit/integration/regression tests; run the checks on both before publication.

For GitHub Actions, add the private key as secret `APP_SIGNING_KEY` and the issued public certificate as `APP_SIGNING_CERTIFICATE`. Create the reviewed version tag, then run **Prepare signed release draft** for that tag. It runs the tests and creates a draft GitHub release. It does not publish to the Nextcloud Store automatically.

## 4. Register and publish in the Store

Create/sign into an App Store account. Publish the reviewed GitHub release so its `.tar.gz` has a public HTTPS download URL. Use the Store's registration/release forms or prepare the exact payloads with:

```powershell
node scripts/submit-app.mjs --key local/signing/folderdrop.key --certificate local/signing/folderdrop.crt --download https://github.com/coreee7x/folderdrop/releases/download/v0.2.4/folderdrop-0.2.4.tar.gz
```

The default is a dry-run producing `local/store-registration.json` and `local/store-release.json`. To submit via the API, supply the App Store API token securely as `NEXTCLOUD_APPSTORE_TOKEN` in the process environment and add `--submit`. Do not paste the token into Git or an issue. The tool verifies that the public download exactly matches the local signed bytes before uploading the certificate/signatures.

Store acceptance and provider availability are separate checks. The user-reported Hetzner version 34.0.6 is covered by the local compatibility tests. Installation on the managed service still needs verification. Current compatibility is Nextcloud 34–35, PHP 8.3+.

## Evidence and remaining checks

See `docs/VALIDATION.md`. Before public distribution, the maintainer must review the access control logic and test the app personally on a live instance, as required by the Nextcloud AI contribution policy. Automated checks and a prepared package do not constitute a Store approval or an issued certificate.
