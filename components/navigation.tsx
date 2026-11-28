"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Compass, History, LayoutGrid, Video } from "lucide-react";

const groups = [
  {title:"Explore",links:[{href:"/",label:"Discover",short:"Discover",icon:Compass},{href:"/subscriptions",label:"Subscriptions",short:"Following",icon:LayoutGrid}]},
  {title:"Your library",links:[{href:"/history",label:"Watch history",short:"History",icon:History},{href:"/later",label:"Watch Later",short:"Saved",icon:Bookmark}]},
  {title:"For creators",links:[{href:"/studio",label:"Creator Studio",short:"Studio",icon:Video}]},
];

export function Navigation() {
  const path = usePathname();
  return <nav className="rail" aria-label="Main navigation">
    {groups.map(group => <div className="rail-group" key={group.title}><p>{group.title}</p>{group.links.map(({href,label,short,icon:Icon}) => {
      const active = href === "/" ? ["/","/search"].includes(path) : path === href || path.startsWith(href + "/");
      return <Link key={href} aria-label={label} href={href} aria-current={active ? "page" : undefined} data-active={active}><Icon/><span className="desktop-nav-label">{label}</span><span className="mobile-nav-label">{short}</span></Link>;
    })}</div>)}
    <div className="rail-footer">FRAMEWAVE <span>Independent video</span></div>
  </nav>;
}
