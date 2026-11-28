import { Library } from "@/components/library";
export default function Page({searchParams}: {searchParams:Promise<{page?:string}>}) {return <Library kind="later" searchParams={searchParams}/>;}
