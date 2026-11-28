import { Library } from "@/components/library";
export default function Page({searchParams}: {searchParams:Promise<{page?:string}>}) {return <Library kind="subscriptions" searchParams={searchParams}/>;}
