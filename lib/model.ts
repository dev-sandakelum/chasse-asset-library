import {z} from 'zod';

export const categories = ["Tables","Code blocks","Lists","Charts","Animations","Writing skills"] as const;
export type Category = typeof categories[number];
export const inputSchema = z.object({
  title:z.string().trim().min(1).max(70),
  description:z.string().trim().min(1).max(300),
  category:z.enum(categories),
  source:z.string().max(200000).refine(s=>!!s.trim()&&!s.includes("\0"),"Add valid source text"),
}).strict();
export type Input=z.infer<typeof inputSchema>;
export type Item=Omit<Input,"source">&{id:string;version:number;createdAt:string;builtin?:boolean};
export type Asset=Item&{source:string};
export const filename=(item:Item)=>item.id+(item.category==="Writing skills"?".md":".tsx");
export const kind=(category:Category)=>category==="Writing skills"?"skill":category==="Animations"?"motion":"component";
