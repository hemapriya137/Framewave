import type { Metadata } from "next";
import Link from "next/link";
import { CircleUserRound, Plus } from "lucide-react";
import { SearchBox, Wordmark } from "@/components/ui";
import { Navigation } from "@/components/navigation";
import { member } from "@/lib/supabase";
import { signOut } from "./actions";
import "./globals.css";

export const metadata: Metadata = {title:{default:"Framewave — Independent video",template:"%s · Framewave"},description:"Discover independent videos and the people behind them."};

export default async function RootLayout({children}: {children: React.ReactNode}) {
  const {user} = await member();
  return <html lang="en"><body>
    <a className="skip" href="#main">Skip to content</a>
    <header className="topbar"><Wordmark/><SearchBox/><div className="top-actions"><Link className="button secondary upload-link" aria-label="Upload" href="/studio/upload"><Plus size={17}/> <span>Upload</span></Link>
      {user ? <form action={signOut}><button className="button account"><CircleUserRound size={17}/> Sign out</button></form> : <Link className="button account" href="/signin"><CircleUserRound size={17}/> Sign in</Link>}</div>
    </header>
    <Navigation/>
    <main id="main" className="main">{children}</main>
  </body></html>;
}
