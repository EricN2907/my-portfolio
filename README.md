# EricNem Portfolio + Studio

Next.js 16 / React 19 portfolio with an owner-only `/admin` for content drafts, publication history, private assets, contact inbox, Resend replies and audit logs.

- [Setup, environment variables, Resend and backup/restore](docs/admin-setup.md)
- [Local environment template](.env.example)
- [Supabase migration](supabase/migrations/202612210001_portfolio.sql)

Use `npm ci`, copy `.env.example` to `.env.local`, configure your own dedicated services, then run `npm run dev`. The public page retains initial content before services are configured; the admin and contact API fail closed until setup is complete.

Verification: `npm run lint`, `npm test`, `npm run build`, then `npm run test:e2e`. PostgreSQL tests require a fresh local test database and `TEST_DATABASE_URL`; see the setup guide. Browser tests use local service fixtures and send no real mail.

---

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
