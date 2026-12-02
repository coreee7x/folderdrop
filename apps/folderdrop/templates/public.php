<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/** @var array $_ */
?>
<main id="folderdrop-public" class="fd-shell fd-public" data-api="<?php p($_['api']); ?>" data-dav="<?php p($_['dav']); ?>">
  <header class="fd-intro"><span class="fd-eyebrow"><?php p($l->t('Upload files')); ?></span><h1><?php p($_['title']); ?></h1>
    <p><?php p($l->t('Choose a folder and upload your files there. Existing files stay hidden.')); ?></p>
    <?php if ($_['note']): ?><p><?php p($_['note']); ?></p><?php endif; ?>
  </header>
  <section class="fd-panel">
    <nav id="fd-breadcrumbs" aria-label="<?php p($l->t('Folder path')); ?>"></nav>
    <div id="fd-public-status" role="status" aria-live="polite"><?php p($l->t('Loading folders …')); ?></div>
    <div id="fd-folders" class="fd-folder-grid"></div>
    <div id="fd-upload">
      <h2 id="fd-target"><?php p($l->t('Upload to this folder')); ?></h2>
      <label class="fd-upload-button"><?php p($l->t('Select files')); ?><input id="fd-files" type="file" multiple></label>
      <p class="fd-note"><?php p($l->t('Files are uploaded to the folder opened above. Existing files are preserved if a name is already in use.')); ?></p>
      <progress id="fd-progress" max="100" value="0" hidden aria-label="<?php p($l->t('Upload progress')); ?>"></progress>
      <ul id="fd-results" aria-live="polite"></ul>
    </div>
  </section>
</main>
