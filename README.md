# Recall

Recall turns any PDF into flashcards with AI, then brings each card back shortly before you would forget it.

**Live app: [recall-jade-three.vercel.app](https://recall-jade-three.vercel.app)**

You can try a sample card on the home page without an account. To create decks, sign in with Google or with a link sent to your email.

## How it works

1. **Drop a PDF.** Its text is read in your browser. The file never leaves your computer, only the text is sent.
2. **Review the cards.** Gemini drafts them, and you can edit or delete any card before saving.
3. **Study what is due.** Rate how well you knew each card, and Recall decides when to show it again.

## Features

- Three kinds of cards: flashcards, multiple choice, and true or false
- Every card remembers the PDF page it came from
- Spaced repetition with the SM-2 algorithm, written from scratch in [`lib/sm2.ts`](lib/sm2.ts)
- A practice mode that goes through the whole deck without changing its schedule
- Keyboard shortcuts while studying: `Space` flips the card, `1` to `4` pick an answer or a rating
- Light and dark themes, on desktop and mobile

### When a card comes back

| Rating | Next review |
| --- | --- |
| Again | Later in the same session, then after 1 day |
| Hard, Good or Easy, first time | After 1 day |
| Hard, Good or Easy, second time in a row | After 6 days |
| Hard, Good or Easy, from then on | Previous interval multiplied by the ease of the card |

The ease starts at 2.5. It goes up with Easy, stays the same with Good, and goes down with Hard and Again, but never below 1.3.

### Limits

- PDFs up to 25 MB and about 22 pages of text (90,000 characters)
- Up to 100 cards per deck, and 30 due cards per study session
- Scanned PDFs do not work, because they contain images instead of text

## Built with

- [Next.js 16](https://nextjs.org) (App Router), React 19, TypeScript and Tailwind CSS 4
- [Neon](https://neon.com) Postgres with [Drizzle ORM](https://orm.drizzle.team)
- [Auth.js](https://authjs.dev) for Google and email sign-in, with [Resend](https://resend.com) to send the emails
- [Gemini](https://ai.google.dev) through the [AI SDK](https://ai-sdk.dev)
- [PDF.js](https://mozilla.github.io/pdf.js/) to read the PDFs, and [Vitest](https://vitest.dev) for the tests

## Run it locally

You need Node.js 22.13 or newer (22 or 24), a Neon database and a Gemini API key.

1. Clone the repository and install the dependencies:

   ```bash
   git clone https://github.com/Chitopro2255V/recall.git
   cd recall
   npm install
   ```

2. Create a file named `.env` with your own values:

   ```bash
   # Neon: pooled connection string, used by the app
   DATABASE_URL=
   # Neon: direct connection string, used by npm run db:push
   DIRECT_URL=
   # Any long random string. You can create one with: openssl rand -base64 32
   AUTH_SECRET=
   # Gemini key from https://aistudio.google.com/apikey
   GOOGLE_GENERATIVE_AI_API_KEY=

   # Optional: Google sign-in
   GOOGLE_CLIENT_ID=
   GOOGLE_CLIENT_SECRET=

   # Optional in development: without a key, the login link is printed in the terminal
   # RESEND_API_KEY=
   # Sender address, from a domain verified in Resend
   # EMAIL_FROM="Recall <login@your-domain.com>"
   ```

   Use `.env` and not `.env.local`, because `npm run db:push` only reads `.env`. Git ignores both files.

3. Create the tables and start the app:

   ```bash
   npm run db:push
   npm run dev
   ```

4. Open [localhost:3000](http://localhost:3000).

For Google sign-in, add `http://localhost:3000/api/auth/callback/google` as an authorized redirect URI in the Google Cloud console.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Creates the production build |
| `npm start` | Runs the production build |
| `npm test` | Runs the unit tests |
| `npm run lint` | Checks the code with ESLint |
| `npm run db:push` | Applies the schema in `db/schema.ts` to the database |

## Deploy

The app runs on Vercel, and every push to `main` goes to production. To deploy your own copy:

1. Import the repository in Vercel and add the variables above. For preview deployments, enable them for Preview too.
2. Set `RESEND_API_KEY`, because email sign-in needs it in production.
3. Verify a domain in Resend and set `EMAIL_FROM`. Without it, Resend only delivers to the owner of the account.
4. Add `https://your-domain/api/auth/callback/google` as a redirect URI in the Google Cloud console.

## Project structure

```
app/          Pages and API routes
  api/        generate (AI), decks, study, auth and health
  upload/     Reading a PDF and reviewing its cards
  decks/      Deck list, deck page and study session
components/   Shared interface components
db/           Drizzle schema and database client
lib/          Scheduling, study session, PDF text and card validation, with tests
auth.ts       Sign-in configuration
```
