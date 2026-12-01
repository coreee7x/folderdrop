ARG NEXTCLOUD_IMAGE=nextcloud:35.0.3-apache
FROM ${NEXTCLOUD_IMAGE}

# FFmpeg liefert auch FFprobe. ExifTool/Perl extrahieren Bild-Metadaten.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg libimage-exiftool-perl \
    && rm -rf /var/lib/apt/lists/*
