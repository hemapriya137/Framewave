import { interact } from "@/app/actions";

export function Interaction({action,id,next,active,children}: {action: string;id:string;next:string;active?:boolean;children:React.ReactNode}) {
  return <form action={interact} className={action === "comment" ? "stack" : ""}>
    <input type="hidden" name="action" value={action}/><input type="hidden" name="target" value={id}/><input type="hidden" name="next" value={next}/>
    <input type="hidden" name="active" value={active ? "yes" : "no"}/>{children}
  </form>;
}
