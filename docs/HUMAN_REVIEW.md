# Contributor review before publication

Nextcloud's [AI Contribution Policy](https://github.com/nextcloud/.github/blob/master/AI_POLICY.md) requires the human contributor to understand and review the contribution and personally test it on a live instance. Automated and agent-operated tests are recorded in [VALIDATION.md](VALIDATION.md); they cannot complete this personal obligation.

Status on **2026-12-02**: the contributor reported completing all personal live tests. The steps below remain as the repeatable procedure; personal source/dependency/license review has not been separately confirmed.

The contributor subsequently reported that the published 0.2.2 app works on the Hetzner instance. On **2026-12-03**, the contributor reviewed the new test interface and explicitly requested publication of **0.2.3**, which is now published. This records visual review and publication authorization; it does not assert an unreported personal source/dependency/license certification. For future updates, repeat enable/disable, conflicting permissions, Cancel/reopen, saving and password/upload flows alongside source review. Synthetic review contexts for 34.0.6 and 35.0.3 are retained under ignored `local/`.

## Review the source

Review the PHP under `apps/folderdrop/lib`, its template, `apps/folderdrop/js/public.js` and readable sharing source `tools/folderdrop-ui/sharing.js`. Verify CREATE-only permissions, ownership, password/session handling, folder filtering, native permission-update guards and migration scope. Check locked dependency identities, provenance and licenses, bundled notices and the AGPL source/license notices. Read the policy yourself before certifying compliance. Any DCO sign-off must be added personally by the human, never by the agent.

## Test on the isolated instance

Run `node scripts/ci-app.mjs --review` to create a fresh synthetic instance and retain it after all integration checks pass. The local URLs and fixture context are in ignored `local/review-context.json`. The randomly generated test account password is in its referenced local environment file; it is not your development account. Review links expire after two days. Do not copy tokens or passwords into public issues.

For Nextcloud 34, set `$env:FOLDERDROP_NEXTCLOUD_VERSION='34.0.6'` in PowerShell before this command. The default is 35.0.3. The context records the actual server version.

1. In Files, open the synthetic review folder's native link editor. Under Advanced settings, confirm **Upload with folder selection** appears in English and **Hochladen mit Ordnerauswahl** appears in German. Save, reopen and confirm the choice persists.
2. Open the public link as a guest. Navigate into `2026/SummerCamp`; verify `private-existing.txt` is hidden. Select ignored `local/review-upload.txt`, upload it, and verify its name and exact content from the owner's Files view. Repeat in German using another file name. Uploading the same name must preserve the existing file.
3. Open the protected link in a guest session without its authentication cookie. Confirm it requires the native password before showing any folders, then sign in using the synthetic password recorded in the local context. Verify navigation and upload. Personally test password creation/change in the native link editor and confirm the new password works and an old guest session loses access.
4. Turn folder selection off and save; verify the link remains a native upload-only link. Re-enable, then revoke the synthetic link; the old public URL must stop working.

Use only the synthetic review instance for these checks. Record actual results and failures in your review; do not check off unperformed steps.

## Stop the review instance

The following stops only the validated CI project's containers/network and retains its volumes. It never uses the development `.env` or deletes volumes.

```powershell
$reviewContext = Get-Content -LiteralPath local/review-context.json -Raw | ConvertFrom-Json
if ($reviewContext.project -notmatch '^folderdrop-ci-\d+$') { throw 'Unexpected review project' }
docker compose --env-file $reviewContext.environmentFile --file $reviewContext.composeFile --project-name $reviewContext.project down
```

Once review is complete and Nextcloud has issued the certificate, follow [RELEASING.md](RELEASING.md). A prepared archive is not an App Store approval.
