import Link from "next/link";
import { auth } from "@/app/actions";
import { Notice } from "@/components/ui";
import { configured, destination } from "@/lib/config";

export default async function SignIn({searchParams}: {searchParams: Promise<{next?:string;mode?:string;message?:string}>}) {
  const params = await searchParams;
  const next = destination(params.next);
  const signup = params.mode === "signup";
  return <section className="panel form-panel"><h1>{signup ? "Create your account" : "Sign in to Framewave"}</h1>
    <p className="muted">{signup ? "Follow creators, save videos, or start a channel." : "Pick up where you left off."}</p>
    <Notice message={params.message ?? (!configured ? "The sample catalog is available now. Accounts need a connected Supabase project." : undefined)}/>
    <form action={auth} className="stack">
      <input type="hidden" name="next" value={next}/><input type="hidden" name="mode" value={signup ? "signup" : "signin"}/>
      <label>Email<input required type="email" name="email" autoComplete="email" maxLength={254}/></label>
      <label>Password<input required type="password" name="password" minLength={8} maxLength={128} autoComplete={signup ? "new-password" : "current-password"}/></label>
      <button className="button primary" disabled={!configured}>{signup ? "Create account" : "Sign in"}</button>
    </form>
    <Link className="text-link" href={"/signin?next=" + encodeURIComponent(next) + (signup ? "" : "&mode=signup")}>{signup ? "Already have an account? Sign in" : "New here? Create an account"}</Link>
  </section>;
}
