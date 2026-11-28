import { categories } from "@/lib/config";

export function Category({value}: {value?: string}) {
  return <label>Category<select name="category" required defaultValue={value ?? ""}>
    <option value="" disabled>Choose a category</option>
    {categories.map(item => <option key={item}>{item}</option>)}
  </select></label>;
}
export function Visibility({value = "draft"}: {value?: string}) {
  return <label>Visibility<select name="visibility" defaultValue={value}>
    <option value="draft">Draft · only you</option><option value="unlisted">Unlisted · anyone with the link</option><option value="public">Public · visible in discovery</option>
  </select></label>;
}
