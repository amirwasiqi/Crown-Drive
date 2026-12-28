# Storage — local files and S3-compatible buckets

Crown Drive supports two storage drivers:

```env
STORAGE_DRIVER=local        # default
# STORAGE_DRIVER=s3
```

## Local driver

| Folder | Contents | Served? |
| --- | --- | --- |
| `backend/uploads/public/` | Vehicle images, product images, avatars | Yes, at `/uploads/public/*` |
| `backend/private-uploads/` | Driver licences, identity documents | No — streamed only through an authenticated route |
| `backend/storage/pdfs/` | Generated contracts and receipts | No |
| `backend/private-data/` | First sign-in JSONL | No |

These folders are gitignored and excluded from the delivery ZIP. The server creates them on demand.

Private driver documents are retrievable only via:

```
GET /api/account/driver/documents/:id/file        (owner or staff with permission)
```

The handler checks ownership/permission before streaming; there is no static path to the private folder.

## S3-compatible driver (AWS S3, Cloudflare R2, MinIO, Backblaze B2)

```env
STORAGE_DRIVER=s3
S3_ENDPOINT=https://<accountid>.r2.cloudflarestorage.com
S3_BUCKET=autolux-media
S3_ACCESS_KEY=...
S3_SECRET_KEY=...
S3_REGION=auto
```

Set up:

1. Create a private bucket. Public media can be served through a CDN or signed URLs.
2. Create an access key limited to that bucket (`PutObject`, `GetObject`, `DeleteObject`).
3. Configure a CORS policy allowing the frontend origin for uploads.
4. Set the variables above and restart the backend.
5. Upload a vehicle image from **Admin → Fleet → Edit vehicle** and confirm the stored URL.

For R2, use `S3_REGION=auto`. For MinIO, include the scheme and port in `S3_ENDPOINT`.

## Upload limits

- Images: JPEG/PNG/WebP, size-limited by the upload middleware.
- Driver documents: PDF/JPEG/PNG, private storage only.
- Never trust client MIME types alone; the middleware checks extension and size.

## Production guidance

- Keep private documents out of public buckets.
- Enable versioning and lifecycle rules on the media bucket.
- Serve public media through a CDN with long cache headers.
- Back up metadata in PostgreSQL and media in the bucket; treat them as one unit.
- Rotate access keys and use least-privilege policies.

**Status in this environment:** local storage is used and tested. S3 code paths are implemented but were not exercised against a live bucket.
