import { build, preview } from 'astro';

export default async function setup() {
  await build({ logLevel: 'error' });
  const server = await preview({ logLevel: 'error', server: { port: 4399 } });
  process.env.SITE_URL = `http://localhost:${server.port}`;
  return () => server.stop();
}
