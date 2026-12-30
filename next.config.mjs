import { existsSync } from "node:fs";

const track = "/music/the-end-of-the-world.mp3";

/** @type {import('next').NextConfig} */
const nextConfig={async headers(){return [{source:"/(.*)",headers:[{key:"X-Content-Type-Options",value:"nosniff"},{key:"X-Frame-Options",value:"DENY"},{key:"Referrer-Policy",value:"strict-origin-when-cross-origin"}]},{source:"/admin/:path*",headers:[{key:"Cache-Control",value:"private, no-store"},{key:"X-Robots-Tag",value:"noindex, nofollow"}]}];}};
nextConfig.env = {
  PORTFOLIO_TRACK: existsSync(new URL(`./public${track}`, import.meta.url)) ? track : "",
};
export default nextConfig;
