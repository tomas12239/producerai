# Runware ACE-Step 1.5 music routing

Producer AI keeps the provider APIs isolated:

- `POST /api/generate-music-runware` — free-user Runware submission
- `GET /api/music-task-status-runware` — Runware query/reconciliation
- `POST /api/runware-music-webhook` — signed Runware callback
- Existing KIE request, query, and webhook routes remain the paid-user path and fallback implementation.

Free users receive at most two Runware attempts (initial attempt plus one retry). A retryable failure on the second attempt switches the persisted generation to KIE Suno. Paid users use KIE directly. Input, policy, copyright, authentication, and provider-account errors terminate and refund instead of switching providers.

## Deployment order

1. Apply `data/migrate_add_runware_music_routing.sql` to the Producer AI database.
2. Configure the non-secret Runware variables shown in `wrangler.toml.example`.
3. Configure secrets without committing them:

   ```sh
   pnpm wrangler secret put RUNWARE_API_KEY
   pnpm wrangler secret put RUNWARE_WEBHOOK_SECRET
   ```

4. Deploy the application and confirm the public webhook URL is reachable.

The default model is `runware:ace-step@v1.5-xl-turbo`, with one 180-second MP3 result. Override the model or duration through environment variables if pricing or product requirements change.
