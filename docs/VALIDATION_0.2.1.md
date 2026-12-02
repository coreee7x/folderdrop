# Release validation — FolderDrop 0.2.1

Reviewed on **2026-12-02** against Nextcloud's app publishing requirements, AI Contribution Policy, contribution guidelines and license-header guidance. Technical preparation is complete for the declared Nextcloud 35 target. The contributor reported completing all personal live tests on 2026-12-02. Nextcloud has issued the certificate and trusted signing passed. Personal source/dependency/license review has not been separately confirmed; App Store publication and acceptance remain pending.

## Review scope

Read the project-owned PHP controllers, services, listener, middleware, migrations, public template, public/sharing JavaScript, build/release/admin/test scripts, Docker configuration, workflows and documentation. Generated sharing code was rebuilt from readable source and locked dependencies. The ten packages included in the bundle were checked for package identity, source repository and declared license; this was not a line-by-line audit of every transitive dependency.

Compared public-share authentication, request routing and integrity-command usage with the actual implementations in the official Nextcloud **35.0.3** image. Runtime code uses public OCP interfaces and documented Files UI/event hooks. Password-bound sessions, token validity and public DAV authorization are delegated to Nextcloud. No access-control bypass was reproduced by this bounded review and its tests; this is not a guarantee that no vulnerabilities exist. No security report was filed by the agent.

## Changes and findings addressed

- English source strings, interface defaults, comments, tool output and primary documentation, with complete German catalogs through native Nextcloud localization. Store summaries/descriptions and a separate user guide are also available in German.
- SPDX copyright/license headers on project-owned code, preserving upstream schema and bundled license notices. Generated runtime source and its readable mirror are checked before packaging.
- Replaced the private sharing-controller reference with a guard using the public request/share APIs and documented OCS update path.
- Corrected reused sharing-editor state and late asynchronous save responses so another link cannot inherit the previous link's state.
- Added unit tests and a populated legacy-upgrade fixture. Matching recorded child links are revoked while foreign, mismatched and unrecorded links and file contents survive.
- Added disable/re-enable lifecycle checks, including a worker restart for the Docker image's separate CLI/web APCu caches. Test request connections close across controlled restarts. A fresh database avoids rate-limit accumulation from repeated negative tests; protections are not weakened.
- Fixed native signing to read the private key through `php://stdin`. Synthetic offline tests now reach native signature generation and verify rejection of untrusted certificates without changing the release manifest.
- AI assistance is disclosed in documentation and commit trailers. The certificate contribution has a human-created DCO sign-off and the human completed its personal checklist. The agent did not add a DCO sign-off or certify human review.

## Executed checks

| Check | Result |
| --- | --- |
| PHP unit tests against actual Nextcloud interfaces | **53 passed, 104 assertions** |
| Frontend tests, including English/German catalogs, DOM text safety, upload errors and editor state | **16 passed** |
| Fresh isolated Nextcloud HTTP/integration checks | **27 passed** |
| Archive, unsigned submission refusal and synthetic signing regressions | **6 passed** |
| Locked frontend build and bundled license notices | **Passed; 10 bundled packages** |
| npm dependency audit | **0 known vulnerabilities** at review time |
| PHP syntax and official App Store `info.xml` schema | **Passed** |

Integration project `folderdrop-ci-1796202695259` used new volumes and synthetic fixtures, never the development archive or its volumes. Checks cover CREATE-only native links, folder-only JSON, English/German pages and errors, Unicode paths, traversal/file rejection, selected/root upload contents, denied DAV/download/preview access, collision protection, unsafe permission-update rejection, ownership and management authorization, dynamic folders, native password/expiry retention, expired links, old-session revocation, populated migration, lifecycle fallback and native-share deletion.

The isolated review instance was retained using `node scripts/ci-app.mjs --review`. It contains synthetic data only, an owner quota of 128 MB and review links expiring after two days. Local context is in ignored `local/review-context.json`; no test credentials or share tokens are published. The normal CI invocation stops only its own containers/network after testing and retains volumes. No Docker volumes were deleted.

Agent-operated browser verification observed the English picker, navigation through `2026/SummerCamp` with existing files hidden, the native password gate followed by the German picker, and the checked extension option in both English and German native sharing editors. Saving the existing English share showed **Share saved**. The browser file-chooser operation was interrupted by the automation tool; a completed browser upload is **not** claimed. HTTP tests verified actual upload bytes and frontend tests exercised the upload logic.

On **2026-12-02**, after receiving [HUMAN_REVIEW.md](HUMAN_REVIEW.md), the contributor reported successful completion of all personal live tests. This closes the pending manual browser tests. Personal source, dependency and licensing review was not separately confirmed.

Pre-certificate unsigned test artifact: `dist/folderdrop-0.2.1-unsigned.tar.gz`. SHA-256: `66480f706c5352afdd2906188bda547a5b225371dd09d2f3774f06a3215a382c`. This records the earlier local test build. The explicit runtime allowlist excludes credentials, keys, `.env`, fixtures, tests, build dependencies and development source.

## Issued certificate and signed artifact

Nextcloud merged [request #1528](https://github.com/nextcloud/app-certificate-requests/pull/1528) into `master` and issued the certificate in [commit 2f1b21e](https://github.com/nextcloud/app-certificate-requests/commit/2f1b21e20adcae760f7be4e8dc22f974e6dffb7b) on **2026-12-02**. The public certificate was retrieved from that pinned commit, checked for app ID, validity and a match with the existing private key, then used for native offline signing. Nextcloud 35.0.3's `integrity:check-app` accepted the trusted signature. The private key was passed on stdin and was not uploaded or included in the archive.

Signed artifact: `dist/folderdrop-0.2.1.tar.gz`. SHA-256: `51edec1406c6fe84a645b5a925409884ff94bdaba27eb351104b68d3366cc8b9`. English and German runtime documentation now reflects certificate issuance. Store registration and release submission have not been performed.

## Remaining human and external steps

1. Personal live testing is reported complete. The contributor must also personally review and understand access control, dependency provenance, licensing and changes before publication. This separate review remains unconfirmed. Follow [HUMAN_REVIEW.md](HUMAN_REVIEW.md); agent review does not certify it on the contributor's behalf.
2. Publish the reviewed signed release and register/submit it to the Store. Acceptance is controlled by Nextcloud. Hetzner installation and other Nextcloud major versions have not been tested or certified.

See [RELEASING.md](RELEASING.md). Historical prototype reports remain explicitly historical.

## Primary references

- [Nextcloud app publishing requirements](https://docs.nextcloud.com/server/latest/developer_manual/app_publishing_maintenance/publishing.html)
- [Nextcloud AI Contribution Policy](https://github.com/nextcloud/.github/blob/master/AI_POLICY.md)
- [Contribution guidelines and unit tests](https://github.com/nextcloud/.github/blob/master/CONTRIBUTING.md)
- [SPDX source-header guidance](https://github.com/nextcloud/server/blob/master/contribute/HowToApplyALicense.md)
- [Nextcloud localization](https://docs.nextcloud.com/server/stable/developer_manual/basics/front-end/l10n.html)
