<?php
declare(strict_types=1);
// SPDX-License-Identifier: AGPL-3.0-or-later
return [
    'routes' => [['name' => 'public#folders', 'url' => '/s/{token}/folders', 'verb' => 'GET']],
    'ocs' => [['name' => 'mode#update', 'url' => '/api/v1/shares/{id}', 'verb' => 'PUT']],
];
