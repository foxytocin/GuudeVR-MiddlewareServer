# Middleware Server for fuelsME

This repository contains the middleware server for the fuelsME project.

## Next.js

This project is built using Next.js, a React framework for server-side rendering and static site generation

```
npm i
```

## Prisma

This project uses Prisma as an ORM to interact with the database. The Prisma schema is located in `prisma/schema.prisma`. To generate the Prisma client, run:

```
npx prisma generate
npx prisma db push
npx prisma db seed
```

## Run Development Server

To run the development server, use the following command:

```
npm run dev
```
