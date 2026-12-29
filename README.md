# Chassé asset library

[Open the deployed app](https://chasse-asset-library.vercel.app)

This repository contains the Next.js website and API. Chassé Studio runs separately. Presentation startup, playback and export have no dependency on Vercel.

## Use the library

- Select a starter for an illustrated motion preview and source. Download the TSX into a deck's shared folder, review it and import the default component. The two writing guides are Markdown.
- Select **New asset** to paste or import a single file. Without a write key you can save a draft locally. Browser drafts, favorites and layout preferences belong to that browser. Clearing site data removes them.
- Open **API access** and enter the library key from the desktop user's `~/.chasse-studio/.env`. The website sets an eight-hour HttpOnly session cookie. Disconnect when finished, especially on shared computers.
- Open **My assets** to publish a draft, edit a private asset or inspect a previous version. Editing the latest revision creates another version. Copy a starter or old version to create a separate asset.
- Owners can issue **Read only** or **Read and write** keys from **API access** and revoke them later. Copy each generated key when shown. Use a dedicated writer key for other desktops. All keys share one private workspace.
- The twelve bundled examples are public. Private uploads stay in a private Supabase Storage bucket and their metadata lives in Postgres. The web app treats uploaded source as text. Review downloaded code before running it.

## API v1

Use `https://chasse-asset-library.vercel.app/api/v1` with `Authorization: Bearer <library key>`. Configure the Java client in `~/.chasse-studio/.env` with the following two settings. Replace the placeholder with a key from the workspace owner. Never put the Supabase secret in the desktop file, browser bundle or a slide.

```dotenv
CHASSE_LIBRARY_API_URL=https://chasse-asset-library.vercel.app/api/v1
CHASSE_LIBRARY_ACCESS_KEY=YOUR_LIBRARY_KEY
```

| Method and path | Result |
| --- | --- |
| GET /session | Key label and role, or null with no credentials |
| GET /items?q=&category=&kind=&cursor=0 | Metadata, total and next cursor. Stop at null. Kinds are component, motion and skill. |
| GET /items/{id} | Latest source, filename, metadata and SHA-256 digest of UTF-8 source |
| GET /items/{id}/versions | Newest revisions first |
| GET /items/{id}/versions/{n} | Exact revision with source |
| POST /items | Create a private asset as a writer or owner |
| PUT /items/{id} | Publish a revision. Send the expected version in a quoted header such as `If-Match: "1"`. |
| GET /keys, POST /keys, DELETE /keys/{id} | Owner key management. Create with label and role, either reader or writer. |
| POST /session, DELETE /session | Browser sign-in with a JSON key field and sign-out |

Create and update requests accept JSON with four fields. Limit the title to 70 characters, description to 300 and source to 200,000. Categories are Tables, Code blocks, Lists, Charts, Animations and Writing skills. Writing skills use Markdown. All others use TSX. Version conflicts return HTTP 412 or 409. Read the latest version and reconcile changes before retrying.

```json
{
  "title": "Closing question",
  "category": "Writing skills",
  "description": "End a talk with a decision.",
  "source": "# Closing question\n\nWhat decision should the audience make today?"
}
```

## Development

Use Node 22.14 or newer. Run `npm ci` and `npm run dev` at the repository root. The public catalog and local drafts work without Supabase. For a linked Vercel project, set server-only `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in local `.env.local` and Vercel. Keep local environment files out of source control.

For a **new empty workspace only**, create a Supabase project and configure the Vercel project with this folder as its root. Supply `POSTGRES_URL` and `SUPABASE_CA_FILE` locally for setup. Run `node --env-file=.env.local scripts/provision.mjs https://your-domain.example/api/v1` on the owner's desktop with unconfigured library settings. The script applies [the schema](supabase/001_library.sql), creates the private bucket, stores the owner key digest and writes the URL and key to the desktop user file. Keep a secure backup of the owner key. The existing deployment is already configured.

## Verification

- `npm run typecheck` and `npm run build` check the production bundle.
- `npm test` verifies the configured HTTPS workspace, starter checksums and TSX syntax. It reads the desktop user file and requires a live connection. `npm test -- --permissions` also creates and revokes a temporary reader key as owner.
- [LibrarySmoke.java](tests/LibrarySmoke.java) runs with Java 17+, the desktop classes and Gson. Its default action reads a starter. With `--publish-example` it publishes a two-version rehearsal guide once, verifies both versions and checks conflict handling.
- The Java smoke test requires the separate desktop project's `AppConfig`, `LibraryConfig` and `LibraryClient` classes. The website builds independently of those classes.
