# Framewave

Framewave is an independent video-sharing platform built with Next.js App Router, TypeScript, Tailwind CSS, and Supabase. The sample catalog runs offline after npm installation. Connecting Supabase enables accounts, uploads, social actions, and personal libraries.

## Run on Windows

Open PowerShell in this folder. Use a current Node.js 22 LTS release (22.13 or newer) and npm.

```powershell
npm ci
npm run dev
```

Open http://localhost:3000. Try a category, search for a title or creator, and play a sample. If your copy has no package lock, use `npm install` to create it. In a PowerShell environment that blocks npm scripts, use `npm.cmd` or run from Command Prompt.

The dev and build scripts use Webpack and enable the module loading required by Tailwind’s PostCSS plugin on Node.js 22.11.

## Connect Supabase

1. Create a Supabase project. In its SQL Editor, run each file from `supabase/migrations` in filename order, once. The first migration creates the tables and the private `framewave-media` Storage bucket. If you use the Supabase CLI and have linked this workspace, apply the same migrations with `npx supabase db push`.
2. In Authentication → URL Configuration, set the site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback**` as an allowed redirect. Keep email confirmation enabled for normal use. For local two-account testing with disposable addresses, use a development project with email confirmation disabled, or use addresses where you can receive confirmation emails. Confirm in the same browser that started registration.
3. Make a local config file and enter your project values. Use the service role or secret key from the project dashboard for the server-only credential.

```powershell
Copy-Item .env.example .env.local
notepad .env.local
```

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key or legacy anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only secret key or legacy service role key |
| `NEXT_PUBLIC_UPLOAD_LIMIT_MB` | Video limit in MiB, 40 by default |

Restart the dev server after editing `.env.local`. Keep this file out of source control. Set the Storage bucket and project upload caps at least as high as the app limit. The migration sets the bucket cap to 40 MiB. The upload endpoint enforces the configured video cap and a 5 MiB thumbnail cap. The first version uses standard uploads, so keeping files modest helps on slow connections.

Supabase's [SSR authentication guide](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs) explains the session cookie setup used by the app.

## Load samples and check the backend

```powershell
npm run seed
npm run verify:backend
npm run dev
```

The seed creates four sample channels and uploads the bundled clips and posters into the private bucket. Rerunning it updates the same sample records and objects. Sample creators are fixtures with generated passwords. Use your own account for Creator Studio.

The backend check makes two temporary authenticated users and a visitor client. It checks visitor access, draft isolation, unlisted lookup, cross-account writes, Storage access, likes, comments, subscriptions, Watch Later, history, and view deduplication. It deletes its fixtures afterward. Run it against a development project.

With the app running in another PowerShell window, set `$env:FRAMEWAVE_VERIFY_APP_URL = "http://localhost:3000"` before `npm run verify:backend` to also exercise upload finalization and both accounts’ watch and Studio routes over HTTP.

For an end-to-end browser check:

1. Register Account A, sign in, click **Upload**, and create a channel. When the upload form opens, select `public/media/form.mp4` and optionally `public/media/form.webp`, enter a title and category, then upload as a draft. Preview the video from Studio.
2. Sign in as Account B in another browser profile and copy in the watch and Studio edit URLs. Both should be unavailable to B while the video is a draft. The Studio edit URL should remain unavailable after publication.
3. As A, set it to Unlisted. Check that B can play the direct URL and that the video stays out of search and channel listings. Set it to Public and confirm it appears in Discover, search, and the channel.
4. As B, play for at least five seconds, like, comment, subscribe, and save to Watch Later. Check History, Watch Later, and Subscriptions after signing out and returning. Reloading the watch page without playing should leave the view count unchanged.
5. Delete the video as A, confirm the dialog, and check that the watch URL is unavailable. Storage objects should be gone. If storage cleanup fails, Studio keeps a deletion entry with a retry action.

## Media and access

Use MP4 with H.264 video and AAC audio, or WebM with VP8 or VP9 video and Opus or Vorbis audio. Silent clips are supported. Browser and OS codec support determine what actually plays. Upload checks browser-readable metadata and the server checks object size and content type before creating the video record. Bulk video bytes go straight from the browser to Supabase Storage. The app needs no GPU, FFmpeg install, or transcoding process at runtime.

Public metadata appears in feeds. Unlisted metadata is available by its UUID watch link. Draft metadata is owner-only. All uploaded objects live in a private bucket. After authorizing a video, the server issues signed links with an expiry. A previously issued link remains valid until expiry or object deletion, including after a visibility change. Keep draft URLs private and use deletion when existing URLs must stop working immediately.

Uploads first transfer the video and optional poster, then save a video record. An interrupted upload can be retried with the same selections, and Framewave attempts to remove pending files. A browser that never returns after an interruption may leave orphaned objects under the creator's upload prefix. Operators can inspect those objects in Storage and remove folders with no matching video record. Clean up stale files only after any active upload has finished.

A view records after five seconds of playback, or half the declared duration for clips under ten seconds. Counts are unique per video and signed-in account or guest cookie per UTC day. History updates separately for signed-in users. The browser reports playback and the server checks elapsed time with a signed ticket. This suits a small catalog and is not fraud-resistant analytics.

## Main files

| Path | What to change there |
| --- | --- |
| `app/page.tsx`, `app/globals.css`, `components/ui.tsx` | Discovery, visual theme, and shared video presentation |
| `app/watch/[id]/page.tsx`, `components/player.tsx`, `app/api/playback/route.ts` | Playback, related videos, comments, and view recording |
| `app/studio`, `components/upload.tsx`, `app/api/upload/route.ts` | Channel setup, publishing, and direct Storage upload |
| `app/actions.ts`, `lib/supabase.ts`, `proxy.ts` | Mutations, sessions, and server-side credentials |
| `lib/data.ts`, `supabase/migrations` | Discovery queries, media signing, schema, and access rules |
| `lib/samples.ts`, `scripts/seed.mjs`, `public/media` | Sample metadata, seed workflow, posters, and short silent clips |

The four bundled poster images are original generated artwork. The 12-second H.264 samples are original slow-zoom edits from those images. The poster sheet was made with the built-in image generation tool and split into four assets in `public/media`. No third-party footage or music is bundled.

> Create one frameless contact sheet, exactly 2 columns by 2 rows, four distinct edge-to-edge rectangular cinematic editorial images, no gutter or borders, no text, no signage, overall sheet 16:9. Top left: monumental snowy jagged Dolomite peaks at lavender dusk with pink sky and fine cloud, a tiny figure with red jacket facing away on rocky ridge at lower right, alpine film still. Top right: glossy liquid chrome 3D abstract torus sculpture on saturated violet background. Bottom left: Tokyo side street after dark, cyan and crimson lights, wet pavement and silhouettes, documentary film still. Bottom right: sunlit cream brutalist concrete architectural stairs and sharp shadows, refined editorial architectural photograph. Each quadrant a complete independent 16:9 artwork.

```powershell
npm run lint
npm run typecheck
npm run build
npm run start
```

