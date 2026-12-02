# SPDX-FileCopyrightText: 2026 Finn Beck
# SPDX-License-Identifier: AGPL-3.0-or-later
ARG NEXTCLOUD_IMAGE=nextcloud:35.0.3-apache
FROM ${NEXTCLOUD_IMAGE}

# FFmpeg also provides FFprobe. ExifTool/Perl extract image metadata.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg libimage-exiftool-perl \
    && rm -rf /var/lib/apt/lists/*
