<?php
// SPDX-License-Identifier: AGPL-3.0-or-later
/** @var array $_ */
?>
<main id="folderdrop-public" class="fd-shell fd-public" data-api="<?php p($_['api']); ?>" data-dav="<?php p($_['dav']); ?>">
  <header class="fd-intro"><span class="fd-eyebrow">DATEIEN ABGEBEN</span><h1><?php p($_['title']); ?></h1>
    <p>Wähle einen Ordner und lade dort deine Dateien hoch. Vorhandene Dateien bleiben verborgen.</p>
    <?php if ($_['note']): ?><p><?php p($_['note']); ?></p><?php endif; ?>
  </header>
  <section class="fd-panel">
    <nav id="fd-breadcrumbs" aria-label="Ordnerpfad"></nav>
    <div id="fd-public-status" role="status" aria-live="polite">Ordner werden geladen …</div>
    <div id="fd-folders" class="fd-folder-grid"></div>
    <div id="fd-upload">
      <h2 id="fd-target">In diesen Ordner hochladen</h2>
      <label class="fd-upload-button">Dateien auswählen<input id="fd-files" type="file" multiple></label>
      <p class="fd-note">Die Dateien werden in den oben geöffneten Ordner hochgeladen. Bei gleichem Namen bleibt die vorhandene Datei erhalten.</p>
      <progress id="fd-progress" max="100" value="0" hidden aria-label="Upload-Fortschritt"></progress>
      <ul id="fd-results" aria-live="polite"></ul>
    </div>
  </section>
</main>
