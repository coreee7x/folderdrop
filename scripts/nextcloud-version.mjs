// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
export const testedVersions = ['34.0.6', '35.0.3'];
export const nextcloudVersion = process.env.FOLDERDROP_NEXTCLOUD_VERSION || '35.0.3';
if (!testedVersions.includes(nextcloudVersion)) throw new Error(`Unsupported test version: ${nextcloudVersion}`);
export const nextcloudImage = `nextcloud:${nextcloudVersion}-apache`;
